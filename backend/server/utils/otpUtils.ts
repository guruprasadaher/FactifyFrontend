import crypto from 'crypto';
import { OTPModel } from '../models/otp';
import { getEmailService } from '../services/emailService';

export class OTPUtils {
  /**
   * Generate a 6-digit OTP
   */
  static generateOTP(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Create and send OTP for email verification
   */
  static async createAndSendOTP(
    email: string, 
    purpose: 'signup' | 'password-reset' | 'login' = 'signup'
  ): Promise<{ success: boolean; message: string; otpId?: string }> {
    try {
      // Check if there's a recent OTP for this email and purpose
      const recentOTP = await OTPModel.findOne({
        email: email.toLowerCase(),
        purpose,
        createdAt: { $gt: new Date(Date.now() - 2 * 60 * 1000) }, // Within last 2 minutes
        verified: false
      });

      if (recentOTP) {
        return {
          success: false,
          message: 'Please wait 2 minutes before requesting a new OTP'
        };
      }

      // Delete any existing unverified OTPs for this email and purpose
      await OTPModel.deleteMany({
        email: email.toLowerCase(),
        purpose,
        verified: false
      });

      // Generate new OTP
      const otpCode = this.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Save OTP to database
      const otpDoc = new OTPModel({
        email: email.toLowerCase(),
        otp: otpCode,
        purpose,
        expiresAt
      });

      await otpDoc.save();

      // Send OTP via email
  const emailSent = await getEmailService().sendOTP(email, otpCode, purpose);

      if (!emailSent) {
        // If email sending fails, delete the OTP
        await OTPModel.findByIdAndDelete(otpDoc._id);
        return {
          success: false,
          message: 'Failed to send OTP email. Please try again.'
        };
      }

      console.log(`📧 OTP sent to ${email} for ${purpose}: ${otpCode}`);

      return {
        success: true,
        message: 'OTP sent successfully to your email',
        otpId: otpDoc._id.toString()
      };
    } catch (error) {
      console.error('❌ Error creating and sending OTP:', error);
      return {
        success: false,
        message: 'Failed to send OTP. Please try again.'
      };
    }
  }

  /**
   * Verify OTP code
   */
  static async verifyOTP(
    email: string,
    otpCode: string,
    purpose: 'signup' | 'password-reset' | 'login' = 'signup'
  ): Promise<{ success: boolean; message: string; otpId?: string }> {
    try {
      // Find the OTP
      const otpDoc = await OTPModel.findOne({
        email: email.toLowerCase(),
        purpose,
        verified: false
      });

      if (!otpDoc) {
        return {
          success: false,
          message: 'No valid OTP found. Please request a new one.'
        };
      }

      // Check if OTP has expired
      if (otpDoc.expiresAt < new Date()) {
        await OTPModel.findByIdAndDelete(otpDoc._id);
        return {
          success: false,
          message: 'OTP has expired. Please request a new one.'
        };
      }

      // Check if maximum attempts exceeded
      if (otpDoc.attempts >= 5) {
        await OTPModel.findByIdAndDelete(otpDoc._id);
        return {
          success: false,
          message: 'Maximum verification attempts exceeded. Please request a new OTP.'
        };
      }

      // Increment attempts
      otpDoc.attempts += 1;
      await otpDoc.save();

      // Verify OTP code
      if (otpDoc.otp !== otpCode) {
        const remainingAttempts = 5 - otpDoc.attempts;
        return {
          success: false,
          message: `Invalid OTP. ${remainingAttempts} attempts remaining.`
        };
      }

      // Mark as verified
      otpDoc.verified = true;
      await otpDoc.save();

      console.log(`✅ OTP verified successfully for ${email} (${purpose})`);

      return {
        success: true,
        message: 'OTP verified successfully',
        otpId: otpDoc._id.toString()
      };
    } catch (error) {
      console.error('❌ Error verifying OTP:', error);
      return {
        success: false,
        message: 'Failed to verify OTP. Please try again.'
      };
    }
  }

  /**
   * Clean up expired OTPs (optional - MongoDB TTL index handles this automatically)
   */
  static async cleanupExpiredOTPs(): Promise<void> {
    try {
      const result = await OTPModel.deleteMany({
        expiresAt: { $lt: new Date() }
      });
      console.log(`🧹 Cleaned up ${result.deletedCount} expired OTPs`);
    } catch (error) {
      console.error('❌ Error cleaning up expired OTPs:', error);
    }
  }

  /**
   * Get OTP status for debugging
   */
  static async getOTPStatus(email: string, purpose: string) {
    try {
      const otps = await OTPModel.find({
        email: email.toLowerCase(),
        purpose
      }).sort({ createdAt: -1 }).limit(5);

      return otps.map(otp => ({
        id: otp._id,
        otp: otp.otp,
        verified: otp.verified,
        attempts: otp.attempts,
        expiresAt: otp.expiresAt,
        createdAt: otp.createdAt,
        isExpired: otp.expiresAt < new Date()
      }));
    } catch (error) {
      console.error('❌ Error getting OTP status:', error);
      return [];
    }
  }
}
