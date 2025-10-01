import mongoose, { Schema, Document } from 'mongoose';

export interface IBlogPost extends Document {
  title: string;
  excerpt: string;
  content: string;
  author: {
    userId: string;
    name: string;
    avatar: string;
    role?: string;
  };
  publishedAt: Date;
  updatedAt: Date;
  readTime: number;
  tags: string[];
  category: 'detection' | 'news' | 'research' | 'tutorial' | 'community';
  featured: boolean;
  published: boolean;
  likes: number;
  likedBy: string[]; // Array of user IDs who liked the post
  comments: IComment[];
  coverImage?: string;
  mediaFiles: IMediaFile[];
  slug: string;
  views: number;
  seoTitle?: string;
  seoDescription?: string;
}

export interface IComment extends Document {
  id: string;
  author: {
    userId: string;
    name: string;
    avatar: string;
  };
  content: string;
  publishedAt: Date;
  likes: number;
  likedBy: string[];
  replies?: IComment[];
  parentId?: string;
}

export interface IMediaFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  cloudUrl?: string;
  type: 'image' | 'video' | 'document';
  uploadedAt: Date;
  alt?: string;
  caption?: string;
}

const MediaFileSchema = new Schema<IMediaFile>({
  id: { type: String, required: true },
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  url: { type: String, required: true },
  cloudUrl: { type: String },
  type: { type: String, enum: ['image', 'video', 'document'], required: true },
  uploadedAt: { type: Date, default: Date.now },
  alt: { type: String },
  caption: { type: String }
});

const CommentSchema = new Schema<IComment>({
  id: { type: String, required: true },
  author: {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    avatar: { type: String, required: true }
  },
  content: { type: String, required: true },
  publishedAt: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 },
  likedBy: [{ type: String }],
  replies: [{ type: Schema.Types.Mixed }], // Self-referencing for nested comments
  parentId: { type: String }
});

const BlogPostSchema = new Schema<IBlogPost>({
  title: { type: String, required: true, maxlength: 200 },
  excerpt: { type: String, required: true, maxlength: 500 },
  content: { type: String, required: true },
  author: {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    avatar: { type: String, required: true },
    role: { type: String }
  },
  publishedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  readTime: { type: Number, required: true },
  tags: [{ type: String, required: true }],
  category: { 
    type: String, 
    enum: ['detection', 'news', 'research', 'tutorial', 'community'], 
    required: true 
  },
  featured: { type: Boolean, default: false },
  published: { type: Boolean, default: true },
  likes: { type: Number, default: 0 },
  likedBy: [{ type: String }],
  comments: [CommentSchema],
  coverImage: { type: String },
  mediaFiles: [MediaFileSchema],
  slug: { type: String, required: true, unique: true },
  views: { type: Number, default: 0 },
  seoTitle: { type: String },
  seoDescription: { type: String }
});

// Create slug from title
BlogPostSchema.pre('save', function(next) {
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  this.updatedAt = new Date();
  next();
});

// Calculate read time based on content length
BlogPostSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    const wordsPerMinute = 200;
    const wordCount = this.content.split(/\s+/).length;
    this.readTime = Math.ceil(wordCount / wordsPerMinute);
  }
  next();
});

// Indexes for better query performance
// BlogPostSchema.index({ slug: 1 }); // Removed duplicate index definition for 'slug' (already unique in schema)
BlogPostSchema.index({ 'author.userId': 1 });
BlogPostSchema.index({ category: 1 });
BlogPostSchema.index({ tags: 1 });
BlogPostSchema.index({ publishedAt: -1 });
BlogPostSchema.index({ featured: 1, publishedAt: -1 });

export const BlogPost = mongoose.models.BlogPost || mongoose.model<IBlogPost>('BlogPost', BlogPostSchema);
