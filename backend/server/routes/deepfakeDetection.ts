import { RequestHandler } from "express";
import { uploadConfigs, validateFile } from "../config/fileStorage";
import { deepfakeDetectionService } from "../services/deepfakeDetection";
import { connectToMongo } from "../db";
import { ActivityModel } from "../models/activity";
import { FileModel } from "../models/file";

/**
 * Analyze uploaded image for deepfake content
 * POST /api/deepfake/analyze/image
 */
export const analyzeImageForDeepfake: RequestHandler = (req, res) => {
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
      return res.status(400).json({ error: validation.error });
    }

    try {
      console.log(`🔍 Analyzing image for deepfake: ${file.filename}`);

      // Analyze the image for deepfake content
      const deepfakeResult = await deepfakeDetectionService.analyzeImage(file.path);

      // Log activity to database
      try {
        await connectToMongo();
        const { userId } = req.body;

        if (userId) {
          const activity = new ActivityModel({
            userId,
            type: 'image_detection',
            content: `Deepfake analysis of image: ${file.originalname}`,
            result: {
              prediction: deepfakeResult.isDeepfake ? 'fake' : 'real',
              confidence: deepfakeResult.confidence,
              analysis: deepfakeResult.analysis
            },
            metadata: {
              fileName: file.filename,
              fileSize: file.size,
              contentType: file.mimetype,
              processingTime: deepfakeResult.processingTime,
              deepfakeProvider: deepfakeResult.provider,
              deepfakeDetails: deepfakeResult.details
            }
          });

          await activity.save();
          console.log(`📊 Deepfake analysis logged to activity: ${activity._id}`);
        }
      } catch (dbError) {
        console.error("❌ Error logging deepfake analysis:", dbError);
      }

      // Return analysis results
      res.json({
        success: true,
        message: "Image deepfake analysis completed",
        file: {
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype
        },
        deepfakeAnalysis: {
          isDeepfake: deepfakeResult.isDeepfake,
          confidence: deepfakeResult.confidence,
          provider: deepfakeResult.provider,
          analysis: deepfakeResult.analysis,
          details: deepfakeResult.details,
          processingTime: deepfakeResult.processingTime
        },
        recommendation: deepfakeResult.isDeepfake 
          ? "⚠️ This image shows signs of AI manipulation. Exercise caution when sharing or believing this content."
          : "✅ This image appears to be authentic based on our analysis."
      });

    } catch (error) {
      console.error("❌ Deepfake analysis error:", error);
      res.status(500).json({ 
        error: "Deepfake analysis failed", 
        details: error.message 
      });
    }
  });
};

/**
 * Analyze uploaded video for deepfake content
 * POST /api/deepfake/analyze/video
 */
export const analyzeVideoForDeepfake: RequestHandler = (req, res) => {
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
      return res.status(400).json({ error: validation.error });
    }

    try {
      console.log(`🔍 Analyzing video for deepfake: ${file.filename}`);

      // Analyze the video for deepfake content
      const deepfakeResult = await deepfakeDetectionService.analyzeVideo(file.path);

      // Log activity to database
      try {
        await connectToMongo();
        const { userId } = req.body;

        if (userId) {
          const activity = new ActivityModel({
            userId,
            type: 'video_detection',
            content: `Deepfake analysis of video: ${file.originalname}`,
            result: {
              prediction: deepfakeResult.isDeepfake ? 'fake' : 'real',
              confidence: deepfakeResult.confidence,
              analysis: deepfakeResult.analysis
            },
            metadata: {
              fileName: file.filename,
              fileSize: file.size,
              contentType: file.mimetype,
              processingTime: deepfakeResult.processingTime,
              deepfakeProvider: deepfakeResult.provider,
              deepfakeDetails: deepfakeResult.details
            }
          });

          await activity.save();
          console.log(`📊 Deepfake analysis logged to activity: ${activity._id}`);
        }
      } catch (dbError) {
        console.error("❌ Error logging deepfake analysis:", dbError);
      }

      // Return analysis results
      res.json({
        success: true,
        message: "Video deepfake analysis completed",
        file: {
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
          mimetype: file.mimetype
        },
        deepfakeAnalysis: {
          isDeepfake: deepfakeResult.isDeepfake,
          confidence: deepfakeResult.confidence,
          provider: deepfakeResult.provider,
          analysis: deepfakeResult.analysis,
          details: deepfakeResult.details,
          processingTime: deepfakeResult.processingTime
        },
        recommendation: deepfakeResult.isDeepfake 
          ? "⚠️ This video shows signs of AI manipulation. Exercise caution when sharing or believing this content."
          : "✅ This video appears to be authentic based on our analysis."
      });

    } catch (error) {
      console.error("❌ Deepfake analysis error:", error);
      res.status(500).json({ 
        error: "Deepfake analysis failed", 
        details: error.message 
      });
    }
  });
};

/**
 * Get deepfake detection service status
 * GET /api/deepfake/status
 */
export const getDeepfakeStatus: RequestHandler = async (req, res) => {
  try {
    const config = deepfakeDetectionService.getConfig();

    res.json({
      service: "Deepfake Detection Service",
      status: config.enabled ? "enabled" : "disabled",
      provider: config.provider,
      threshold: config.threshold,
      hasApiKey: config.hasApiKey,
      supportedProviders: [
        {
          name: "microsoft",
          description: "Microsoft Video Authenticator",
          features: ["Face swap detection", "Lip sync detection", "High accuracy"],
          cost: "Azure Cognitive Services pricing"
        },
        {
          name: "sensity",
          description: "Sensity AI TrueMedia",
          features: ["Multi-modal detection", "Audio analysis", "Professional grade"],
          cost: "API pricing available"
        },
        {
          name: "deepware",
          description: "Deepware Scanner",
          features: ["Real-time detection", "Browser integration", "Fast processing"],
          cost: "Free tier + paid plans"
        },
        {
          name: "reality-defender",
          description: "Reality Defender",
          features: ["Comprehensive analysis", "Enterprise features", "Multi-format support"],
          cost: "Enterprise pricing"
        },
        {
          name: "local",
          description: "Local Mock Analysis",
          features: ["Development testing", "No API required", "Instant results"],
          cost: "Free"
        }
      ],
      capabilities: {
        images: ["Face swap detection", "Synthetic face detection", "AI-generated content"],
        videos: ["Deepfake videos", "Lip sync manipulation", "Temporal inconsistencies"],
        analysis: ["Confidence scoring", "Detailed reports", "Manipulation techniques"]
      },
      configuration: {
        currentProvider: config.provider,
        confidenceThreshold: `${config.threshold}%`,
        apiConfigured: config.hasApiKey,
        recommendedThreshold: "70% for balanced accuracy"
      }
    });

  } catch (error) {
    console.error("❌ Error getting deepfake status:", error);
    res.status(500).json({ 
      error: "Failed to get deepfake status", 
      details: error.message 
    });
  }
};

/**
 * Analyze existing file by ID for deepfake content
 * POST /api/deepfake/analyze/file/:fileId
 */
export const analyzeExistingFile: RequestHandler = async (req, res) => {
  try {
    const { fileId } = req.params;
    const { userId } = req.body;

    if (!fileId) {
      return res.status(400).json({ error: "File ID is required" });
    }

    await connectToMongo();

    // Find the file in database
    const fileDoc = await FileModel.findById(fileId);
    if (!fileDoc) {
      return res.status(404).json({ error: "File not found" });
    }

    // Check if user owns the file (if userId provided)
    if (userId && fileDoc.uploadedBy && fileDoc.uploadedBy.toString() !== userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Determine file type and analyze
    let deepfakeResult;
    if (fileDoc.type === 'image') {
      deepfakeResult = await deepfakeDetectionService.analyzeImage(fileDoc.path);
    } else if (fileDoc.type === 'video') {
      deepfakeResult = await deepfakeDetectionService.analyzeVideo(fileDoc.path);
    } else {
      return res.status(400).json({ error: "File type not supported for deepfake analysis" });
    }

    // Update file document with analysis results
    fileDoc.processingResults = {
      prediction: deepfakeResult.isDeepfake ? 'fake' : 'real',
      confidence: deepfakeResult.confidence,
      analysis: deepfakeResult.analysis
    };
    fileDoc.isProcessed = true;
    await fileDoc.save();

    // Log activity
    if (userId) {
      const activity = new ActivityModel({
        userId,
        type: `${fileDoc.type}_detection` as any,
        content: `Deepfake analysis of existing ${fileDoc.type}: ${fileDoc.originalName}`,
        result: {
          prediction: deepfakeResult.isDeepfake ? 'fake' : 'real',
          confidence: deepfakeResult.confidence,
          analysis: deepfakeResult.analysis
        },
        metadata: {
          fileName: fileDoc.filename,
          fileSize: fileDoc.size,
          contentType: fileDoc.mimetype,
          processingTime: deepfakeResult.processingTime,
          deepfakeProvider: deepfakeResult.provider,
          deepfakeDetails: deepfakeResult.details
        }
      });

      await activity.save();
    }

    res.json({
      success: true,
      message: `${fileDoc.type} deepfake analysis completed`,
      file: {
        id: fileDoc._id,
        filename: fileDoc.filename,
        originalName: fileDoc.originalName,
        type: fileDoc.type
      },
      deepfakeAnalysis: {
        isDeepfake: deepfakeResult.isDeepfake,
        confidence: deepfakeResult.confidence,
        provider: deepfakeResult.provider,
        analysis: deepfakeResult.analysis,
        details: deepfakeResult.details,
        processingTime: deepfakeResult.processingTime
      },
      recommendation: deepfakeResult.isDeepfake 
        ? "⚠️ This content shows signs of AI manipulation. Exercise caution when sharing or believing this content."
        : "✅ This content appears to be authentic based on our analysis."
    });

  } catch (error) {
    console.error("❌ Existing file deepfake analysis error:", error);
    res.status(500).json({ 
      error: "Deepfake analysis failed", 
      details: error.message 
    });
  }
};
