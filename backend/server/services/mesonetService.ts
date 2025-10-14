import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

export interface MesoNetResult {
  isDeepfake: boolean;
  confidence: number;
  processingTime: number;
  analysis: string;
  error?: string;
}

export class MesoNetService {
  private pythonPath: string;
  private repoDir: string;
  private weightsPath: string;
  private frames: number;
  private threshold: number;

  constructor() {
    this.pythonPath = process.env.MESONET_PYTHON || 'python';
    this.repoDir = process.env.MESONET_REPO_DIR || 'D:/MesoNet';
    this.weightsPath = process.env.MESONET_WEIGHTS || 'D:/MesoNet/weights/Meso4_DF.h5';
    this.frames = parseInt(process.env.MESONET_FRAMES || '16');
    this.threshold = parseFloat(process.env.MESONET_THRESHOLD || '0.5');

    console.log('🤖 MesoNet Service initialized:');
    console.log(`   Python: ${this.pythonPath}`);
    console.log(`   Repo: ${this.repoDir}`);
    console.log(`   Weights: ${this.weightsPath}`);
    console.log(`   Frames: ${this.frames}`);
    console.log(`   Threshold: ${this.threshold}`);
  }

  async checkReadiness(): Promise<{
    pythonAvailable: boolean;
    repoExists: boolean;
    weightsExists: boolean;
    classifiersExists: boolean;
  }> {
    const pythonAvailable = await this.checkPython();
    const repoExists = fs.existsSync(this.repoDir);
    const weightsExists = fs.existsSync(this.weightsPath);
    const classifiersExists = fs.existsSync(path.join(this.repoDir, 'classifiers.py'));

    return {
      pythonAvailable,
      repoExists,
      weightsExists,
      classifiersExists
    };
  }

  private async checkPython(): Promise<boolean> {
    return new Promise((resolve) => {
      const process = spawn(this.pythonPath, ['--version']);
      process.on('close', (code) => {
        resolve(code === 0);
      });
      process.on('error', () => {
        resolve(false);
      });
    });
  }

  async analyzeImage(imagePath: string): Promise<MesoNetResult & { heatmapUrl?: string }> {
    const startTime = Date.now();

    try {
      // Check if file exists
      if (!fs.existsSync(imagePath)) {
        throw new Error(`Image file not found: ${imagePath}`);
      }

      // Use the new Grad-CAM script
      const result = await this.runGradCAMScript('image', imagePath);
      
      const processingTime = Date.now() - startTime;
      
      return {
        isDeepfake: result.score > this.threshold,
        confidence: Math.round(result.score * 100),
        processingTime,
        analysis: this.generateAnalysis(result.score, 'image'),
        heatmapUrl: result.heatmap_url
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      return {
        isDeepfake: false,
        confidence: 0,
        processingTime,
        analysis: 'Analysis failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async analyzeVideo(videoPath: string): Promise<MesoNetResult & { sampleHeatmaps?: string[] }> {
    const startTime = Date.now();

    try {
      // Check if file exists
      if (!fs.existsSync(videoPath)) {
        throw new Error(`Video file not found: ${videoPath}`);
      }

      // Use the new Grad-CAM script for video
      const result = await this.runGradCAMScript('video', videoPath);
      
      const processingTime = Date.now() - startTime;
      
      return {
        isDeepfake: result.score > this.threshold,
        confidence: Math.round(result.score * 100),
        processingTime,
        analysis: this.generateAnalysis(result.score, 'video'),
        sampleHeatmaps: result.sample_heatmaps
      };

    } catch (error) {
      const processingTime = Date.now() - startTime;
      return {
        isDeepfake: false,
        confidence: 0,
        processingTime,
        analysis: 'Video analysis failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private createAnalysisScript(type: 'image' | 'video', filePath: string): string {
    if (type === 'image') {
      return `
import sys
import os
import numpy as np
from PIL import Image
import json

# Add MesoNet to path
sys.path.insert(0, '${this.repoDir.replace(/\\/g, '/')}')

try:
    from classifiers import Meso4
    import tensorflow as tf
    
    # Suppress TensorFlow warnings
    tf.get_logger().setLevel('ERROR')
    
    # Load model
    model = Meso4()
    model.load('${this.weightsPath.replace(/\\/g, '/')}')
    
    # Load and preprocess image
    img = Image.open('${filePath.replace(/\\/g, '/')}')
    img = img.convert('RGB')
    img = img.resize((256, 256))
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    
    # Predict
    prediction = model.predict(img_array)[0][0]
    
    result = {
        'prediction': float(prediction),
        'success': True
    }
    
    print(json.dumps(result))
    
except Exception as e:
    result = {
        'prediction': 0.0,
        'success': False,
        'error': str(e)
    }
    print(json.dumps(result))
`;
    } else {
      return `
import sys
import os
import numpy as np
import cv2
import json

# Add MesoNet to path
sys.path.insert(0, '${this.repoDir.replace(/\\/g, '/')}')

try:
    from classifiers import Meso4
    import tensorflow as tf
    
    # Suppress TensorFlow warnings
    tf.get_logger().setLevel('ERROR')
    
    # Load model
    model = Meso4()
    model.load('${this.weightsPath.replace(/\\/g, '/')}')
    
    # Load video
    cap = cv2.VideoCapture('${filePath.replace(/\\/g, '/')}')
    
    predictions = []
    frame_count = 0
    max_frames = ${this.frames}
    
    # Get total frames
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    frame_step = max(1, total_frames // max_frames)
    
    while frame_count < max_frames:
        # Set frame position
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_count * frame_step)
        
        ret, frame = cap.read()
        if not ret:
            break
            
        # Preprocess frame
        frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        frame = cv2.resize(frame, (256, 256))
        frame_array = np.array(frame) / 255.0
        frame_array = np.expand_dims(frame_array, axis=0)
        
        # Predict
        pred = model.predict(frame_array)[0][0]
        predictions.append(float(pred))
        
        frame_count += 1
    
    cap.release()
    
    # Average predictions
    if predictions:
        avg_prediction = np.mean(predictions)
    else:
        avg_prediction = 0.0
    
    result = {
        'prediction': float(avg_prediction),
        'frames_analyzed': len(predictions),
        'success': True
    }
    
    print(json.dumps(result))
    
except Exception as e:
    result = {
        'prediction': 0.0,
        'frames_analyzed': 0,
        'success': False,
        'error': str(e)
    }
    print(json.dumps(result))
`;
    }
  }

  private async runGradCAMScript(type: 'image' | 'video', filePath: string): Promise<any> {
    return new Promise((resolve, reject) => {
      // Ensure heatmaps directory exists
      const heatmapsDir = path.join('server', 'uploads', 'heatmaps');
      if (!fs.existsSync(heatmapsDir)) {
        fs.mkdirSync(heatmapsDir, { recursive: true });
      }

      const gradcamScript = path.join(__dirname, '..', 'python', 'mesonet_gradcam.py');
      const args = [
        gradcamScript,
        '--repo', this.repoDir,
        '--weights', this.weightsPath,
        '--input', filePath,
        '--output-dir', heatmapsDir,
        '--frames', this.frames.toString(),
        '--threshold', this.threshold.toString(),
        '--base-url', 'http://localhost:8080'
      ];

      const process = spawn(this.pythonPath, args, {
        cwd: this.repoDir
      });

      let stdout = '';
      let stderr = '';

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Grad-CAM script failed with code ${code}: ${stderr}`));
          return;
        }

        try {
          // Parse the JSON output from Python
          const lines = stdout.trim().split('\n');
          const lastLine = lines[lines.length - 1];
          const result = JSON.parse(lastLine);
          
          if (!result.success) {
            reject(new Error(result.error || 'Analysis failed'));
            return;
          }
          
          resolve(result);
        } catch (error) {
          reject(new Error(`Failed to parse Python output: ${error}`));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });

      // Set timeout (longer for video processing)
      const timeout = type === 'video' ? 300000 : 120000; // 5 minutes for video, 2 for image
      setTimeout(() => {
        process.kill();
        reject(new Error('Analysis timeout'));
      }, timeout);
    });
  }

  private async runPythonScript(scriptPath: string): Promise<{ prediction: number; success: boolean; error?: string }> {
    return new Promise((resolve, reject) => {
      const process = spawn(this.pythonPath, [scriptPath], {
        cwd: this.repoDir
      });

      let stdout = '';
      let stderr = '';

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Python script failed with code ${code}: ${stderr}`));
          return;
        }

        try {
          // Parse the JSON output from Python
          const lines = stdout.trim().split('\n');
          const lastLine = lines[lines.length - 1];
          const result = JSON.parse(lastLine);
          
          if (!result.success) {
            reject(new Error(result.error || 'Analysis failed'));
            return;
          }
          
          resolve(result);
        } catch (error) {
          reject(new Error(`Failed to parse Python output: ${error}`));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });

      // Set timeout
      setTimeout(() => {
        process.kill();
        reject(new Error('Analysis timeout'));
      }, 120000); // 2 minutes timeout
    });
  }

  private generateAnalysis(prediction: number, type: 'image' | 'video'): string {
    const confidence = Math.round(prediction * 100);
    const isDeepfake = prediction > this.threshold;
    
    if (isDeepfake) {
      if (confidence > 80) {
        return `MesoNet detected strong indicators of AI-generated content in this ${type}. The neural network identified patterns consistent with deepfake generation techniques, including subtle artifacts in facial features and inconsistencies in texture rendering.`;
      } else if (confidence > 60) {
        return `MesoNet found moderate evidence suggesting this ${type} may be artificially generated. Several suspicious patterns were detected, though some uncertainty remains in the classification.`;
      } else {
        return `MesoNet detected some suspicious patterns in this ${type} that suggest potential manipulation, but the confidence is relatively low. Manual verification recommended.`;
      }
    } else {
      const realConfidence = 100 - confidence;
      if (realConfidence > 80) {
        return `MesoNet analysis indicates this ${type} appears to be authentic content. The neural network found consistent patterns typical of genuine media with no significant artifacts suggesting artificial generation.`;
      } else if (realConfidence > 60) {
        return `MesoNet suggests this ${type} is likely authentic, though some minor inconsistencies were detected. These could be due to compression, lighting, or other natural factors.`;
      } else {
        return `MesoNet analysis is inconclusive for this ${type}. The content shows mixed signals that make definitive classification difficult. Consider additional verification methods.`;
      }
    }
  }
}
