import { RequestHandler } from "express";
import { Request, Response } from "express";
import path from 'path';
import fs from 'fs';
import { uploadConfigs, validateFile, cleanupFile, getFileInfo, getFileUrl } from "../config/fileStorage";
import { connectToMongo } from "../db";
import { ActivityModel } from "../models/activity";
import { FileModel } from "../models/file";

/**
 * Upload single image file
 * POST /api/files/upload/image
 */
export const uploadImage: RequestHandler = (req, res) => {
  uploadConfigs.singleImage(req, res, async (err) => {
    if (err) {
      console.error("❌ Image upload error:", err.message);
      return res.status(400).json({ 
        error: "Image upload failed", 
        details: err.message 
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No image file provided" });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      cleanupFile(file.path);
      return res.status(400).json({ error: validation.error });
    }

    console.log(`📸 Image uploaded: ${file.filename} (${Math.round(file.size / 1024)}KB)`);

    try {
      // Save file metadata to MongoDB
      await connectToMongo();
      const { userId } = req.body; // Expecting userId in request body
      
      const fileDoc = new FileModel({
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        type: 'image',
        path: file.path,
        url: getFileUrl(file.filename, 'image'),
        uploadedBy: userId || null,
        tags: ['uploaded', 'image']
      });

      await fileDoc.save();
      console.log(`💾 Image metadata saved to MongoDB: ${fileDoc._id}`);

      res.json({
        message: "Image uploaded successfully",
        file: {
          id: fileDoc._id,
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          url: getFileUrl(file.filename, 'image'),
          uploadedAt: fileDoc.uploadedAt,
          mongoId: fileDoc._id
        }
      });
    } catch (dbError) {
      console.error("❌ Error saving file metadata:", dbError);
      // Still return success since file was uploaded, just log the DB error
      res.json({
        message: "Image uploaded successfully (metadata save failed)",
        file: {
          id: file.filename,
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
          url: getFileUrl(file.filename, 'image'),
          uploadedAt: new Date().toISOString()
        }
      });
    }
  });
};

/**
 * Upload single video file
 * POST /api/files/upload/video
 */
export const uploadVideo: RequestHandler = (req, res) => {
  uploadConfigs.singleVideo(req, res, async (err) => {
    if (err) {
      console.error("❌ Video upload error:", err.message);
      return res.status(400).json({ 
        error: "Video upload failed", 
        details: err.message 
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No video file provided" });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      cleanupFile(file.path);
      return res.status(400).json({ error: validation.error });
    }

    console.log(`🎥 Video uploaded: ${file.filename} (${Math.round(file.size / 1024 / 1024)}MB)`);

    res.json({
      message: "Video uploaded successfully",
      file: {
        id: file.filename,
        originalName: file.originalname,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
        url: getFileUrl(file.filename, 'video'),
        uploadedAt: new Date().toISOString()
      }
    });
  });
};

/**
 * Upload single document file
 * POST /api/files/upload/document
 */
export const uploadDocument: RequestHandler = (req, res) => {
  uploadConfigs.singleDocument(req, res, async (err) => {
    if (err) {
      console.error("❌ Document upload error:", err.message);
      return res.status(400).json({ 
        error: "Document upload failed", 
        details: err.message 
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No document file provided" });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      cleanupFile(file.path);
      return res.status(400).json({ error: validation.error });
    }

    console.log(`📄 Document uploaded: ${file.filename} (${Math.round(file.size / 1024)}KB)`);

    res.json({
      message: "Document uploaded successfully",
      file: {
        id: file.filename,
        originalName: file.originalname,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
        url: getFileUrl(file.filename, 'document'),
        uploadedAt: new Date().toISOString()
      }
    });
  });
};

/**
 * Serve image files
 * GET /api/files/image/:filename
 */
export const serveImage: RequestHandler = (req, res) => {
  const { filename } = req.params;
  const imagePath = path.join(process.cwd(), 'server', 'uploads', 'images', filename);

  // Security check - ensure filename doesn't contain path traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const fileInfo = getFileInfo(imagePath);
  if (!fileInfo.exists) {
    return res.status(404).json({ error: "Image not found" });
  }

  // Set appropriate headers
  res.setHeader('Content-Type', `image/${path.extname(filename).slice(1)}`);
  res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
  
  // Stream the file
  const fileStream = fs.createReadStream(imagePath);
  fileStream.pipe(res);

  fileStream.on('error', (error) => {
    console.error(`❌ Error serving image ${filename}:`, error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Error serving image" });
    }
  });
};

/**
 * Serve video files
 * GET /api/files/video/:filename
 */
export const serveVideo: RequestHandler = (req, res) => {
  const { filename } = req.params;
  const videoPath = path.join(process.cwd(), 'server', 'uploads', 'videos', filename);

  // Security check
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const fileInfo = getFileInfo(videoPath);
  if (!fileInfo.exists) {
    return res.status(404).json({ error: "Video not found" });
  }

  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    // Support for video streaming with range requests
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(videoPath, { start, end });
    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4',
    };
    res.writeHead(206, head);
    file.pipe(res);
  } else {
    const head = {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'public, max-age=86400'
    };
    res.writeHead(200, head);
    fs.createReadStream(videoPath).pipe(res);
  }
};

/**
 * Serve document files
 * GET /api/files/document/:filename
 */
export const serveDocument: RequestHandler = (req, res) => {
  const { filename } = req.params;
  const documentPath = path.join(process.cwd(), 'server', 'uploads', 'documents', filename);

  // Security check
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const fileInfo = getFileInfo(documentPath);
  if (!fileInfo.exists) {
    return res.status(404).json({ error: "Document not found" });
  }

  // Set appropriate headers based on file type
  const extension = path.extname(filename).toLowerCase();
  let contentType = 'application/octet-stream';
  
  switch (extension) {
    case '.pdf':
      contentType = 'application/pdf';
      break;
    case '.txt':
      contentType = 'text/plain';
      break;
    case '.doc':
      contentType = 'application/msword';
      break;
    case '.docx':
      contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      break;
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  
  const fileStream = fs.createReadStream(documentPath);
  fileStream.pipe(res);

  fileStream.on('error', (error) => {
    console.error(`❌ Error serving document ${filename}:`, error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Error serving document" });
    }
  });
};

/**
 * Serve heatmap files (Grad-CAM visualizations)
 * GET /api/files/heatmap/:filename
 */
export const serveHeatmap: RequestHandler = (req, res) => {
  const { filename } = req.params;
  const heatmapPath = path.join(process.cwd(), 'server', 'uploads', 'heatmaps', filename);

  // Security check
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const fileInfo = getFileInfo(heatmapPath);
  if (!fileInfo.exists) {
    return res.status(404).json({ error: "Heatmap not found" });
  }

  // Set appropriate headers for image
  const extension = path.extname(filename).toLowerCase();
  let contentType = 'image/png'; // Default to PNG
  
  switch (extension) {
    case '.png':
      contentType = 'image/png';
      break;
    case '.jpg':
    case '.jpeg':
      contentType = 'image/jpeg';
      break;
    case '.gif':
      contentType = 'image/gif';
      break;
    case '.webp':
      contentType = 'image/webp';
      break;
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
  res.setHeader('Content-Length', fileInfo.size);
  
  const fileStream = fs.createReadStream(heatmapPath);
  fileStream.pipe(res);

  fileStream.on('error', (error) => {
    console.error(`❌ Error serving heatmap ${filename}:`, error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Error serving heatmap" });
    }
  });
};

/**
 * Get file information
 * GET /api/files/info/:type/:filename
 */
export const getFileInformation: RequestHandler = (req, res) => {
  const { type, filename } = req.params;
  
  if (!['image', 'video', 'document'].includes(type)) {
    return res.status(400).json({ error: "Invalid file type" });
  }

  const filePath = path.join(process.cwd(), 'server', 'uploads', `${type}s`, filename);
  const fileInfo = getFileInfo(filePath);

  if (!fileInfo.exists) {
    return res.status(404).json({ error: "File not found" });
  }

  res.json({
    filename,
    type,
    ...fileInfo,
    url: getFileUrl(filename, type as any)
  });
};

/**
 * Delete uploaded file
 * DELETE /api/files/:type/:filename
 */
export const deleteFile: RequestHandler = (req, res) => {
  const { type, filename } = req.params;
  
  if (!['image', 'video', 'document'].includes(type)) {
    return res.status(400).json({ error: "Invalid file type" });
  }

  // Security check
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: "Invalid filename" });
  }

  const filePath = path.join(process.cwd(), 'server', 'uploads', `${type}s`, filename);
  
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`🗑️ Deleted file: ${filename}`);
      res.json({ message: "File deleted successfully", filename });
    } else {
      res.status(404).json({ error: "File not found" });
    }
  } catch (error) {
    console.error(`❌ Error deleting file ${filename}:`, error);
    res.status(500).json({ error: "Failed to delete file" });
  }
};

/**
 * List files in directory
 * GET /api/files/list/:type
 */
export const listFiles: RequestHandler = (req, res) => {
  const { type } = req.params;
  
  if (!['image', 'video', 'document'].includes(type)) {
    return res.status(400).json({ error: "Invalid file type" });
  }

  const dirPath = path.join(process.cwd(), 'server', 'uploads', `${type}s`);
  
  try {
    const files = fs.readdirSync(dirPath).map(filename => {
      const filePath = path.join(dirPath, filename);
      const fileInfo = getFileInfo(filePath);
      return {
        filename,
        ...fileInfo,
        url: getFileUrl(filename, type as any)
      };
    });

    res.json({
      type,
      count: files.length,
      files
    });
  } catch (error) {
    console.error(`❌ Error listing ${type} files:`, error);
    res.status(500).json({ error: `Failed to list ${type} files` });
  }
};

/**
 * Get files from MongoDB with metadata
 * GET /api/files/database/:type?userId=xxx
 */
export const getFilesFromDatabase: RequestHandler = async (req, res) => {
  try {
    await connectToMongo();
    
    const { type } = req.params;
    const { userId, page = 1, limit = 20 } = req.query;
    
    // Build query
    const query: any = {};
    if (type && ['image', 'video', 'document'].includes(type)) {
      query.type = type;
    }
    if (userId) {
      query.uploadedBy = userId;
    }

    // Calculate pagination
    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string)));
    const skip = (pageNum - 1) * limitNum;

    // Get files with pagination
    const [files, totalCount] = await Promise.all([
      FileModel.find(query)
        .populate('uploadedBy', 'name email')
        .populate('processingResults.activityId')
        .sort({ uploadedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      FileModel.countDocuments(query)
    ]);

    // Add file existence check
    const filesWithStatus = files.map(file => {
      const fileExists = fs.existsSync(file.path);
      return {
        ...file,
        fileExists,
        sizeFormatted: `${Math.round(file.size / 1024)}KB`,
        uploadedAtFormatted: new Date(file.uploadedAt).toLocaleDateString()
      };
    });

    const totalPages = Math.ceil(totalCount / limitNum);

    res.json({
      files: filesWithStatus,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      },
      summary: {
        totalFiles: totalCount,
        currentPageCount: files.length,
        types: type ? [type] : ['image', 'video', 'document']
      }
    });

  } catch (error) {
    console.error("❌ Error getting files from database:", error);
    res.status(500).json({ 
      error: "Failed to get files from database", 
      details: error.message 
    });
  }
};
