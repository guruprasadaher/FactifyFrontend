import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Upload, 
  Image as ImageIcon, 
  Video, 
  AlertCircle, 
  CheckCircle, 
  Download,
  Eye,
  Brain,
  Zap,
  Activity
} from 'lucide-react';

// Enhanced Factify - Complete Deepfake Detection with Authentication
const FactifyComplete = () => {
  // Authentication context
  const { user } = useAuth();
  
  // State management
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<any>(null);
  const [progress, setProgress] = useState(0);

  // Backend URL
  const BACKEND_URL = 'http://localhost:8080';

  // Check server status on component mount
  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/deepfake/status`);
      setServerStatus({ status: 'running', ...response.data });
    } catch (error) {
      console.error('Server status check failed:', error);
      // Try ping endpoint as fallback
      try {
        await axios.get(`${BACKEND_URL}/api/ping`);
        setServerStatus({ 
          status: 'running', 
          message: 'Backend server detected',
          error: null 
        });
      } catch (pingError) {
        setServerStatus({ 
          status: 'offline', 
          message: 'Backend server not reachable',
          error: 'Connection failed' 
        });
      }
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (mode === 'image' && !isImage) {
      setError('Please select an image file');
      return;
    }

    if (mode === 'video' && !isVideo) {
      setError('Please select a video file');
      return;
    }

    setSelectedFile(file);
    setError(null);
    setResult(null);

    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const analyzeFile = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      // Add user ID if authenticated
      if (user?.id) {
        formData.append('userId', user.id);
      }

      const endpoint = mode === 'image' 
        ? '/api/deepfake/analyze/image' 
        : '/api/deepfake/analyze/video';
      
      const response = await axios.post(`${BACKEND_URL}${endpoint}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000, // 5 minutes timeout
      });

      setProgress(100);
      setResult(response.data);
      
    } catch (error: any) {
      console.error('Analysis failed:', error);
      console.log('Error details:', {
        response: error.response?.data,
        status: error.response?.status,
        message: error.message
      });
      
      let errorMessage = 'Analysis failed';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.details) {
        errorMessage = error.response.data.details;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
    } finally {
      clearInterval(progressInterval);
      setIsAnalyzing(false);
      setProgress(0);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setProgress(0);
  };


  const downloadReport = () => {
    if (!result) return;

    const report = {
      timestamp: new Date().toISOString(),
      user: user?.email || 'anonymous',
      file: result.file?.originalName || 'unknown',
      analysis: {
        label: result.deepfakeAnalysis?.isDeepfake ? 'FAKE' : 'REAL',
        confidence: result.deepfakeAnalysis?.confidence || 0,
        reason: result.deepfakeAnalysis?.analysis || '',
        processing_time: result.deepfakeAnalysis?.processingTime || 0,
        heatmap_url: result.deepfakeAnalysis?.heatmapUrl,
        sample_heatmaps: result.deepfakeAnalysis?.sampleHeatmaps || []
      },
      ...(mode === 'video' && result.deepfakeAnalysis && {
        video_stats: {
          frames_analyzed: result.deepfakeAnalysis.framesAnalyzed || 0,
          fake_frames_count: result.deepfakeAnalysis.fakeFramesCount || 0,
          fake_frame_ratio: result.deepfakeAnalysis.fakeFrameRatio || 0
        }
      })
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factify_report_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
            <Eye className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              AI Analysis
            </h1>
            <p className="text-muted-foreground">Advanced Deepfake Detection with AI Explainability</p>
          </div>
        </div>
        
        {/* User Info */}
        {user && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Activity className="w-4 h-4" />
            <span>Logged in as {user.email}</span>
          </div>
        )}
      </div>

      {/* Server Status */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                serverStatus?.status === 'running' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span className="font-medium">
                {serverStatus?.status === 'running' ? 'System Online' : 'System Offline'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Brain className="w-4 h-4" />
                <span>MesoNet AI</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4" />
                <span>Grad-CAM</span>
              </div>
            </div>
          </div>
          {serverStatus?.error && (
            <div className="mt-2 text-sm text-muted-foreground">
              Debug: {serverStatus.error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mode Selection */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Analysis Type</CardTitle>
          <CardDescription>Choose between image or video deepfake detection</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              variant={mode === 'image' ? 'default' : 'outline'}
              onClick={() => {
                setMode('image');
                resetForm();
              }}
              className="h-auto p-6 flex flex-col items-center gap-3"
            >
              <ImageIcon className="w-8 h-8" />
              <div className="text-center">
                <div className="font-semibold">Image Analysis</div>
                <div className="text-sm opacity-70">Detect deepfakes in photos</div>
              </div>
            </Button>
            
            <Button
              variant={mode === 'video' ? 'default' : 'outline'}
              onClick={() => {
                setMode('video');
                resetForm();
              }}
              className="h-auto p-6 flex flex-col items-center gap-3"
            >
              <Video className="w-8 h-8" />
              <div className="text-center">
                <div className="font-semibold">Video Analysis</div>
                <div className="text-sm opacity-70">Detect deepfakes in videos</div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* File Upload */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Upload {mode === 'image' ? 'Image' : 'Video'}</CardTitle>
          <CardDescription>
            Upload your {mode} file for advanced AI analysis with explainability
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors">
            <input
              type="file"
              accept={mode === 'image' ? 'image/*' : 'video/*'}
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <div className="text-lg font-medium mb-2">
                Choose {mode} file
              </div>
              <div className="text-sm text-muted-foreground">
                {mode === 'image' 
                  ? 'PNG, JPG, GIF, WebP up to 200MB'
                  : 'MP4, AVI, MOV, WebM up to 200MB'
                }
              </div>
            </label>
          </div>

          {/* File Preview */}
          {selectedFile && previewUrl && (
            <div className="mt-6">
              <h4 className="font-medium mb-3">Preview</h4>
              <div className="bg-muted/50 rounded-lg p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {mode === 'image' ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-32 h-32 object-cover rounded-lg"
                      />
                    ) : (
                      <video
                        src={previewUrl}
                        controls
                        className="w-64 h-48 rounded-lg"
                      />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{selectedFile.name}</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Type: {selectedFile.type}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Analyze Button */}
          <div className="mt-6">
            <Button
              onClick={analyzeFile}
              disabled={!selectedFile || isAnalyzing}
              className="w-full h-12"
              size="lg"
            >
              {isAnalyzing ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Analyzing...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4" />
                  <span>Analyze {mode === 'image' ? 'Image' : 'Video'} for Deepfakes</span>
                </div>
              )}
            </Button>
          </div>

          {/* Progress Bar */}
          {isAnalyzing && (
            <div className="mt-4">
              <Progress value={progress} className="h-2" />
              <div className="text-center text-sm text-muted-foreground mt-2">
                Processing... {Math.round(progress)}%
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Results Display */}
      {result && (
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Analysis Results</CardTitle>
              <Button onClick={downloadReport} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Main Result */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center">
                <div className={`text-6xl mb-3 ${
                  result.deepfakeAnalysis?.isDeepfake ? 'text-red-500' : 'text-green-500'
                }`}>
                  {result.deepfakeAnalysis?.isDeepfake ? '🚨' : '✅'}
                </div>
                <Badge 
                  variant={result.deepfakeAnalysis?.isDeepfake ? 'destructive' : 'default'}
                  className="text-lg px-4 py-2 mb-2"
                >
                  {result.deepfakeAnalysis?.isDeepfake ? 'FAKE' : 'REAL'}
                </Badge>
                <div className="text-muted-foreground">
                  {result.deepfakeAnalysis?.confidence || 0}% Confidence
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Processing Time</div>
                  <div className="text-lg">{result.deepfakeAnalysis?.processingTime || 0} ms</div>
                </div>
                
                {mode === 'video' && result.deepfakeAnalysis && (
                  <>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Frames Analyzed</div>
                      <div className="text-lg">{result.deepfakeAnalysis.framesAnalyzed || 0}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-muted-foreground">Fake Frame Ratio</div>
                      <div className="text-lg">{((result.deepfakeAnalysis.fakeFrameRatio || 0) * 100).toFixed(1)}%</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <Separator />

            {/* AI Explanation */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Brain className="w-4 h-4" />
                AI Explanation
              </h4>
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="leading-relaxed">{result.deepfakeAnalysis?.analysis || result.recommendation}</p>
              </div>
            </div>

            {/* Heatmap Display */}
            {result.deepfakeAnalysis?.heatmapUrl && (
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Grad-CAM Heatmap
                </h4>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    Red areas show regions where the AI detected suspicious patterns
                  </p>
                  <div className="text-center">
                    <img
                      src={result.deepfakeAnalysis.heatmapUrl}
                      alt="Grad-CAM Heatmap"
                      className="max-w-full h-auto rounded-lg shadow-md mx-auto"
                      style={{ maxHeight: '400px' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Sample Heatmaps for Video */}
            {result.deepfakeAnalysis?.sampleHeatmaps && result.deepfakeAnalysis.sampleHeatmaps.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Video Frame Heatmaps
                </h4>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    Heatmaps from key video frames showing AI attention patterns
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {result.deepfakeAnalysis.sampleHeatmaps.map((url: string, index: number) => (
                      <div key={index} className="text-center">
                        <img
                          src={url}
                          alt={`Frame ${index + 1} Heatmap`}
                          className="w-full h-auto rounded-lg shadow-sm"
                          style={{ maxHeight: '200px', objectFit: 'contain' }}
                        />
                        <div className="text-sm text-muted-foreground mt-2">
                          Frame {index + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Video Progress Visualization */}
            {mode === 'video' && result.deepfakeAnalysis?.fakeFrameRatio !== undefined && (
              <div>
                <h4 className="font-semibold mb-3">Frame Analysis</h4>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="flex justify-between text-sm text-muted-foreground mb-2">
                    <span>Authentic Frames</span>
                    <span>Fake Frames</span>
                  </div>
                  <Progress 
                    value={result.deepfakeAnalysis.fakeFrameRatio * 100} 
                    className="h-4 mb-2"
                  />
                  <div className="text-center text-sm text-muted-foreground">
                    {result.deepfakeAnalysis.fakeFramesCount || 0} of {result.deepfakeAnalysis.framesAnalyzed || 0} frames detected as fake
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button onClick={resetForm} variant="outline" className="flex-1">
                Analyze Another File
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      {!selectedFile && !result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              How to Use AI Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-blue-600">1</span>
                </div>
                <h4 className="font-semibold mb-2">Choose Mode</h4>
                <p className="text-sm text-muted-foreground">Select image or video analysis based on your media type</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-purple-600">2</span>
                </div>
                <h4 className="font-semibold mb-2">Upload File</h4>
                <p className="text-sm text-muted-foreground">Upload your media file for advanced AI analysis</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-green-600">3</span>
                </div>
                <h4 className="font-semibold mb-2">View Results</h4>
                <p className="text-sm text-muted-foreground">Get detailed analysis with visual explanations and heatmaps</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FactifyComplete;
