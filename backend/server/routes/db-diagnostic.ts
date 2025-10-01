import { RequestHandler } from "express";
import { UserModel } from "../models/user";
import { connectToMongo } from "../db";
import mongoose from "mongoose";

export const dbDiagnostic: RequestHandler = async (req, res) => {
  try {
    console.log("🔍 Running database diagnostic...");
    
    // Check MongoDB connection
    await connectToMongo();
    
    const connectionState = mongoose.connection.readyState;
    const dbName = mongoose.connection.db?.databaseName;
    
    console.log("📊 Connection state:", connectionState);
    console.log("📊 Database name:", dbName);
    
    // Get collection info
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log("📊 Collections:", collections.map(c => c.name));
    
    // Count users
    const userCount = await UserModel.countDocuments();
    console.log("📊 User count:", userCount);
    
    // Get sample users
    const sampleUsers = await UserModel.find().limit(3);
    console.log("📊 Sample users:", sampleUsers);
    
    // Check if users collection exists
    const userCollectionExists = collections.some(c => c.name === 'users');
    
    const diagnostic = {
      connectionState: {
        code: connectionState,
        status: connectionState === 1 ? 'Connected' : 'Not Connected'
      },
      database: dbName,
      collections: collections.map(c => c.name),
      userCollection: {
        exists: userCollectionExists,
        count: userCount
      },
      sampleUsers: sampleUsers.map(user => ({
        _id: user._id,
        name: user.name,
        email: user.email
      }))
    };
    
    res.json({
      message: "Database diagnostic completed",
      diagnostic
    });
    
  } catch (error) {
    console.error("❌ Database diagnostic error:", error);
    res.status(500).json({ 
      error: "Database diagnostic failed", 
      details: error.message 
    });
  }
};

export const createSampleUsers: RequestHandler = async (req, res) => {
  try {
    console.log("👥 Creating sample users...");
    await connectToMongo();
    
    const sampleUsers = [
      { name: "John Doe", email: "john@example.com", password: "password123" },
      { name: "Jane Smith", email: "jane@example.com", password: "password456" },
      { name: "Bob Johnson", email: "bob@example.com", password: "password789" }
    ];
    
    // Clear existing users first (optional)
    const existingCount = await UserModel.countDocuments();
    console.log(`📊 Existing users: ${existingCount}`);
    
    // Create sample users
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const existingUser = await UserModel.findOne({ email: userData.email });
      if (!existingUser) {
        const user = await UserModel.create(userData);
        createdUsers.push(user);
        console.log(`✅ Created user: ${user.name} (${user.email})`);
      } else {
        console.log(`⚠️ User already exists: ${userData.email}`);
      }
    }
    
    const totalUsers = await UserModel.countDocuments();
    
    res.json({
      message: `Sample users creation completed`,
      created: createdUsers.length,
      totalUsers: totalUsers,
      users: createdUsers.map(user => ({
        _id: user._id,
        name: user.name,
        email: user.email
      }))
    });
    
  } catch (error) {
    console.error("❌ Error creating sample users:", error);
    res.status(500).json({ 
      error: "Failed to create sample users", 
      details: error.message 
    });
  }
};
