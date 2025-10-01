import { RequestHandler } from "express";
import { uploadConfigs, validateFile } from "../config/fileStorage";
import { createCloudStorageProvider, cloudStorageConfig } from "../config/cloudStorage";
import { connectToMongo } from "../db";
import { FileModel } from "../models/file";

// Initialize cloud storage provider
let cloudProvider: any = null;

const initializeCloudProvider = async () => {
  if (!cloudProvider) {
    try {
      cloudProvider = await createCloudStorageProvider(cloudStorageConfig);
      console.log(`☁️ Cloud storage provider initialized: ${cloudStorageConfig.provider}`);
    } catch (error) {
      console.error('❌ Failed to initialize cloud provider:', error);
      throw error;
    }
  }
  return cloudProvider;
};

/**
 * Upload file to cloud storage
 * POST /api/cloud/upload/:type (image|video|document)
 */
export const uploadToCloud: RequestHandler = async (req, res) => {
  const { type } = req.params;
  
  if (!['image', 'video', 'document'].includes(type)) {
    return res.status(400).json({ error: "Invalid file type. Use: image, video, or document" });
  }

  // Select appropriate multer config
  let uploadConfig;
  switch (type) {
    case 'image':
      uploadConfig = uploadConfigs.singleImage;
      break;
    case 'video':
      uploadConfig = uploadConfigs.singleVideo;
      break;
    case 'document':
      uploadConfig = uploadConfigs.singleDocument;
      break;
  }

  uploadConfig(req, res, async (err) => {
    if (err) {
      console.error(`❌ ${type} upload error:`, err.message);
      return res.status(400).json({ 
        error: `${type} upload failed`, 
        details: err.message 
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: `No ${type} file provided` });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      // Initialize cloud provider
      const provider = await initializeCloudProvider();
      
      // Upload to cloud storage
      const uploadResult = await provider.upload(file, {
        public: true,
        metadata: {
          userId: req.body.userId,
          uploadType: type,
          userAgent: req.headers['user-agent']
        }
      });

      if (!uploadResult.success) {
        return res.status(500).json({ 
          error: "Cloud upload failed", 
          details: uploadResult.error 
        });
      }

      console.log(`☁️ ${type} uploaded to cloud: ${uploadResult.fileKey}`);

      // Save metadata to MongoDB
      try {
        await connectToMongo();
        
        const fileDoc = new FileModel({
          filename: uploadResult.fileKey,
          originalName: file.originalname,
          mimetype: file.mimetype,
          size: uploadResult.size,
          type: type as 'image' | 'video' | 'document',
          path: uploadResult.url, // Cloud URL instead of local path
          url: uploadResult.publicUrl,
          uploadedBy: req.body.userId || null,
          tags: ['cloud', type, uploadResult.provider],
          metadata: {
            provider: uploadResult.provider,
            cloudMetadata: uploadResult.metadata,
            ...(uploadResult.metadata?.width && { width: uploadResult.metadata.width }),
            ...(uploadResult.metadata?.height && { height: uploadResult.metadata.height }),
            ...(uploadResult.metadata?.duration && { duration: uploadResult.metadata.duration })
          }
        });

        await fileDoc.save();
        console.log(`💾 ${type} metadata saved to MongoDB: ${fileDoc._id}`);

        res.json({
          message: `${type} uploaded successfully to cloud`,
          file: {
            id: fileDoc._id,
            filename: uploadResult.fileKey,
            originalName: file.originalname,
            size: uploadResult.size,
            mimetype: file.mimetype,
            url: uploadResult.publicUrl,
            provider: uploadResult.provider,
            uploadedAt: fileDoc.uploadedAt,
            mongoId: fileDoc._id,
            metadata: uploadResult.metadata
          }
        });

      } catch (dbError) {
        console.error("❌ Error saving file metadata:", dbError);
        // Still return success since file was uploaded to cloud
        res.json({
          message: `${type} uploaded to cloud successfully (metadata save failed)`,
          file: {
            filename: uploadResult.fileKey,
            originalName: file.originalname,
            size: uploadResult.size,
            mimetype: file.mimetype,
            url: uploadResult.publicUrl,
            provider: uploadResult.provider,
            uploadedAt: new Date().toISOString(),
            metadata: uploadResult.metadata
          }
        });
      }

    } catch (error) {
      console.error(`❌ Cloud upload error for ${type}:`, error);
      res.status(500).json({ 
        error: "Cloud storage error", 
        details: error.message 
      });
    }
  });
};

/**
 * Delete file from cloud storage
 * DELETE /api/cloud/files/:fileKey
 */
export const deleteFromCloud: RequestHandler = async (req, res) => {
  try {
    const { fileKey } = req.params;
    const { userId } = req.body;

    if (!fileKey) {
      return res.status(400).json({ error: "File key is required" });
    }

    // Initialize cloud provider
    const provider = await initializeCloudProvider();

    // Find file in database
    await connectToMongo();
    const fileDoc = await FileModel.findOne({ filename: fileKey });

    if (!fileDoc) {
      return res.status(404).json({ error: "File not found in database" });
    }

    // Check if user owns the file (if userId provided)
    if (userId && fileDoc.uploadedBy && fileDoc.uploadedBy.toString() !== userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Delete from cloud storage
    const deleteSuccess = await provider.delete(fileKey);

    if (deleteSuccess) {
      // Remove from database
      await FileModel.findByIdAndDelete(fileDoc._id);
      console.log(`🗑️ File deleted from cloud and database: ${fileKey}`);
      
      res.json({
        message: "File deleted successfully",
        fileKey,
        provider: cloudStorageConfig.provider
      });
    } else {
      res.status(500).json({ 
        error: "Failed to delete file from cloud storage" 
      });
    }

  } catch (error) {
    console.error("❌ Error deleting file from cloud:", error);
    res.status(500).json({ 
      error: "Cloud deletion failed", 
      details: error.message 
    });
  }
};

/**
 * Get cloud storage status and configuration
 * GET /api/cloud/status
 */
export const getCloudStatus: RequestHandler = async (req, res) => {
  try {
    const config = cloudStorageConfig;
    
    // Test connection if cloud storage is enabled
    let connectionTest = null;
    if (config.enabled && config.provider !== 'local') {
      try {
        const provider = await initializeCloudProvider();
        if (provider.testConnection) {
          connectionTest = await provider.testConnection();
        }
      } catch (error) {
        connectionTest = { success: false, error: error.message };
      }
    }

    res.json({
      provider: config.provider,
      enabled: config.enabled,
      fallbackToLocal: config.fallbackToLocal,
      connectionTest,
      supportedProviders: ['local', 'aws-s3', 'cloudinary', 'google-cloud', 'azure'],
      features: {
        'local': ['Basic file storage'],
        'aws-s3': ['Scalable storage', 'CDN integration', 'Signed URLs'],
        'cloudinary': ['Image optimization', 'Video processing', 'Transformations', 'CDN'],
        'google-cloud': ['Global CDN', 'High availability', 'Advanced security'],
        'azure': ['Enterprise features', 'Global distribution', 'Advanced analytics']
      }
    });

  } catch (error) {
    console.error("❌ Error getting cloud status:", error);
    res.status(500).json({ 
      error: "Failed to get cloud status", 
      details: error.message 
    });
  }
};

/**
 * List files from cloud storage
 * GET /api/cloud/files?type=image&userId=xxx
 */
export const listCloudFiles: RequestHandler = async (req, res) => {
  try {
    const { type, userId, page = 1, limit = 20 } = req.query;

    await connectToMongo();

    // Build query for database
    const query: any = {};
    if (type && ['image', 'video', 'document'].includes(type as string)) {
      query.type = type;
    }
    if (userId) {
      query.uploadedBy = userId;
    }

    // Add filter for cloud-stored files
    query.tags = { $in: ['cloud'] };

    // Pagination
    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string)));
    const skip = (pageNum - 1) * limitNum;

    // Get files from database
    const [files, totalCount] = await Promise.all([
      FileModel.find(query)
        .populate('uploadedBy', 'name email')
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      FileModel.countDocuments(query)
    ]);

    const totalPages = Math.ceil(totalCount / limitNum);

    res.json({
      files,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      },
      provider: cloudStorageConfig.provider,
      summary: {
        totalFiles: totalCount,
        currentPageCount: files.length
      }
    });

  } catch (error) {
    console.error("❌ Error listing cloud files:", error);
    res.status(500).json({ 
      error: "Failed to list cloud files", 
      details: error.message 
    });
  }
};
