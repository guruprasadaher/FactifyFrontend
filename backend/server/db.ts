import mongoose from "mongoose";

export async function connectToMongo() {
  try {
    if (mongoose.connection.readyState === 0) {
      // Use environment variable or default to local MongoDB
      const mongoUrl = process.env.MONGO_URL || "mongodb://localhost:27017/factify";
      console.log("Attempting to connect to MongoDB at:", mongoUrl);
      
      await mongoose.connect(mongoUrl);
      console.log("✅ Successfully connected to MongoDB at:", mongoUrl);
      
      // Log database name
      console.log("📊 Connected to database:", mongoose.connection.db.databaseName);
    } else {
      console.log("🔄 MongoDB already connected, state:", mongoose.connection.readyState);
    }
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    throw error;
  }
}

// Add connection event listeners
mongoose.connection.on('connected', () => {
  console.log('🟢 Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('🔴 Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('🟡 Mongoose disconnected from MongoDB');
});