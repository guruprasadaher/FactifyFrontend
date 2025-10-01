import { RequestHandler } from "express";
import { UserModel } from "../models/user";
import { connectToMongo } from "../db";
import { User } from "@shared/api";
import { OTPModel } from "../models/otp";

export const getUsers: RequestHandler = async (req, res) => {
  try {
    console.log("🔍 Getting users from database...");
    await connectToMongo();
    
    const users = await UserModel.find();
    console.log(`📊 Found ${users.length} users in database`);
    
    if (users.length === 0) {
      console.log("⚠️ No users found in database");
      return res.json({ message: "No users found", users: [] });
    }
    
    res.json({ message: `Found ${users.length} users`, users });
  } catch (error) {
    console.error("❌ Error getting users:", error);
    res.status(500).json({ error: "Failed to get users", details: error.message });
  }
};

export const createUser: RequestHandler = async (req, res) => {
  try {
    console.log("👤 Creating new user with OTP verification...");
    await connectToMongo();
    
    const { name, email, password, otpId, otp } = req.body;
    console.log("📝 User data received:", { name, email, password: "***", otpId, otp: otp ? "***" : undefined });
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

  // If OTP verification is required
    if (process.env.REQUIRE_EMAIL_VERIFICATION !== 'false') {
      if (!otp) {
        return res.status(400).json({ 
          error: "Email verification required. Please verify your email with OTP first.",
          requiresOTP: true
        });
      }

      // Verify that OTP was validated
      const otpDoc = await OTPModel.findOne({
        email: email.toLowerCase(),
        otp: otp,
        purpose: 'signup',
        verified: true,
        expiresAt: { $gt: new Date() }
      });

      if (!otpDoc) {
        return res.status(400).json({ 
          error: "Invalid or expired OTP. Please verify your email first.",
          requiresOTP: true
        });
      }

      console.log("✅ OTP verification confirmed for:", email);
    }
    
    // Check if user already exists
    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log("⚠️ User already exists with email:", email);
      return res.status(409).json({ error: "User already exists with this email" });
    }
    
    const user = await UserModel.create({ 
      name, 
      email: email.toLowerCase(), 
      password,
      emailVerified: process.env.REQUIRE_EMAIL_VERIFICATION !== 'false' ? true : true
    });
    console.log("✅ User created successfully:", user._id);

    // Clean up the verified OTP
    if (process.env.REQUIRE_EMAIL_VERIFICATION !== 'false') {
      await OTPModel.deleteMany({
        email: email.toLowerCase(),
        purpose: 'signup'
      });
    }
    
    res.status(201).json({ 
      message: "User created successfully", 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error("❌ Error creating user:", error);
    res.status(500).json({ error: "Failed to create user", details: error.message });
  }
};

export const updateUserProfile: RequestHandler = async (req, res) => {
  try {
    console.log("👤 Updating user profile...");
    await connectToMongo();
    
    const { userId, name, email, avatar } = req.body;
    console.log("📝 Profile update data received:", { userId, name, email, avatar: avatar ? "***" : undefined });
    
    if (!userId || !name || !email) {
      return res.status(400).json({ error: "User ID, name, and email are required" });
    }
    
    // Check if email is already taken by another user
    const existingUser = await UserModel.findOne({ 
      email: email.toLowerCase(), 
      _id: { $ne: userId } 
    });
    
    if (existingUser) {
      console.log("⚠️ Email already taken by another user:", email);
      return res.status(409).json({ error: "Email is already taken by another user" });
    }
    
    // Update user profile
    const updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      { 
        name, 
        email: email.toLowerCase(),
        ...(avatar && { avatar })
      },
      { new: true, runValidators: true }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    console.log("✅ User profile updated successfully:", updatedUser._id);
    
    res.status(200).json({ 
      message: "Profile updated successfully", 
      user: {
        _id: updatedUser._id,
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        role: updatedUser.role || 'user',
        emailVerified: (updatedUser as any).emailVerified ?? false,
        preferences: (updatedUser as any).preferences ?? { emailNotifications: true, marketingEmails: false },
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt
      }
    });
  } catch (error) {
    console.error("❌ Error updating user profile:", error);
    res.status(500).json({ error: "Failed to update profile", details: error.message });
  }
};

// Change password (simple, non-hashed for now; replace with bcrypt in production)
export const changePassword: RequestHandler = async (req, res) => {
  try {
    await connectToMongo();
    const { userId, currentPassword, newPassword } = req.body;

    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({ error: "userId, currentPassword, and newPassword are required" });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.password !== currentPassword) {
      return res.status(400).json({ error: "Current password is incorrect" });
    }

    // Basic validation
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("❌ Error changing password:", error);
    res.status(500).json({ error: "Failed to change password", details: (error as any).message });
  }
};

// Update user preferences
export const updatePreferences: RequestHandler = async (req, res) => {
  try {
    await connectToMongo();
    const { userId, preferences } = req.body as { userId?: string; preferences?: { emailNotifications?: boolean; marketingEmails?: boolean } };

    if (!userId || !preferences) {
      return res.status(400).json({ error: "userId and preferences are required" });
    }

    const updated = await UserModel.findByIdAndUpdate(
      userId,
      { $set: { preferences } },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: "User not found" });

    res.json({ 
      message: "Preferences updated successfully",
      preferences: (updated as any).preferences || { emailNotifications: true, marketingEmails: false }
    });
  } catch (error) {
    console.error("❌ Error updating preferences:", error);
    res.status(500).json({ error: "Failed to update preferences", details: (error as any).message });
  }
};

export const loginUser: RequestHandler = async (req, res) => {
  try {
    console.log("🔐 Login attempt...");
    await connectToMongo();
    
    const { email, password } = req.body;
    console.log("📧 Login request for email:", email);
    
    if (!email || !password) {
      console.log("❌ Missing email or password");
      return res.status(400).json({ error: "Email and password are required" });
    }
    
    // First, check if user exists
    const user = await UserModel.findOne({ email });
    if (!user) {
      console.log("❌ User not found with email:", email);
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    console.log("👤 User found:", user.name);
    
    // Check password (currently plain text - should be hashed in production)
    if (user.password !== password) {
      console.log("❌ Password mismatch for user:", email);
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    console.log("✅ Login successful for user:", user.name);
    
    res.json({ 
      message: "Login successful", 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role || 'user',
        emailVerified: (user as any).emailVerified ?? false,
        preferences: (user as any).preferences ?? { emailNotifications: true, marketingEmails: false },
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error("❌ Login error:", error);
    res.status(500).json({ error: "Login failed", details: error.message });
  }
};