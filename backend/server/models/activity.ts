import mongoose, { Document, Model } from "mongoose";

interface IActivity extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'text_detection' | 'image_detection' | 'video_detection' | 'url_detection';
  content: string; // The original content that was analyzed
  result: {
    prediction: 'real' | 'fake';
    confidence: number;
    analysis?: string;
    sources?: string[];
  };
  metadata?: {
    contentType?: string;
    fileSize?: number;
    fileName?: string;
    url?: string;
    processingTime?: number;
    deepfakeProvider?: string;
    deepfakeDetails?: any;
    sourceUrl?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

const activitySchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  type: { 
    type: String, 
    enum: ['text_detection', 'image_detection', 'video_detection', 'url_detection'], 
    required: true 
  },
  content: { 
    type: String, 
    required: true 
  },
  result: {
    prediction: { 
      type: String, 
      enum: ['real', 'fake'], 
      required: true 
    },
    confidence: { 
      type: Number, 
      required: true, 
      min: 0, 
      max: 100 
    },
    analysis: { 
      type: String, 
      required: false 
    },
    sources: [{ 
      type: String 
    }]
  },
  metadata: {
    contentType: String,
    fileSize: Number,
    fileName: String,
    url: String,
    processingTime: Number,
    deepfakeProvider: String,
    deepfakeDetails: mongoose.Schema.Types.Mixed,
    sourceUrl: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
activitySchema.index({ userId: 1, createdAt: -1 });
activitySchema.index({ userId: 1, type: 1 });

// Check if model already exists to avoid compilation errors
export const ActivityModel: Model<IActivity> = mongoose.models.Activity || mongoose.model<IActivity>("Activity", activitySchema);
