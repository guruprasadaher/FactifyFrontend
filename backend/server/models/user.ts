import mongoose, { Document, Model } from "mongoose";

interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar?: string;
  role?: 'user' | 'admin';
  googleId?: string;
  emailVerified?: boolean;
  preferences?: {
    emailNotifications?: boolean;
    marketingEmails?: boolean;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  password: { type: String, required: true },
  avatar: { type: String, required: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  googleId: { type: String, required: false },
  emailVerified: { type: Boolean, default: false },
  preferences: {
    emailNotifications: { type: Boolean, default: true },
    marketingEmails: { type: Boolean, default: false },
  },
}, {
  timestamps: true // This automatically adds createdAt and updatedAt
});

// Check if model already exists to avoid compilation errors
export const UserModel: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", userSchema);