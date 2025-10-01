import { RequestHandler } from "express";
import mongoose from "mongoose";
import { connectToMongo } from "../db";
import { ActivityModel } from "../models/activity";
import { UserModel } from "../models/user";

/**
 * Get user's activity log
 * GET /api/activity?userId=xxx&page=1&limit=10&type=text_detection
 */
export const getUserActivity: RequestHandler = async (req, res) => {
  try {
    console.log("📊 Getting user activity log...");
    await connectToMongo();

    const { userId, page = 1, limit = 10, type } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Verify user exists
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Build query
    const query: any = { userId };
    if (type && ['text_detection', 'image_detection', 'url_detection'].includes(type as string)) {
      query.type = type;
    }

    // Calculate pagination
    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string))); // Max 50 items per page
    const skip = (pageNum - 1) * limitNum;

    // Get activities with pagination
    const [activities, totalCount] = await Promise.all([
      ActivityModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ActivityModel.countDocuments(query)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    console.log(`📊 Found ${activities.length} activities for user ${userId} (page ${pageNum}/${totalPages})`);

    res.json({
      activities,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        hasNextPage,
        hasPrevPage,
        limit: limitNum
      },
      summary: {
        totalActivities: totalCount,
        currentPageCount: activities.length
      }
    });

  } catch (error) {
    console.error("❌ Error getting user activity:", error);
    res.status(500).json({ 
      error: "Failed to get activity log", 
      details: error.message 
    });
  }
};

/**
 * Log a new activity
 * POST /api/activity
 */
export const logActivity: RequestHandler = async (req, res) => {
  try {
    console.log("📝 Logging new activity...");
    await connectToMongo();

    const { userId, type, content, result, metadata } = req.body;

    // Validate required fields
    if (!userId || !type || !content || !result) {
      return res.status(400).json({ 
        error: "userId, type, content, and result are required" 
      });
    }

    // Validate type
    if (!['text_detection', 'image_detection', 'url_detection'].includes(type)) {
      return res.status(400).json({ 
        error: "Invalid activity type" 
      });
    }

    // Validate result structure
    if (!result.prediction || !['real', 'fake'].includes(result.prediction)) {
      return res.status(400).json({ 
        error: "Invalid result prediction" 
      });
    }

    if (typeof result.confidence !== 'number' || result.confidence < 0 || result.confidence > 100) {
      return res.status(400).json({ 
        error: "Invalid confidence value (must be 0-100)" 
      });
    }

    // Verify user exists
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Create activity
    const activity = new ActivityModel({
      userId,
      type,
      content: content.substring(0, 5000), // Limit content length
      result: {
        prediction: result.prediction,
        confidence: result.confidence,
        analysis: result.analysis?.substring(0, 2000), // Limit analysis length
        sources: result.sources?.slice(0, 10) // Limit sources array
      },
      metadata: metadata || {}
    });

    await activity.save();

    console.log(`✅ Activity logged for user ${userId}: ${type} - ${result.prediction} (${result.confidence}%)`);

    res.status(201).json({
      message: "Activity logged successfully",
      activityId: activity._id,
      activity: {
        id: activity._id,
        type: activity.type,
        result: activity.result,
        createdAt: activity.createdAt
      }
    });

  } catch (error) {
    console.error("❌ Error logging activity:", error);
    res.status(500).json({ 
      error: "Failed to log activity", 
      details: error.message 
    });
  }
};

/**
 * Get activity statistics for user
 * GET /api/activity/stats?userId=xxx
 */
export const getActivityStats: RequestHandler = async (req, res) => {
  try {
    console.log("📈 Getting activity statistics...");
    await connectToMongo();

    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    // Verify user exists
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get statistics using aggregation
    const stats = await ActivityModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId as string) } },
      {
        $group: {
          _id: null,
          totalActivities: { $sum: 1 },
          realCount: {
            $sum: { $cond: [{ $eq: ["$result.prediction", "real"] }, 1, 0] }
          },
          fakeCount: {
            $sum: { $cond: [{ $eq: ["$result.prediction", "fake"] }, 1, 0] }
          },
          avgConfidence: { $avg: "$result.confidence" },
          typeBreakdown: {
            $push: "$type"
          }
        }
      }
    ]);

    // Get type breakdown
    const typeStats = await ActivityModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId as string) } },
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
          avgConfidence: { $avg: "$result.confidence" }
        }
      }
    ]);

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentCount = await ActivityModel.countDocuments({
      userId,
      createdAt: { $gte: sevenDaysAgo }
    });

    const result = {
      total: stats[0]?.totalActivities || 0,
      realCount: stats[0]?.realCount || 0,
      fakeCount: stats[0]?.fakeCount || 0,
      avgConfidence: Math.round(stats[0]?.avgConfidence || 0),
      recentActivities: recentCount,
      typeBreakdown: typeStats.reduce((acc, item) => {
        acc[item._id] = {
          count: item.count,
          avgConfidence: Math.round(item.avgConfidence)
        };
        return acc;
      }, {} as Record<string, any>)
    };

    console.log(`📈 Activity stats for user ${userId}:`, result);

    res.json(result);

  } catch (error) {
    console.error("❌ Error getting activity statistics:", error);
    res.status(500).json({ 
      error: "Failed to get activity statistics", 
      details: error.message 
    });
  }
};

/**
 * Delete an activity
 * DELETE /api/activity/:activityId
 */
export const deleteActivity: RequestHandler = async (req, res) => {
  try {
    console.log("🗑️ Deleting activity...");
    await connectToMongo();

    const { activityId } = req.params;
    const { userId } = req.body;

    if (!activityId || !userId) {
      return res.status(400).json({ error: "Activity ID and User ID are required" });
    }

    // Find and delete activity (only if it belongs to the user)
    const activity = await ActivityModel.findOneAndDelete({
      _id: activityId,
      userId: userId
    });

    if (!activity) {
      return res.status(404).json({ error: "Activity not found or access denied" });
    }

    console.log(`✅ Activity deleted: ${activityId}`);

    res.json({
      message: "Activity deleted successfully",
      deletedActivityId: activityId
    });

  } catch (error) {
    console.error("❌ Error deleting activity:", error);
    res.status(500).json({ 
      error: "Failed to delete activity", 
      details: error.message 
    });
  }
};
