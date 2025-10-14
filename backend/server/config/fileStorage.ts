import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Ensure upload directories exist
const uploadDirs = [
  'server/uploads',
  'server/uploads/images',
  'server/uploads/videos', 
  'server/uploads/documents',
  'server/uploads/temp',
  'server/uploads/heatmaps' // Add heatmaps directory
];

uploadDirs.forEach(dir => {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Created directory: ${dir}`);
    }
  } catch (error) {
    console.error(`❌ Failed to create directory ${dir}:`, error);
  }
});

// File type configurations
export const fileTypes = {
  images: {
    mimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'],
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'],
    maxSize: 10 * 1024 * 1024, // 10MB
    destination: 'server/uploads/images'
  },
  videos: {
    mimeTypes: ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm'],
    extensions: ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm'],
    maxSize: 100 * 1024 * 1024, // 100MB
    destination: 'server/uploads/videos'
  },
  documents: {
    mimeTypes: ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    extensions: ['.pdf', '.txt', '.doc', '.docx'],
    maxSize: 25 * 1024 * 1024, // 25MB
    destination: 'server/uploads/documents'
  }
};

// Generate unique filename
const generateFileName = (originalName: string): string => {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString('hex');
  const extension = path.extname(originalName).toLowerCase();
  return `${timestamp}_${randomString}${extension}`;
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'server/uploads/temp'; // Default
    
    // Determine destination based on file type
    if (fileTypes.images.mimeTypes.includes(file.mimetype)) {
      uploadPath = fileTypes.images.destination;
    } else if (fileTypes.videos.mimeTypes.includes(file.mimetype)) {
      uploadPath = fileTypes.videos.destination;
    } else if (fileTypes.documents.mimeTypes.includes(file.mimetype)) {
      uploadPath = fileTypes.documents.destination;
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const fileName = generateFileName(file.originalname);
    cb(null, fileName);
  }
});

// File filter function
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allAllowedTypes = [
    ...fileTypes.images.mimeTypes,
    ...fileTypes.videos.mimeTypes,
    ...fileTypes.documents.mimeTypes
  ];
  
  if (allAllowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`));
  }
};

// Multer configuration for different upload types
export const uploadConfigs = {
  // Single image upload
  singleImage: multer({
    storage,
    fileFilter,
    limits: {
      fileSize: fileTypes.images.maxSize,
      files: 1
    }
  }).single('file'), // Changed from 'image' to 'file'

  // Single video upload
  singleVideo: multer({
    storage,
    fileFilter,
    limits: {
      fileSize: fileTypes.videos.maxSize,
      files: 1
    }
  }).single('file'), // Changed from 'video' to 'file'

  // Single document upload
  singleDocument: multer({
    storage,
    fileFilter,
    limits: {
      fileSize: fileTypes.documents.maxSize,
      files: 1
    }
  }).single('document'),

  // Multiple files upload (mixed types)
  multipleFiles: multer({
    storage,
    fileFilter,
    limits: {
      fileSize: fileTypes.videos.maxSize, // Use largest limit
      files: 5 // Max 5 files at once
    }
  }).array('files', 5),

  // Any single file
  singleFile: multer({
    storage,
    fileFilter,
    limits: {
      fileSize: fileTypes.videos.maxSize, // Use largest limit
      files: 1
    }
  }).single('file')
};

// File validation helper
export const validateFile = (file: Express.Multer.File): { valid: boolean; error?: string } => {
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }

  // Check file size based on type
  let maxSize = fileTypes.documents.maxSize; // Default
  if (fileTypes.images.mimeTypes.includes(file.mimetype)) {
    maxSize = fileTypes.images.maxSize;
  } else if (fileTypes.videos.mimeTypes.includes(file.mimetype)) {
    maxSize = fileTypes.videos.maxSize;
  }

  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size: ${Math.round(maxSize / 1024 / 1024)}MB` };
  }

  return { valid: true };
};

// File cleanup helper
export const cleanupFile = (filePath: string): void => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`🗑️ Cleaned up file: ${filePath}`);
    }
  } catch (error) {
    console.error(`❌ Error cleaning up file ${filePath}:`, error);
  }
};

// Get file info helper
export const getFileInfo = (filePath: string) => {
  try {
    const stats = fs.statSync(filePath);
    const extension = path.extname(filePath).toLowerCase();
    
    let type = 'unknown';
    if (fileTypes.images.extensions.includes(extension)) {
      type = 'image';
    } else if (fileTypes.videos.extensions.includes(extension)) {
      type = 'video';
    } else if (fileTypes.documents.extensions.includes(extension)) {
      type = 'document';
    }

    return {
      exists: true,
      size: stats.size,
      type,
      extension,
      created: stats.birthtime,
      modified: stats.mtime,
      path: filePath
    };
  } catch (error) {
    return {
      exists: false,
      error: error.message
    };
  }
};

// File URL generator
export const getFileUrl = (filename: string, type: 'image' | 'video' | 'document' = 'image'): string => {
  return `/api/files/${type}/${filename}`;
};

console.log('📁 File storage system initialized');
console.log('📊 Upload limits:');
console.log(`   Images: ${Math.round(fileTypes.images.maxSize / 1024 / 1024)}MB`);
console.log(`   Videos: ${Math.round(fileTypes.videos.maxSize / 1024 / 1024)}MB`);
console.log(`   Documents: ${Math.round(fileTypes.documents.maxSize / 1024 / 1024)}MB`);
