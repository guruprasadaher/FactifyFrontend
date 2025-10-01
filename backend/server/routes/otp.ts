import { RequestHandler } from "express";
import { connectToMongo } from "../db";
import { OTPUtils } from "../utils/otpUtils";
import { UserModel } from "../models/user";

/**
 * Send OTP for email verification
 * POST /api/otp/send
 */
export const sendOTP: RequestHandler = async (req, res) => {
  try {
    console.log("📧 Sending OTP...");
    await connectToMongo();

    const { email, purpose = 'signup' } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false, 
        error: "Email is required" 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid email format" 
      });
    }

    // For signup, check if user already exists
    if (purpose === 'signup') {
      const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return res.status(409).json({ 
          success: false, 
          error: "User already exists with this email" 
        });
      }
    }

    // For password reset, check if user exists
    if (purpose === 'password-reset') {
      const user = await UserModel.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          error: "No user found with this email" 
        });
      }
    }

    const result = await OTPUtils.createAndSendOTP(email, purpose);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.message,
        otpId: result.otpId
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error("❌ Error sending OTP:", error);
    res.status(500).json({ 
      success: false, 
      error: "Failed to send OTP", 
      details: error.message 
    });
  }
};

/**
 * Verify OTP code
 * POST /api/otp/verify
 */
export const verifyOTP: RequestHandler = async (req, res) => {
  try {
    console.log("🔍 Verifying OTP...");
    await connectToMongo();

    const { email, otp, purpose = 'signup' } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ 
        success: false, 
        error: "Email and OTP are required" 
      });
    }

    // Validate OTP format (6 digits)
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ 
        success: false, 
        error: "OTP must be 6 digits" 
      });
    }

    const result = await OTPUtils.verifyOTP(email, otp, purpose);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.message,
        otpId: result.otpId
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error("❌ Error verifying OTP:", error);
    res.status(500).json({ 
      success: false, 
      error: "Failed to verify OTP", 
      details: error.message 
    });
  }
};

/**
 * Resend OTP
 * POST /api/otp/resend
 */
export const resendOTP: RequestHandler = async (req, res) => {
  try {
    console.log("🔄 Resending OTP...");
    await connectToMongo();

    const { email, purpose = 'signup' } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false, 
        error: "Email is required" 
      });
    }

    const result = await OTPUtils.createAndSendOTP(email, purpose);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: "OTP resent successfully",
        otpId: result.otpId
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      });
    }
  } catch (error) {
    console.error("❌ Error resending OTP:", error);
    res.status(500).json({ 
      success: false, 
      error: "Failed to resend OTP", 
      details: error.message 
    });
  }
};

/**
 * Get OTP status (for debugging - remove in production)
 * GET /api/otp/status?email=xxx&purpose=signup
 */
export const getOTPStatus: RequestHandler = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(404).json({ error: 'Not found' });
    }

    await connectToMongo();

    const { email, purpose = 'signup' } = req.query;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const status = await OTPUtils.getOTPStatus(email as string, purpose as string);

    res.json({
      email,
      purpose,
      otps: status
    });
  } catch (error) {
    console.error("❌ Error getting OTP status:", error);
    res.status(500).json({ 
      error: "Failed to get OTP status", 
      details: error.message 
    });
  }
};
