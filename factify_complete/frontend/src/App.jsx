import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// Factify - Deepfake Detection System Frontend
function App() {
  // State management
  const [mode, setMode] = useState('image'); // 'image' or 'video'
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [serverStatus, setServerStatus] = useState(null);
  const [progress, setProgress] = useState(0);

  // Backend URL
  const BACKEND_URL = 'http://localhost:5000';

  // Check server status on component mount
  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/status`);
      setServerStatus(response.data);
    } catch (error) {
      console.error('Server status check failed:', error);
      setServerStatus({ status: 'offline', error: error.message });
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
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

      const endpoint = mode === 'image' ? '/predict/image' : '/predict/video';
      
      const response = await axios.post(`${BACKEND_URL}${endpoint}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000, // 5 minutes timeout
      });

      setProgress(100);
      setResult(response.data);
      
    } catch (error) {
      console.error('Analysis failed:', error);
      setError(error.response?.data?.error || error.message || 'Analysis failed');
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
      file: result.file_info?.original_name || 'unknown',
      analysis: {
        label: result.label,
        confidence: result.confidence,
        reason: result.reason,
        processing_time: result.processing_time_ms
      },
      ...(mode === 'video' && {
        video_stats: {
          frames_analyzed: result.frames_analyzed,
          fake_frames_count: result.fake_frames_count,
          fake_frame_ratio: result.fake_frame_ratio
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">F</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Factify</h1>
                <p className="text-sm text-gray-600">Deepfake Detection System</p>
              </div>
            </div>
            
            {/* Server Status */}
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                serverStatus?.status === 'running' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span className="text-sm text-gray-600">
                {serverStatus?.status === 'running' ? 'Server Online' : 'Server Offline'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Mode Selection */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Select Analysis Type</h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                setMode('image');
                resetForm();
              }}
              className={`p-4 rounded-lg border-2 transition-all ${
                mode === 'image'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-center">
                <div className="text-3xl mb-2">📸</div>
                <div className="font-semibold">Image Analysis</div>
                <div className="text-sm text-gray-600 mt-1">
                  Detect deepfakes in photos
                </div>
              </div>
            </button>
            
            <button
              onClick={() => {
                setMode('video');
                resetForm();
              }}
              className={`p-4 rounded-lg border-2 transition-all ${
                mode === 'video'
                  ? 'border-purple-500 bg-purple-50 text-purple-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-center">
                <div className="text-3xl mb-2">🎬</div>
                <div className="font-semibold">Video Analysis</div>
                <div className="text-sm text-gray-600 mt-1">
                  Detect deepfakes in videos
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* File Upload */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Upload {mode === 'image' ? 'Image' : 'Video'}
          </h2>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
            <input
              type="file"
              accept={mode === 'image' ? 'image/*' : 'video/*'}
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="text-6xl mb-4">
                {mode === 'image' ? '📷' : '🎥'}
              </div>
              <div className="text-lg font-medium text-gray-900 mb-2">
                Choose {mode} file
              </div>
              <div className="text-sm text-gray-600">
                {mode === 'image' 
                  ? 'PNG, JPG, GIF up to 200MB'
                  : 'MP4, AVI, MOV up to 200MB'
                }
              </div>
            </label>
          </div>

          {/* File Preview */}
          {selectedFile && previewUrl && (
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Preview</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-start space-x-4">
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
                    <div className="text-sm font-medium text-gray-900">
                      {selectedFile.name}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                    <div className="text-sm text-gray-600">
                      Type: {selectedFile.type}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Analyze Button */}
          <div className="mt-6">
            <button
              onClick={analyzeFile}
              disabled={!selectedFile || isAnalyzing}
              className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition-all ${
                !selectedFile || isAnalyzing
                  ? 'bg-gray-400 cursor-not-allowed'
                  : mode === 'image'
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-purple-600 hover:bg-purple-700'
              }`}
            >
              {isAnalyzing ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Analyzing...</span>
                </div>
              ) : (
                `Analyze ${mode === 'image' ? 'Image' : 'Video'} for Deepfakes`
              )}
            </button>
          </div>

          {/* Progress Bar */}
          {isAnalyzing && (
            <div className="mt-4">
              <div className="bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    mode === 'image' ? 'bg-blue-600' : 'bg-purple-600'
                  }`}
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <div className="text-center text-sm text-gray-600 mt-2">
                Processing... {Math.round(progress)}%
              </div>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-8">
            <div className="flex items-center space-x-2">
              <span className="text-red-500 text-xl">❌</span>
              <div>
                <div className="font-semibold text-red-800">Analysis Failed</div>
                <div className="text-red-700 text-sm mt-1">{error}</div>
              </div>
            </div>
          </div>
        )}

        {/* Results Display */}
        {result && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Analysis Results</h2>
              <button
                onClick={downloadReport}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                📄 Download Report
              </button>
            </div>

            {/* Main Result */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="text-center">
                <div className={`text-6xl mb-3 ${
                  result.label === 'FAKE' ? 'text-red-500' : 'text-green-500'
                }`}>
                  {result.label === 'FAKE' ? '🚨' : '✅'}
                </div>
                <div className={`text-2xl font-bold mb-2 ${
                  result.label === 'FAKE' ? 'text-red-600' : 'text-green-600'
                }`}>
                  {result.label}
                </div>
                <div className="text-gray-600">
                  {result.confidence}% Confidence
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium text-gray-700">Processing Time</div>
                  <div className="text-lg">{result.processing_time_ms} ms</div>
                </div>
                
                {mode === 'video' && (
                  <>
                    <div>
                      <div className="text-sm font-medium text-gray-700">Frames Analyzed</div>
                      <div className="text-lg">{result.frames_analyzed}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-700">Fake Frame Ratio</div>
                      <div className="text-lg">{(result.fake_frame_ratio * 100).toFixed(1)}%</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Explanation */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">🧠 AI Explanation</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700 leading-relaxed">{result.reason}</p>
              </div>
            </div>

            {/* Heatmap Display */}
            {result.heatmap_url && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">🔥 Grad-CAM Heatmap</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-3">
                    Red areas show regions where the AI detected suspicious patterns
                  </p>
                  <div className="text-center">
                    <img
                      src={result.heatmap_url}
                      alt="Grad-CAM Heatmap"
                      className="max-w-full h-auto rounded-lg shadow-md mx-auto"
                      style={{ maxHeight: '400px' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Sample Heatmaps for Video */}
            {result.sample_heatmaps && result.sample_heatmaps.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">🎬 Video Frame Heatmaps</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Heatmaps from key video frames showing AI attention patterns
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {result.sample_heatmaps.map((url, index) => (
                      <div key={index} className="text-center">
                        <img
                          src={url}
                          alt={`Frame ${index + 1} Heatmap`}
                          className="w-full h-auto rounded-lg shadow-sm"
                          style={{ maxHeight: '200px', objectFit: 'contain' }}
                        />
                        <div className="text-sm text-gray-600 mt-2">
                          Frame {index + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Video Progress Bar */}
            {mode === 'video' && result.fake_frame_ratio !== undefined && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">📊 Frame Analysis</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>Authentic Frames</span>
                    <span>Fake Frames</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-red-500 h-4 rounded-full transition-all duration-500"
                      style={{ width: `${result.fake_frame_ratio * 100}%` }}
                    ></div>
                  </div>
                  <div className="text-center text-sm text-gray-600 mt-2">
                    {result.fake_frames_count} of {result.frames_analyzed} frames detected as fake
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={resetForm}
                className="flex-1 py-2 px-4 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Analyze Another File
              </button>
            </div>
          </div>
        )}

        {/* Instructions */}
        {!selectedFile && !result && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">🔍 How to Use Factify</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl mb-2">1️⃣</div>
                <div className="font-semibold text-blue-800">Choose Mode</div>
                <div className="text-blue-700">Select image or video analysis</div>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">2️⃣</div>
                <div className="font-semibold text-blue-800">Upload File</div>
                <div className="text-blue-700">Upload your media file for analysis</div>
              </div>
              <div className="text-center">
                <div className="text-2xl mb-2">3️⃣</div>
                <div className="font-semibold text-blue-800">View Results</div>
                <div className="text-blue-700">Get AI analysis with visual explanations</div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-gray-600">
            <p className="font-semibold">Factify - Deepfake Detection System</p>
            <p className="text-sm mt-1">
              Powered by MesoNet AI • Grad-CAM Explainability • Real-time Analysis
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
