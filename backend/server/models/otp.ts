import mongoose, { Document, Model } from "mongoose";

interface IOTP extends Document {
  email: string;
  otp: string;
  purpose: 'signup' | 'password-reset' | 'login';
  expiresAt: Date;
  verified: boolean;
  attempts: number;
  createdAt: Date;
}

const otpSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true,
    lowercase: true,
    trim: true
  },
  otp: { 
    type: String, 
    required: true 
  },
  purpose: { 
    type: String, 
    required: true,
    enum: ['signup', 'password-reset', 'login']
  },
  expiresAt: { 
    type: Date, 
    required: true,
    default: () => new Date(Date.now() + 10 * 60 * 1000) // 10 minutes from now
  },
  verified: { 
    type: Boolean, 
    default: false 
  },
  attempts: { 
    type: Number, 
    default: 0,
    max: 5 // Maximum 5 attempts
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Create index for automatic deletion of expired OTPs
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Create compound index for efficient queries
otpSchema.index({ email: 1, purpose: 1 });

export const OTPModel: Model<IOTP> = mongoose.models.OTP || mongoose.model<IOTP>("OTP", otpSchema);
export type { IOTP };
