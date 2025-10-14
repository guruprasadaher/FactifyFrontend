import { loadEnv } from "./config/loadEnv";
loadEnv();
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { connectToMongo } from "./db";
import { getUsers, createUser, loginUser, updateUserProfile, changePassword, updatePreferences } from "./routes/users"; // Move this import to the top
import { googleAuth } from "./routes/auth";
import { dbDiagnostic, createSampleUsers } from "./routes/db-diagnostic";
import { sendOTP, verifyOTP, resendOTP, getOTPStatus } from "./routes/otp";
import { testOTPFlow, testOTPVerification, testEmailConfig, sendTestEmail } from "./routes/otp-test";
import { getUserActivity, logActivity, getActivityStats, deleteActivity } from "./routes/activity";
import { createSampleActivities } from "./routes/activity-test";
import { uploadImage, uploadVideo, uploadDocument, serveImage, serveVideo, serveDocument, serveHeatmap, getFileInformation, deleteFile, listFiles, getFilesFromDatabase } from "./routes/files";
import { uploadToCloud, deleteFromCloud, getCloudStatus, listCloudFiles } from "./routes/cloudFiles";
import { testCloudinary, testCloudinaryUpload } from "./routes/cloudinary-test";
import { 
  getBlogPosts, 
  getBlogPost, 
  createBlogPost, 
  updateBlogPost, 
  deleteBlogPost, 
  toggleLikeBlogPost, 
  addComment, 
  uploadBlogMedia, 
  serveBlogMedia, 
  getUserBlogPosts, 
  getBlogStats 
} from "./routes/blog";
import { analyzeImageForDeepfake, analyzeVideoForDeepfake, getDeepfakeStatus, analyzeExistingFile, analyzeUrlForDeepfake } from "./routes/deepfakeDetection";

export function createServer() {
  connectToMongo();
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // User API routes
  app.get("/api/users", getUsers);
  app.post("/api/users", createUser);
  app.post("/api/login", loginUser);
  app.put("/api/users/profile", updateUserProfile);
  app.put("/api/users/password", changePassword);
  app.put("/api/users/preferences", updatePreferences);
  app.post("/api/auth/google", googleAuth);
  
  // OTP routes
  app.post("/api/otp/send", sendOTP);
  app.post("/api/otp/verify", verifyOTP);
  app.post("/api/otp/resend", resendOTP);
  app.get("/api/otp/status", getOTPStatus);
  
  // Activity routes
  app.get("/api/activity", getUserActivity);
  app.post("/api/activity", logActivity);
  app.get("/api/activity/stats", getActivityStats);
  app.delete("/api/activity/:activityId", deleteActivity);
  
  // File upload routes
  app.post("/api/files/upload/image", uploadImage);
  app.post("/api/files/upload/video", uploadVideo);
  app.post("/api/files/upload/document", uploadDocument);
  
  // File serving routes
  app.get("/api/files/image/:filename", serveImage);
  app.get("/api/files/video/:filename", serveVideo);
  app.get("/api/files/document/:filename", serveDocument);
  app.get("/api/files/heatmap/:filename", serveHeatmap);
  
  // File management routes
  app.get("/api/files/info/:type/:filename", getFileInformation);
  app.delete("/api/files/:type/:filename", deleteFile);
  app.get("/api/files/list/:type", listFiles);
  app.get("/api/files/database/:type", getFilesFromDatabase);
  app.get("/api/files/database", getFilesFromDatabase);
  
  // Cloud storage routes
  app.post("/api/cloud/upload/:type", uploadToCloud);
  app.delete("/api/cloud/files/:fileKey", deleteFromCloud);
  app.get("/api/cloud/status", getCloudStatus);
  app.get("/api/cloud/files", listCloudFiles);
  
  // OTP Test routes (development only)
  app.get("/api/test/otp", testOTPFlow);
  app.post("/api/test/verify-otp", testOTPVerification);
  app.get("/api/test/email-config", testEmailConfig);
  app.post("/api/test/send-real-email", sendTestEmail);
  
  // Cloudinary Test routes (development only)
  app.get("/api/test/cloudinary", testCloudinary);
  app.post("/api/test/cloudinary-upload", testCloudinaryUpload);
  
  // Deepfake Detection routes (temporarily disabled)
  app.post("/api/deepfake/analyze/image", analyzeImageForDeepfake);
  app.post("/api/deepfake/analyze/video", analyzeVideoForDeepfake);
  app.post("/api/deepfake/analyze/url", analyzeUrlForDeepfake);
  app.post("/api/deepfake/analyze/file/:fileId", analyzeExistingFile);
  app.get("/api/deepfake/status", getDeepfakeStatus);
  
  // Blog routes
  app.get("/api/blog", getBlogPosts);
  app.get("/api/blog/stats", getBlogStats);
  app.get("/api/blog/:slug", getBlogPost);
  app.post("/api/blog", createBlogPost);
  app.put("/api/blog/:id", updateBlogPost);
  app.delete("/api/blog/:id", deleteBlogPost);
  app.post("/api/blog/:id/like", toggleLikeBlogPost);
  app.post("/api/blog/:id/comment", addComment);
  app.post("/api/blog/upload", uploadBlogMedia);
  app.get("/api/files/blog/:filename", serveBlogMedia);
  app.get("/api/users/:userId/blog", getUserBlogPosts);

  // Database diagnostic routes
  app.get("/api/db-diagnostic", dbDiagnostic);
  app.post("/api/create-sample-users", createSampleUsers);
  app.post("/api/test/create-sample-activities", createSampleActivities);

  return app;
}