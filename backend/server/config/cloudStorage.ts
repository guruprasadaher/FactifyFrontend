import path from 'path';
import fs from 'fs';
// import { CloudinaryProvider } from './providers/cloudinaryProvider';

// Cloud storage provider types
export type CloudProvider = 'aws-s3' | 'cloudinary' | 'google-cloud' | 'azure' | 'local';

// Cloud storage configuration interface
export interface CloudStorageConfig {
  provider: CloudProvider;
  enabled: boolean;
  fallbackToLocal: boolean;
  aws?: {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
    bucketName: string;
    endpoint?: string; // For custom S3-compatible services
  };
  cloudinary?: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    folder?: string;
  };
  googleCloud?: {
    projectId: string;
    keyFilename: string;
    bucketName: string;
  };
  azure?: {
    accountName: string;
    accountKey: string;
    containerName: string;
  };
}

// Get cloud storage configuration from environment
export const getCloudStorageConfig = (): CloudStorageConfig => {
  const provider = (process.env.CLOUD_STORAGE_PROVIDER as CloudProvider) || 'local';
  
  return {
    provider,
    enabled: process.env.CLOUD_STORAGE_ENABLED === 'true',
    fallbackToLocal: process.env.CLOUD_STORAGE_FALLBACK === 'true',
    
    aws: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      region: process.env.AWS_REGION || 'us-east-1',
      bucketName: process.env.AWS_S3_BUCKET || 'factify-uploads',
      endpoint: process.env.AWS_S3_ENDPOINT
    },
    
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
      folder: process.env.CLOUDINARY_FOLDER || 'factify'
    },
    
    googleCloud: {
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE || '',
      bucketName: process.env.GOOGLE_CLOUD_BUCKET || 'factify-uploads'
    },
    
    azure: {
      accountName: process.env.AZURE_STORAGE_ACCOUNT || '',
      accountKey: process.env.AZURE_STORAGE_KEY || '',
      containerName: process.env.AZURE_CONTAINER || 'factify-uploads'
    }
  };
};

// Abstract cloud storage interface
export interface CloudStorageProvider {
  upload(file: Express.Multer.File, options?: any): Promise<CloudUploadResult>;
  delete(fileKey: string): Promise<boolean>;
  getUrl(fileKey: string): string;
  getSignedUrl?(fileKey: string, expiresIn?: number): Promise<string>;
}

// Upload result interface
export interface CloudUploadResult {
  success: boolean;
  fileKey: string;
  url: string;
  publicUrl: string;
  size: number;
  contentType: string;
  provider: CloudProvider;
  metadata?: any;
  error?: string;
}

// Generate unique file key for cloud storage
export const generateCloudFileKey = (originalName: string, type: 'image' | 'video' | 'document'): string => {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 8);
  const extension = path.extname(originalName).toLowerCase();
  const sanitizedName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9]/g, '_');
  
  return `${type}s/${timestamp}_${randomString}_${sanitizedName}${extension}`;
};

// Validate cloud storage configuration
export const validateCloudConfig = (config: CloudStorageConfig): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!config.enabled) {
    return { valid: true, errors: [] }; // Local storage is always valid
  }
  
  switch (config.provider) {
    case 'aws-s3':
      if (!config.aws?.accessKeyId) errors.push('AWS_ACCESS_KEY_ID is required');
      if (!config.aws?.secretAccessKey) errors.push('AWS_SECRET_ACCESS_KEY is required');
      if (!config.aws?.bucketName) errors.push('AWS_S3_BUCKET is required');
      break;
      
    case 'cloudinary':
      if (!config.cloudinary?.cloudName) errors.push('CLOUDINARY_CLOUD_NAME is required');
      if (!config.cloudinary?.apiKey) errors.push('CLOUDINARY_API_KEY is required');
      if (!config.cloudinary?.apiSecret) errors.push('CLOUDINARY_API_SECRET is required');
      break;
      
    case 'google-cloud':
      if (!config.googleCloud?.projectId) errors.push('GOOGLE_CLOUD_PROJECT_ID is required');
      if (!config.googleCloud?.keyFilename) errors.push('GOOGLE_CLOUD_KEY_FILE is required');
      if (!config.googleCloud?.bucketName) errors.push('GOOGLE_CLOUD_BUCKET is required');
      break;
      
    case 'azure':
      if (!config.azure?.accountName) errors.push('AZURE_STORAGE_ACCOUNT is required');
      if (!config.azure?.accountKey) errors.push('AZURE_STORAGE_KEY is required');
      if (!config.azure?.containerName) errors.push('AZURE_CONTAINER is required');
      break;
  }
  
  return { valid: errors.length === 0, errors };
};

// Local storage fallback implementation
export class LocalStorageProvider implements CloudStorageProvider {
  private uploadDir: string;
  
  constructor(uploadDir: string = 'server/uploads') {
    this.uploadDir = uploadDir;
  }
  
  async upload(file: Express.Multer.File): Promise<CloudUploadResult> {
    try {
      // File is already saved locally by multer
      const relativePath = path.relative(process.cwd(), file.path);
      
      return {
        success: true,
        fileKey: file.filename,
        url: `/api/files/${this.getFileType(file.mimetype)}/${file.filename}`,
        publicUrl: `/api/files/${this.getFileType(file.mimetype)}/${file.filename}`,
        size: file.size,
        contentType: file.mimetype,
        provider: 'local',
        metadata: {
          path: file.path,
          originalName: file.originalname
        }
      };
    } catch (error) {
      return {
        success: false,
        fileKey: '',
        url: '',
        publicUrl: '',
        size: 0,
        contentType: '',
        provider: 'local',
        error: error.message
      };
    }
  }
  
  async delete(fileKey: string): Promise<boolean> {
    try {
      // Determine file type and path
      const fileType = this.getFileTypeFromKey(fileKey);
      const filePath = path.join(process.cwd(), this.uploadDir, `${fileType}s`, fileKey);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting local file:', error);
      return false;
    }
  }
  
  getUrl(fileKey: string): string {
    const fileType = this.getFileTypeFromKey(fileKey);
    return `/api/files/${fileType}/${fileKey}`;
  }
  
  private getFileType(mimetype: string): string {
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    return 'document';
  }
  
  private getFileTypeFromKey(fileKey: string): string {
    const ext = path.extname(fileKey).toLowerCase();
    const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
    const videoExts = ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm'];
    
    if (imageExts.includes(ext)) return 'image';
    if (videoExts.includes(ext)) return 'video';
    return 'document';
  }
}

// Cloud storage factory
export const createCloudStorageProvider = async (config: CloudStorageConfig): Promise<CloudStorageProvider> => {
  if (!config.enabled || config.provider === 'local') {
    console.log('📁 Using local storage provider');
    return new LocalStorageProvider();
  }
  
  // Validate configuration
  const validation = validateCloudConfig(config);
  if (!validation.valid) {
    console.error('❌ Cloud storage configuration invalid:', validation.errors);
    if (config.fallbackToLocal) {
      console.log('📁 Falling back to local storage');
      return new LocalStorageProvider();
    }
    throw new Error(`Cloud storage configuration invalid: ${validation.errors.join(', ')}`);
  }
  
  try {
    switch (config.provider) {
      case 'aws-s3':
        // const { S3StorageProvider } = await import('./providers/s3Provider');
        // return new S3StorageProvider(config.aws!);
        console.log('📁 AWS S3 provider not implemented yet, falling back to local');
        return new LocalStorageProvider();
        
      case 'cloudinary':
        const { CloudinaryProvider } = await import('./providers/cloudinaryProvider');
        return new CloudinaryProvider(config.cloudinary!);
        
      case 'google-cloud':
        // const { GoogleCloudProvider } = await import('./providers/googleCloudProvider');
        // return new GoogleCloudProvider(config.googleCloud!);
        console.log('📁 Google Cloud provider not implemented yet, falling back to local');
        return new LocalStorageProvider();
        
      case 'azure':
        // const { AzureStorageProvider } = await import('./providers/azureProvider');
        // return new AzureStorageProvider(config.azure!);
        console.log('📁 Azure provider not implemented yet, falling back to local');
        return new LocalStorageProvider();
        
      default:
        throw new Error(`Unsupported cloud provider: ${config.provider}`);
    }
  } catch (error) {
    console.error(`❌ Failed to initialize ${config.provider} provider:`, error);
    if (config.fallbackToLocal) {
      console.log('📁 Falling back to local storage');
      return new LocalStorageProvider();
    }
    throw error;
  }
};

// Initialize cloud storage
const config = getCloudStorageConfig();
console.log(`☁️ Cloud storage configuration:`);
console.log(`   Provider: ${config.provider}`);
console.log(`   Enabled: ${config.enabled}`);
console.log(`   Fallback to local: ${config.fallbackToLocal}`);

export { config as cloudStorageConfig };
