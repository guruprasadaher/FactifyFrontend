import { RequestHandler } from "express";
import { uploadConfigs, validateFile } from "../config/fileStorage";
import { deepfakeDetectionService } from "../services/deepfakeDetection";
import { connectToMongo } from "../db";
import { ActivityModel } from "../models/activity";
import { FileModel } from "../models/file";
import axios from "axios";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileTypes } from "../config/fileStorage";
import { Readable } from "stream";

// Helper to parse optional MesoNet overrides from request body (supports multipart fields or JSON)
function parseMesoOverrides(body: any) {
  const src = body?.meso || body || {};
  const framesRaw = src.mesoFrames ?? src.frames;
  const thrRaw = src.mesoThreshold ?? src.threshold;
  const invertRaw = src.mesoInvert ?? src.invert;
  const outIdxRaw = src.mesoOutputIndex ?? src.outputIndex;
  const toBool = (v: any) => v === true || v === 'true' || v === '1' || v === 1 || v === 'on';
  const frames = framesRaw !== undefined && framesRaw !== '' ? parseInt(String(framesRaw), 10) : undefined;
  const threshold = thrRaw !== undefined && thrRaw !== '' ? parseFloat(String(thrRaw)) : undefined;
  const invert = invertRaw !== undefined ? toBool(invertRaw) : undefined;
  const outputIndex = outIdxRaw !== undefined && outIdxRaw !== '' ? parseInt(String(outIdxRaw), 10) : undefined;
  return { frames, threshold, invert, outputIndex };
}

/**
 * Analyze uploaded image for deepfake content
 * POST /api/deepfake/analyze/image
 */
export const analyzeImageForDeepfake: RequestHandler = (req, res) => {
  console.log("🔍 Starting image analysis request...");
  
  uploadConfigs.singleImage(req, res, async (err) => {
    if (err) {
      console.error("❌ Image upload error:", err.message);
      console.error("❌ Full error:", err);
      return res.status(400).json({ 
        error: "Image upload failed", 
        details: err.message,
        code: err.code || 'UPLOAD_ERROR'
      });
    }

    const file = req.file;
    console.log("📁 File received:", file ? {
      filename: file.filename,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    } : 'No file');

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
      console.log(`🔍 Starting deepfake analysis with provider: ${deepfakeDetectionService.getProvider()}`);
      const deepfakeResult = await deepfakeDetectionService.analyzeImage(file.path);
      console.log(`📊 Analysis result:`, {
        isDeepfake: deepfakeResult.isDeepfake,
        confidence: deepfakeResult.confidence,
        provider: deepfakeResult.provider,
        analysis: deepfakeResult.analysis.substring(0, 100) + '...'
      });
      
      // Even if there's an error, we can still return the result (it will have fallback data)
      if (deepfakeResult.error) {
        console.warn(`⚠️ Deepfake analysis had issues but continuing: ${deepfakeResult.error}`);
        // Don't return error - continue with the fallback result
      }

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
        mediaInfo: {
          source: 'upload',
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
          processingTime: deepfakeResult.processingTime,
          heatmapUrl: (deepfakeResult as any).heatmapUrl || null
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
  console.log("🎬 Starting video analysis request...");
  
  uploadConfigs.singleVideo(req, res, async (err) => {
    if (err) {
      console.error("❌ Video upload error:", err.message);
      console.error("❌ Full error:", err);
      return res.status(400).json({ 
        error: "Video upload failed", 
        details: err.message,
        code: err.code || 'UPLOAD_ERROR'
      });
    }

    const file = req.file;
    console.log("📁 Video file received:", file ? {
      filename: file.filename,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    } : 'No file');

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
      console.log(`🔍 Starting video deepfake analysis with provider: ${deepfakeDetectionService.getProvider()}`);
      const deepfakeResult = await deepfakeDetectionService.analyzeVideo(file.path);
      console.log(`📊 Video analysis result:`, {
        isDeepfake: deepfakeResult.isDeepfake,
        confidence: deepfakeResult.confidence,
        provider: deepfakeResult.provider,
        analysis: deepfakeResult.analysis.substring(0, 100) + '...'
      });
      
      // Even if there's an error, we can still return the result (it will have fallback data)
      if (deepfakeResult.error) {
        console.warn(`⚠️ Video deepfake analysis had issues but continuing: ${deepfakeResult.error}`);
        // Don't return error - continue with the fallback result
      }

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
        mediaInfo: {
          source: 'upload',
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
          processingTime: deepfakeResult.processingTime,
          sampleHeatmaps: (deepfakeResult as any).sampleHeatmaps || [],
          framesAnalyzed: (deepfakeResult as any).framesAnalyzed || 0,
          fakeFramesCount: (deepfakeResult as any).fakeFramesCount || 0,
          fakeFrameRatio: (deepfakeResult as any).fakeFrameRatio || 0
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
 * Analyze a remote media URL (image or video) for deepfake content
 * POST /api/deepfake/analyze/url
 * Body: { url: string, userId?: string }
 */
export const analyzeUrlForDeepfake: RequestHandler = async (req, res) => {
  try {
    const { url, userId, meso: mesoBody, frames, threshold, invert, outputIndex } = req.body as any;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: "A valid media URL is required" });
    }

    // Basic scheme validation
    let parsedUrl: URL;
    try { parsedUrl = new URL(url); } catch { return res.status(400).json({ error: "Invalid URL" }); }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: "Only HTTP/HTTPS URLs are supported" });
    }

    // Fetch HEAD (or GET) to detect content-type when possible
    let contentType = '';
    try {
      const headResp = await axios.head(url, { timeout: 10000, validateStatus: () => true });
      if (headResp.status >= 200 && headResp.status < 400) {
        contentType = (headResp.headers['content-type'] as string) || '';
      }
    } catch {}

    // Fallback to extension inference
    const extFromUrl = path.extname(parsedUrl.pathname).toLowerCase();

    const isImage = contentType
      ? fileTypes.images.mimeTypes.includes(contentType.split(';')[0])
      : fileTypes.images.extensions.includes(extFromUrl);
    const isVideo = contentType
      ? fileTypes.videos.mimeTypes.includes(contentType.split(';')[0])
      : fileTypes.videos.extensions.includes(extFromUrl);

    // Special-case YouTube
    const isYouTube = /(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(parsedUrl.hostname);
    if (!isImage && !isVideo && !isYouTube) {
      return res.status(400).json({ error: "Unsupported media type. Provide a direct link to an image or video, or a YouTube link." });
    }

    // Prepare local temp file path
    const random = crypto.randomBytes(8).toString('hex');
    const guessedExt = isImage
      ? (fileTypes.images.extensions.includes(extFromUrl) ? extFromUrl : '.jpg')
      : (fileTypes.videos.extensions.includes(extFromUrl) ? extFromUrl : '.mp4');
    const filename = `${Date.now()}_${random}${guessedExt}`;
    const destDir = 'server/uploads/temp';
    const destPath = path.join(destDir, filename);

    // Gather media metadata (YouTube only)
    let mediaInfo: any = { source: 'url', url };
    let youTubeMeta: any = null;
    if (isYouTube) {
      try {
        const { default: ytdl } = await import('ytdl-core');
        const info = await ytdl.getInfo(url);
        const v = info.videoDetails;
        youTubeMeta = {
          title: v.title,
          description: (v as any).shortDescription || (v as any).description,
          author: v.author?.name,
          durationSec: parseInt(v.lengthSeconds || '0', 10) || undefined,
          thumbnails: v.thumbnails || []
        };
        mediaInfo = { ...mediaInfo, ...youTubeMeta };
      } catch (e) {
        // Non-fatal if metadata fails
      }
    } else {
      mediaInfo = {
        ...mediaInfo,
        filename: path.basename(parsedUrl.pathname),
        contentType: contentType || undefined
      };
    }

    // Stream download to disk (YouTube via ytdl-core; direct via axios)
    const MAX_BYTES = 100 * 1024 * 1024; // 100MB cap
    try {
      let readable: Readable;
      if (isYouTube) {
        const { default: ytdl } = await import('ytdl-core');
        if (!ytdl.validateURL(url)) {
          return res.status(400).json({ error: 'Invalid YouTube URL' });
        }
        readable = ytdl(url, { quality: 'highest', filter: 'audioandvideo' }) as unknown as Readable;
      } else {
        const response = await axios.get(url, { responseType: 'stream', timeout: 20000 });
        // Content-Length guard when available
        const clen = response.headers['content-length'] ? parseInt(response.headers['content-length'] as string, 10) : 0;
        if (clen && clen > MAX_BYTES) {
          return res.status(400).json({ error: `File too large (>${Math.round(MAX_BYTES/1024/1024)}MB)` });
        }
        readable = response.data as Readable;
      }

      await new Promise<void>((resolve, reject) => {
        const writer = fs.createWriteStream(destPath);
        let downloaded = 0;
        readable.on('data', (chunk: Buffer) => {
          downloaded += chunk.length;
          if (downloaded > MAX_BYTES) {
            readable.destroy(new Error('File too large'));
          }
        });
        readable.on('error', (e) => reject(e));
        writer.on('error', (e) => reject(e));
        writer.on('finish', () => resolve());
        readable.pipe(writer);
      });
    } catch (e) {
      return res.status(400).json({ error: "Failed to download media from URL", details: (e as Error).message });
    }

    // Analyze downloaded file
    const started = Date.now();
    const deepfakeResult = isImage 
      ? await deepfakeDetectionService.analyzeImage(destPath)
      : await deepfakeDetectionService.analyzeVideo(destPath);

    // Cleanup temp file
    try { fs.unlinkSync(destPath); } catch {}

    deepfakeResult.processingTime = deepfakeResult.processingTime ?? (Date.now() - started);
    if (deepfakeResult.error) {
      return res.status(500).json({ error: 'Deepfake analysis failed', details: deepfakeResult.error, provider: deepfakeResult.provider });
    }

    // Log activity (optional)
    try {
      if (userId) {
        await connectToMongo();
        const activity = new ActivityModel({
          userId,
          type: (isImage && !isYouTube) ? 'image_detection' : 'video_detection',
          content: `Deepfake analysis of remote ${isImage ? 'image' : 'video'}: ${url}`,
          result: {
            prediction: deepfakeResult.isDeepfake ? 'fake' : 'real',
            confidence: deepfakeResult.confidence,
            analysis: deepfakeResult.analysis
          },
          metadata: {
            sourceUrl: url,
            processingTime: deepfakeResult.processingTime,
            deepfakeProvider: deepfakeResult.provider,
            deepfakeDetails: deepfakeResult.details
          }
        });
        await activity.save();
      }
    } catch (dbErr) {
      console.error('❌ Error logging URL deepfake analysis:', dbErr);
    }

    // Respond
    res.json({
      success: true,
      message: `${isImage ? 'Image' : 'Video'} deepfake analysis completed`,
      source: { url },
      mediaInfo,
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
  } catch (error: any) {
    console.error("❌ URL deepfake analysis error:", error);
    res.status(500).json({ error: "Deepfake analysis failed", details: error.message });
  }
};

/**
 * Get deepfake detection service status
 * GET /api/deepfake/status
 */
export const getDeepfakeStatus: RequestHandler = async (req, res) => {
  try {
    const config = deepfakeDetectionService.getConfig();
    const readiness: any = {};

    if (config.provider === 'mesonet' && config.mesonet) {
      const py = config.mesonet.python || 'python';
      const repoDir = config.mesonet.repoDir;
      const weights = config.mesonet.weights;
      // Check python available
      let pythonOk = false;
      try {
        const { spawnSync } = await import('child_process');
        const r = spawnSync(py, ['--version'], { timeout: 3000 });
        pythonOk = r.status === 0;
      } catch {}
      // Check paths
      const repoExists = !!repoDir && fs.existsSync(repoDir);
      const weightsExists = !!weights && fs.existsSync(weights);
      readiness.mesonet = {
        python: py,
        pythonAvailable: pythonOk,
        repoDir,
        repoExists,
        weights,
        weightsExists,
        frames: config.mesonet.frames,
        threshold: config.mesonet.threshold
      };
    }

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
        recommendedThreshold: "70% for balanced accuracy",
        mesonet: readiness.mesonet || null
      },
      readiness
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
