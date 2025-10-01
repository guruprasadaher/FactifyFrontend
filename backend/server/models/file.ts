import mongoose, { Document, Model } from "mongoose";

interface IFile extends Document {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  type: 'image' | 'video' | 'document';
  path: string;
  url: string;
  uploadedBy: mongoose.Types.ObjectId;
  uploadedAt: Date;
  lastAccessed?: Date;
  metadata?: {
    width?: number;
    height?: number;
    duration?: number; // for videos
    pages?: number; // for documents
    encoding?: string;
    bitrate?: number;
  };
  tags?: string[];
  isProcessed: boolean;
  processingResults?: {
    activityId?: mongoose.Types.ObjectId;
    prediction?: 'real' | 'fake';
    confidence?: number;
    analysis?: string;
  };
}

const fileSchema = new mongoose.Schema({
  filename: { 
    type: String, 
    required: true, 
    unique: true 
  },
  originalName: { 
    type: String, 
    required: true 
  },
  mimetype: { 
    type: String, 
    required: true 
  },
  size: { 
    type: Number, 
    required: true 
  },
  type: { 
    type: String, 
    enum: ['image', 'video', 'document'], 
    required: true 
  },
  path: { 
    type: String, 
    required: true 
  },
  url: { 
    type: String, 
    required: true 
  },
  uploadedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  uploadedAt: { 
    type: Date, 
    default: Date.now 
  },
  lastAccessed: { 
    type: Date 
  },
  metadata: {
    width: Number,
    height: Number,
    duration: Number,
    pages: Number,
    encoding: String,
    bitrate: Number
  },
  tags: [{ 
    type: String 
  }],
  isProcessed: { 
    type: Boolean, 
    default: false 
  },
  processingResults: {
    activityId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Activity' 
    },
    prediction: { 
      type: String, 
      enum: ['real', 'fake'] 
    },
    confidence: { 
      type: Number, 
      min: 0, 
      max: 100 
    },
    analysis: String
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
fileSchema.index({ uploadedBy: 1, uploadedAt: -1 });
fileSchema.index({ type: 1 });
// fileSchema.index({ filename: 1 }); // Removed duplicate index definition for 'filename' (already unique in schema)
fileSchema.index({ isProcessed: 1 });

// Check if model already exists to avoid compilation errors
export const FileModel: Model<IFile> = mongoose.models.File || mongoose.model<IFile>("File", fileSchema);
