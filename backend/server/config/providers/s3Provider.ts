import AWS from 'aws-sdk';
import { CloudStorageProvider, CloudUploadResult } from '../cloudStorage';
import fs from 'fs';
import path from 'path';

export interface S3Config {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucketName: string;
  endpoint?: string;
}

export class S3StorageProvider implements CloudStorageProvider {
  private s3: AWS.S3;
  private bucketName: string;

  constructor(config: S3Config) {
    // Configure AWS SDK
    AWS.config.update({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      region: config.region
    });

    // Create S3 instance
    this.s3 = new AWS.S3({
      endpoint: config.endpoint,
      s3ForcePathStyle: !!config.endpoint // Required for custom endpoints
    });
    
    this.bucketName = config.bucketName;
    
    console.log(`☁️ AWS S3 provider initialized for bucket: ${this.bucketName}`);
  }

  async upload(file: Express.Multer.File, options?: any): Promise<CloudUploadResult> {
    try {
      // Generate unique key for S3
      const fileKey = this.generateFileKey(file.originalname, file.mimetype);
      
      // Read file content
      const fileContent = fs.readFileSync(file.path);
      
      // Upload parameters
      const uploadParams: AWS.S3.PutObjectRequest = {
        Bucket: this.bucketName,
        Key: fileKey,
        Body: fileContent,
        ContentType: file.mimetype,
        ContentLength: file.size,
        Metadata: {
          originalName: file.originalname,
          uploadedAt: new Date().toISOString(),
          ...options?.metadata
        }
      };

      // Set ACL if specified
      if (options?.public !== false) {
        uploadParams.ACL = 'public-read';
      }

      // Upload to S3
      const result = await this.s3.upload(uploadParams).promise();
      
      // Clean up local file after successful upload
      try {
        fs.unlinkSync(file.path);
        console.log(`🗑️ Cleaned up local file: ${file.path}`);
      } catch (cleanupError) {
        console.warn(`⚠️ Failed to cleanup local file: ${cleanupError.message}`);
      }

      console.log(`☁️ File uploaded to S3: ${fileKey}`);

      return {
        success: true,
        fileKey: fileKey,
        url: result.Location,
        publicUrl: result.Location,
        size: file.size,
        contentType: file.mimetype,
        provider: 'aws-s3',
        metadata: {
          bucket: this.bucketName,
          region: AWS.config.region,
          etag: result.ETag,
          versionId: result.VersionId
        }
      };

    } catch (error) {
      console.error('❌ S3 upload failed:', error);
      
      return {
        success: false,
        fileKey: '',
        url: '',
        publicUrl: '',
        size: 0,
        contentType: '',
        provider: 'aws-s3',
        error: error.message
      };
    }
  }

  async delete(fileKey: string): Promise<boolean> {
    try {
      const deleteParams: AWS.S3.DeleteObjectRequest = {
        Bucket: this.bucketName,
        Key: fileKey
      };

      await this.s3.deleteObject(deleteParams).promise();
      console.log(`🗑️ File deleted from S3: ${fileKey}`);
      return true;

    } catch (error) {
      console.error(`❌ Failed to delete file from S3: ${fileKey}`, error);
      return false;
    }
  }

  getUrl(fileKey: string): string {
    return `https://${this.bucketName}.s3.${AWS.config.region}.amazonaws.com/${fileKey}`;
  }

  async getSignedUrl(fileKey: string, expiresIn: number = 3600): Promise<string> {
    try {
      const params = {
        Bucket: this.bucketName,
        Key: fileKey,
        Expires: expiresIn
      };

      return this.s3.getSignedUrl('getObject', params);
    } catch (error) {
      console.error(`❌ Failed to generate signed URL for: ${fileKey}`, error);
      throw error;
    }
  }

  private generateFileKey(originalName: string, mimetype: string): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = path.extname(originalName).toLowerCase();
    const sanitizedName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9]/g, '_');
    
    // Determine folder based on mimetype
    let folder = 'files';
    if (mimetype.startsWith('image/')) folder = 'images';
    else if (mimetype.startsWith('video/')) folder = 'videos';
    else if (mimetype.includes('pdf') || mimetype.includes('document')) folder = 'documents';
    
    return `${folder}/${timestamp}_${randomString}_${sanitizedName}${extension}`;
  }

  // Additional S3-specific methods
  async listFiles(prefix?: string, maxKeys: number = 1000): Promise<AWS.S3.Object[]> {
    try {
      const params: AWS.S3.ListObjectsV2Request = {
        Bucket: this.bucketName,
        MaxKeys: maxKeys
      };

      if (prefix) {
        params.Prefix = prefix;
      }

      const result = await this.s3.listObjectsV2(params).promise();
      return result.Contents || [];

    } catch (error) {
      console.error('❌ Failed to list S3 objects:', error);
      return [];
    }
  }

  async getFileInfo(fileKey: string): Promise<AWS.S3.HeadObjectOutput | null> {
    try {
      const params = {
        Bucket: this.bucketName,
        Key: fileKey
      };

      return await this.s3.headObject(params).promise();
    } catch (error) {
      console.error(`❌ Failed to get file info for: ${fileKey}`, error);
      return null;
    }
  }

  // Check if bucket exists and is accessible
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      console.log(`✅ S3 bucket accessible: ${this.bucketName}`);
      return { success: true };
    } catch (error) {
      console.error(`❌ S3 bucket not accessible: ${this.bucketName}`, error);
      return { 
        success: false, 
        error: `Cannot access S3 bucket: ${error.message}` 
      };
    }
  }
}
