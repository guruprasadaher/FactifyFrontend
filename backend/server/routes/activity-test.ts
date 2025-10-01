import { RequestHandler } from "express";
import { connectToMongo } from "../db";
import { ActivityModel } from "../models/activity";
import { UserModel } from "../models/user";

/**
 * Create sample activities for testing
 * POST /api/test/create-sample-activities
 */
export const createSampleActivities: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    console.log("🧪 Creating sample activities...");
    await connectToMongo();

    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Verify user exists
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Sample activities data
    const sampleActivities = [
      {
        userId,
        type: 'text_detection',
        content: 'Breaking: Scientists discover new planet with potential for life!',
        result: {
          prediction: 'fake',
          confidence: 87,
          analysis: 'This claim lacks credible scientific sources and contains sensationalized language typical of misinformation.',
          sources: ['factcheck.org', 'snopes.com']
        },
        metadata: {
          processingTime: 1250
        }
      },
      {
        userId,
        type: 'text_detection',
        content: 'Local weather forecast: Sunny skies expected tomorrow with temperatures reaching 75°F.',
        result: {
          prediction: 'real',
          confidence: 95,
          analysis: 'Standard weather forecast format with realistic temperature data.',
          sources: ['weather.gov', 'noaa.gov']
        },
        metadata: {
          processingTime: 890
        }
      },
      {
        userId,
        type: 'image_detection',
        content: 'Image showing supposed UFO sighting over major city',
        result: {
          prediction: 'fake',
          confidence: 78,
          analysis: 'Image analysis reveals signs of digital manipulation and inconsistent lighting.',
          sources: ['tineye.com', 'forensics.ai']
        },
        metadata: {
          contentType: 'image/jpeg',
          fileSize: 2048576,
          fileName: 'ufo_sighting.jpg',
          processingTime: 3400
        }
      },
      {
        userId,
        type: 'url_detection',
        content: 'https://example-news-site.com/breaking-celebrity-scandal',
        result: {
          prediction: 'fake',
          confidence: 92,
          analysis: 'Domain has no credible journalistic history and content matches known misinformation patterns.',
          sources: ['mediabiascheck.com', 'allsides.com']
        },
        metadata: {
          url: 'https://example-news-site.com/breaking-celebrity-scandal',
          processingTime: 2100
        }
      },
      {
        userId,
        type: 'text_detection',
        content: 'COVID-19 vaccines have been proven safe and effective by multiple clinical trials.',
        result: {
          prediction: 'real',
          confidence: 98,
          analysis: 'Statement aligns with established scientific consensus and peer-reviewed research.',
          sources: ['cdc.gov', 'who.int', 'nejm.org']
        },
        metadata: {
          processingTime: 1100
        }
      },
      {
        userId,
        type: 'image_detection',
        content: 'Official government press release document',
        result: {
          prediction: 'real',
          confidence: 89,
          analysis: 'Document formatting and metadata consistent with official government publications.',
          sources: ['gov.archives', 'whitehouse.gov']
        },
        metadata: {
          contentType: 'application/pdf',
          fileSize: 1024000,
          fileName: 'press_release_2024.pdf',
          processingTime: 2800
        }
      }
    ];

    // Create activities with some time variation
    const createdActivities = [];
    for (let i = 0; i < sampleActivities.length; i++) {
      const activity = new ActivityModel(sampleActivities[i]);
      
      // Set different creation times (spread over last 7 days)
      const daysAgo = Math.floor(Math.random() * 7);
      const hoursAgo = Math.floor(Math.random() * 24);
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - daysAgo);
      createdAt.setHours(createdAt.getHours() - hoursAgo);
      
      activity.createdAt = createdAt;
      activity.updatedAt = createdAt;
      
      await activity.save();
      createdActivities.push(activity);
    }

    console.log(`✅ Created ${createdActivities.length} sample activities for user ${userId}`);

    res.json({
      message: "Sample activities created successfully",
      count: createdActivities.length,
      activities: createdActivities.map(activity => ({
        id: activity._id,
        type: activity.type,
        prediction: activity.result.prediction,
        confidence: activity.result.confidence,
        createdAt: activity.createdAt
      }))
    });

  } catch (error) {
    console.error("❌ Error creating sample activities:", error);
    res.status(500).json({ 
      error: "Failed to create sample activities", 
      details: error.message 
    });
  }
};
