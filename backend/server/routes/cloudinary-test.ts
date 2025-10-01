import { RequestHandler } from "express";
import { v2 as cloudinary } from 'cloudinary';

/**
 * Test Cloudinary connection and configuration
 * GET /api/test/cloudinary
 */
export const testCloudinary: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    console.log("🧪 Testing Cloudinary configuration...");

    // Check if credentials are configured
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return res.json({
        success: false,
        error: "Cloudinary credentials not configured",
        missing: {
          cloudName: !cloudName,
          apiKey: !apiKey,
          apiSecret: !apiSecret
        },
        instructions: [
          "1. Sign up at cloudinary.com (free)",
          "2. Get your credentials from Dashboard",
          "3. Update .env file with your actual credentials",
          "4. Restart the server"
        ]
      });
    }

    // Configure Cloudinary
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret
    });

    // Test the connection
    const pingResult = await cloudinary.api.ping();
    
    console.log("✅ Cloudinary connection successful");

    // Get account usage info
    let usageInfo = null;
    try {
      usageInfo = await cloudinary.api.usage();
    } catch (usageError) {
      console.warn("⚠️ Could not fetch usage info:", usageError.message);
    }

    res.json({
      success: true,
      message: "Cloudinary connection successful!",
      config: {
        cloudName: cloudName,
        apiKey: apiKey.substring(0, 6) + "...", // Partially hide for security
        folder: process.env.CLOUDINARY_FOLDER || 'factify'
      },
      connectionTest: {
        ping: pingResult,
        timestamp: new Date().toISOString()
      },
      usage: usageInfo ? {
        plan: usageInfo.plan,
        credits: usageInfo.credits,
        objects: usageInfo.objects,
        bandwidth: usageInfo.bandwidth,
        storage: usageInfo.storage,
        requests: usageInfo.requests,
        transformations: usageInfo.transformations,
        derived_resources: usageInfo.derived_resources
      } : "Usage info not available",
      features: {
        freeQuota: {
          storage: "25 GB",
          bandwidth: "25 GB/month",
          transformations: "25,000/month",
          videos: "1,000 processing units/month"
        },
        capabilities: [
          "Automatic image optimization",
          "Real-time transformations",
          "Global CDN delivery",
          "Video processing",
          "AI-powered features",
          "Responsive image delivery"
        ]
      },
      nextSteps: [
        "Upload test image: POST /api/cloud/upload/image",
        "Check cloud status: GET /api/cloud/status",
        "List cloud files: GET /api/cloud/files"
      ]
    });

  } catch (error) {
    console.error("❌ Cloudinary test failed:", error);
    
    let errorMessage = error.message;
    let troubleshooting = [];

    // Provide specific troubleshooting based on error
    if (error.message.includes('Invalid API key')) {
      errorMessage = "Invalid API credentials";
      troubleshooting = [
        "Double-check your CLOUDINARY_API_KEY in .env",
        "Make sure there are no extra spaces",
        "Verify the key from your Cloudinary dashboard"
      ];
    } else if (error.message.includes('cloud_name')) {
      errorMessage = "Invalid cloud name";
      troubleshooting = [
        "Check your CLOUDINARY_CLOUD_NAME in .env",
        "Cloud name should not include 'https://' or spaces",
        "Get the exact cloud name from Cloudinary dashboard"
      ];
    } else if (error.message.includes('Must supply api_secret')) {
      errorMessage = "Missing API secret";
      troubleshooting = [
        "Add CLOUDINARY_API_SECRET to your .env file",
        "Get the API secret from Cloudinary dashboard",
        "Make sure the secret is not truncated"
      ];
    }

    res.status(400).json({
      success: false,
      error: errorMessage,
      details: error.message,
      troubleshooting,
      configCheck: {
        cloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: !!process.env.CLOUDINARY_API_KEY,
        apiSecret: !!process.env.CLOUDINARY_API_SECRET
      }
    });
  }
};

/**
 * Upload test image to Cloudinary
 * POST /api/test/cloudinary-upload
 */
export const testCloudinaryUpload: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    console.log("🧪 Testing Cloudinary upload...");

    // Configure Cloudinary
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });

    // Upload a test image (base64 encoded 1x1 pixel PNG)
    const testImageBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
    
    const uploadResult = await cloudinary.uploader.upload(testImageBase64, {
      folder: process.env.CLOUDINARY_FOLDER || 'factify',
      public_id: `test_${Date.now()}`,
      resource_type: 'image',
      overwrite: true
    });

    console.log("✅ Test upload successful:", uploadResult.public_id);

    // Clean up test image
    setTimeout(async () => {
      try {
        await cloudinary.uploader.destroy(uploadResult.public_id);
        console.log("🗑️ Test image cleaned up");
      } catch (cleanupError) {
        console.warn("⚠️ Could not cleanup test image:", cleanupError.message);
      }
    }, 5000);

    res.json({
      success: true,
      message: "Cloudinary upload test successful!",
      testUpload: {
        publicId: uploadResult.public_id,
        url: uploadResult.secure_url,
        size: uploadResult.bytes,
        format: uploadResult.format,
        createdAt: uploadResult.created_at
      },
      note: "Test image will be automatically deleted in 5 seconds"
    });

  } catch (error) {
    console.error("❌ Cloudinary upload test failed:", error);
    res.status(400).json({
      success: false,
      error: "Upload test failed",
      details: error.message
    });
  }
};
