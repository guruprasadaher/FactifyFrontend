import { v2 as cloudinary } from 'cloudinary';
import { CloudStorageProvider, CloudUploadResult } from '../cloudStorage';
import fs from 'fs';
import path from 'path';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder?: string;
}

export class CloudinaryProvider implements CloudStorageProvider {
  private folder: string;

  constructor(config: CloudinaryConfig) {
    // Configure Cloudinary
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret
    });
    
    this.folder = config.folder || 'factify';
    
    console.log(`☁️ Cloudinary provider initialized for cloud: ${config.cloudName}`);
  }

  async upload(file: Express.Multer.File, options?: any): Promise<CloudUploadResult> {
    try {
      // Determine resource type
      const resourceType = this.getResourceType(file.mimetype);
      
      // Generate public ID
      const publicId = this.generatePublicId(file.originalname, file.mimetype);
      
      // Upload options
      const uploadOptions: any = {
        resource_type: resourceType,
        public_id: publicId,
        folder: this.folder,
        use_filename: false,
        unique_filename: true,
        overwrite: false,
        context: {
          originalName: file.originalname,
          uploadedAt: new Date().toISOString()
        },
        ...options
      };

      // Add transformations for images
      if (resourceType === 'image') {
        uploadOptions.transformation = [
          { quality: 'auto', fetch_format: 'auto' }, // Auto optimization
          { width: 2000, height: 2000, crop: 'limit' } // Limit max size
        ];
      }

      // Add transformations for videos
      if (resourceType === 'video') {
        uploadOptions.transformation = [
          { quality: 'auto' },
          { width: 1920, height: 1080, crop: 'limit' }
        ];
      }

      // Upload to Cloudinary
      const result = await cloudinary.uploader.upload(file.path, uploadOptions);
      
      // Clean up local file after successful upload
      try {
        fs.unlinkSync(file.path);
        console.log(`🗑️ Cleaned up local file: ${file.path}`);
      } catch (cleanupError) {
        console.warn(`⚠️ Failed to cleanup local file: ${cleanupError.message}`);
      }

      console.log(`☁️ File uploaded to Cloudinary: ${result.public_id}`);

      return {
        success: true,
        fileKey: result.public_id,
        url: result.secure_url,
        publicUrl: result.secure_url,
        size: result.bytes,
        contentType: file.mimetype,
        provider: 'cloudinary',
        metadata: {
          publicId: result.public_id,
          version: result.version,
          signature: result.signature,
          width: result.width,
          height: result.height,
          format: result.format,
          resourceType: result.resource_type,
          createdAt: result.created_at,
          etag: result.etag,
          placeholder: result.placeholder,
          // For videos
          duration: result.duration,
          bitRate: result.bit_rate,
          frameRate: result.frame_rate
        }
      };

    } catch (error) {
      console.error('❌ Cloudinary upload failed:', error);
      
      return {
        success: false,
        fileKey: '',
        url: '',
        publicUrl: '',
        size: 0,
        contentType: '',
        provider: 'cloudinary',
        error: error.message
      };
    }
  }

  async delete(fileKey: string): Promise<boolean> {
    try {
      // Determine resource type from public ID
      const resourceType = this.getResourceTypeFromPublicId(fileKey);
      
      const result = await cloudinary.uploader.destroy(fileKey, {
        resource_type: resourceType
      });

      if (result.result === 'ok') {
        console.log(`🗑️ File deleted from Cloudinary: ${fileKey}`);
        return true;
      } else {
        console.warn(`⚠️ Cloudinary delete result: ${result.result} for ${fileKey}`);
        return false;
      }

    } catch (error) {
      console.error(`❌ Failed to delete file from Cloudinary: ${fileKey}`, error);
      return false;
    }
  }

  getUrl(fileKey: string, transformations?: string): string {
    if (transformations) {
      return cloudinary.url(fileKey, { transformation: transformations });
    }
    return cloudinary.url(fileKey);
  }

  // Get optimized URL with transformations
  getOptimizedUrl(fileKey: string, options?: {
    width?: number;
    height?: number;
    crop?: string;
    quality?: string;
    format?: string;
  }): string {
    const transformation: any = {
      quality: options?.quality || 'auto',
      fetch_format: options?.format || 'auto'
    };

    if (options?.width || options?.height) {
      transformation.width = options.width;
      transformation.height = options.height;
      transformation.crop = options.crop || 'fill';
    }

    return cloudinary.url(fileKey, { transformation });
  }

  // Get thumbnail URL
  getThumbnailUrl(fileKey: string, size: number = 300): string {
    return cloudinary.url(fileKey, {
      transformation: [
        { width: size, height: size, crop: 'fill' },
        { quality: 'auto', fetch_format: 'auto' }
      ]
    });
  }

  private getResourceType(mimetype: string): 'image' | 'video' | 'raw' {
    if (mimetype.startsWith('image/')) return 'image';
    if (mimetype.startsWith('video/')) return 'video';
    return 'raw';
  }

  private getResourceTypeFromPublicId(publicId: string): 'image' | 'video' | 'raw' {
    // Try to determine from folder structure or file extension
    if (publicId.includes('/images/') || publicId.includes('_img_')) return 'image';
    if (publicId.includes('/videos/') || publicId.includes('_vid_')) return 'video';
    
    // Default to image for most cases
    return 'image';
  }

  private generatePublicId(originalName: string, mimetype: string): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const sanitizedName = path.basename(originalName, path.extname(originalName))
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 30); // Limit length
    
    // Add type prefix for easier identification
    let prefix = 'file';
    if (mimetype.startsWith('image/')) prefix = 'img';
    else if (mimetype.startsWith('video/')) prefix = 'vid';
    else if (mimetype.includes('pdf') || mimetype.includes('document')) prefix = 'doc';
    
    return `${prefix}_${timestamp}_${randomString}_${sanitizedName}`;
  }

  // Additional Cloudinary-specific methods
  async getFileInfo(publicId: string): Promise<any> {
    try {
      const result = await cloudinary.api.resource(publicId, {
        resource_type: 'auto'
      });
      return result;
    } catch (error) {
      console.error(`❌ Failed to get Cloudinary file info: ${publicId}`, error);
      return null;
    }
  }

  async listFiles(folder?: string, maxResults: number = 100): Promise<any[]> {
    try {
      const options: any = {
        type: 'upload',
        max_results: maxResults
      };

      if (folder) {
        options.prefix = folder;
      }

      const result = await cloudinary.api.resources(options);
      return result.resources || [];
    } catch (error) {
      console.error('❌ Failed to list Cloudinary files:', error);
      return [];
    }
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      await cloudinary.api.ping();
      console.log('✅ Cloudinary connection successful');
      return { success: true };
    } catch (error) {
      console.error('❌ Cloudinary connection failed:', error);
      return { 
        success: false, 
        error: `Cloudinary connection failed: ${error.message}` 
      };
    }
  }
}
