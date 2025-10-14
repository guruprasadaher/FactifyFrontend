import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// SatyaNetra - Advanced Deepfake Detection Frontend
function App() {
  // State management
  const [fileType, setFileType] = useState('image');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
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

  // Simulate progress during analysis
  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 95) return prev;
          return prev + Math.random() * 10;
        });
      }, 500);
    } else {
      setProgress(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/status`);
      setServerStatus(response.data);
    } catch (err) {
      console.error('Server status check failed:', err);
      setServerStatus({ error: 'Server not reachable' });
    }
  };

  const handleFileTypeChange = (type) => {
    setFileType(type);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    // Validate file type
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (fileType === 'image' && !isImage) {
      setError('Please select an image file');
      return;
    }
    
    if (fileType === 'video' && !isVideo) {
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

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const endpoint = fileType === 'image' ? '/predict/image' : '/predict/video';
      
      const response = await axios.post(`${BACKEND_URL}${endpoint}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000, // 5 minutes timeout for video processing
        onUploadProgress: (progressEvent) => {
          const uploadProgress = Math.round((progressEvent.loaded * 50) / progressEvent.total);
          setProgress(uploadProgress);
        }
      });

      setProgress(100);
      setResult(response.data);
    } catch (err) {
      console.error('Analysis failed:', err);
      
      if (err.response) {
        setError(err.response.data?.error || `Server error: ${err.response.status}`);
      } else if (err.request) {
        setError('No response from server. Is the SatyaNetra backend running?');
      } else {
        setError('Request failed: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getResultColor = (label) => {
    return label === 'FAKE' ? '#ef4444' : '#22c55e';
  };

  const getConfidenceLevel = (confidence) => {
    if (confidence >= 0.9) return 'Very High';
    if (confidence >= 0.7) return 'High';
    if (confidence >= 0.5) return 'Moderate';
    if (confidence >= 0.3) return 'Low';
    return 'Very Low';
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="logo">🔍 SatyaNetra</h1>
            <p className="tagline">Advanced Deepfake Detection System</p>
          </div>
          <div className="status-indicator">
            {serverStatus ? (
              serverStatus.error ? (
                <div className="status-error">
                  <span className="status-dot error"></span>
                  Server Offline
                </div>
              ) : (
                <div className="status-success">
                  <span className="status-dot success"></span>
                  System Online
                </div>
              )
            ) : (
              <div className="status-loading">
                <span className="status-dot loading"></span>
                Checking...
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="container">
          {/* Server Status Card */}
          <div className="card status-card">
            <h3>🖥️ System Status</h3>
            {serverStatus && !serverStatus.error && (
              <div className="status-grid">
                <div className="status-item">
                  <span className="status-label">Model:</span>
                  <span className={`status-value ${serverStatus.model_loaded ? 'success' : 'error'}`}>
                    {serverStatus.model_loaded ? '✅ Loaded' : '❌ Not Loaded'}
                  </span>
                </div>
                <div className="status-item">
                  <span className="status-label">Grad-CAM:</span>
                  <span className="status-value success">✅ Enabled</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Video Analysis:</span>
                  <span className="status-value success">✅ Enabled</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Threshold:</span>
                  <span className="status-value">{serverStatus.confidence_threshold}</span>
                </div>
              </div>
            )}
          </div>

          {/* File Type Selection */}
          <div className="card">
            <h3>📁 Select Analysis Type</h3>
            <div className="file-type-selector">
              <button
                className={`type-button ${fileType === 'image' ? 'active' : ''}`}
                onClick={() => handleFileTypeChange('image')}
              >
                <span className="type-icon">🖼️</span>
                <span className="type-label">Image Analysis</span>
                <span className="type-description">Single image deepfake detection</span>
              </button>
              <button
                className={`type-button ${fileType === 'video' ? 'active' : ''}`}
                onClick={() => handleFileTypeChange('video')}
              >
                <span className="type-icon">🎬</span>
                <span className="type-label">Video Analysis</span>
                <span className="type-description">Frame-by-frame video analysis</span>
              </button>
            </div>
          </div>

          {/* File Upload */}
          <div className="card upload-card">
            <h3>📤 Upload {fileType === 'image' ? 'Image' : 'Video'}</h3>
            
            <div className="upload-area">
              <input
                type="file"
                id="file-input"
                accept={fileType === 'image' ? 'image/*' : 'video/*'}
                onChange={handleFileChange}
                className="file-input"
              />
              <label htmlFor="file-input" className="upload-label">
                <div className="upload-icon">
                  {fileType === 'image' ? '🖼️' : '🎬'}
                </div>
                <div className="upload-text">
                  <p className="upload-title">
                    {selectedFile ? selectedFile.name : `Choose ${fileType} file`}
                  </p>
                  <p className="upload-subtitle">
                    {fileType === 'image' 
                      ? 'Supports JPG, PNG, GIF, WebP (Max 200MB)'
                      : 'Supports MP4, AVI, MOV, WebM (Max 200MB)'
                    }
                  </p>
                </div>
              </label>
            </div>

            {/* File Preview */}
            {selectedFile && previewUrl && (
              <div className="preview-section">
                <h4>📋 File Preview</h4>
                <div className="preview-container">
                  {fileType === 'image' ? (
                    <img src={previewUrl} alt="Preview" className="preview-image" />
                  ) : (
                    <video src={previewUrl} controls className="preview-video" />
                  )}
                  <div className="file-details">
                    <p><strong>Name:</strong> {selectedFile.name}</p>
                    <p><strong>Size:</strong> {formatFileSize(selectedFile.size)}</p>
                    <p><strong>Type:</strong> {selectedFile.type}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Analyze Button */}
            {selectedFile && (
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="analyze-button"
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Analyzing... {Math.round(progress)}%
                  </>
                ) : (
                  <>
                    <span className="analyze-icon">🔍</span>
                    Analyze for Deepfakes
                  </>
                )}
              </button>
            )}

            {/* Progress Bar */}
            {loading && (
              <div className="progress-section">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <p className="progress-text">
                  {progress < 50 ? 'Uploading file...' :
                   progress < 80 ? 'Processing with MesoNet...' :
                   progress < 95 ? 'Generating explanations...' :
                   'Finalizing results...'}
                </p>
              </div>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <div className="card error-card">
              <h3>❌ Error</h3>
              <p className="error-message">{error}</p>
            </div>
          )}

          {/* Results Display */}
          {result && (
            <div className="card result-card">
              <h3>📊 Analysis Results</h3>
              
              {/* Main Result */}
              <div className="result-header">
                <div 
                  className="result-label"
                  style={{ color: getResultColor(result.label) }}
                >
                  <span className="result-icon">
                    {result.label === 'FAKE' ? '⚠️' : '✅'}
                  </span>
                  <span className="result-text">{result.label}</span>
                </div>
                <div className="confidence-section">
                  <div className="confidence-score">
                    {(result.confidence * 100).toFixed(1)}%
                  </div>
                  <div className="confidence-level">
                    {getConfidenceLevel(result.confidence)} Confidence
                  </div>
                </div>
              </div>

              {/* Explanation */}
              <div className="explanation-section">
                <h4>🧠 AI Explanation</h4>
                <p className="explanation-text">{result.reason}</p>
              </div>

              {/* Video-specific results */}
              {fileType === 'video' && result.fake_frame_ratio !== undefined && (
                <div className="video-stats">
                  <h4>🎬 Video Analysis Details</h4>
                  <div className="stats-grid">
                    <div className="stat-item">
                      <span className="stat-label">Frames Analyzed:</span>
                      <span className="stat-value">{result.frames_analyzed}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Fake Frames:</span>
                      <span className="stat-value">{result.fake_frames_count}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">Fake Ratio:</span>
                      <span className="stat-value">{(result.fake_frame_ratio * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                  
                  {/* Fake Frame Ratio Bar */}
                  <div className="ratio-bar-container">
                    <div className="ratio-bar">
                      <div 
                        className="ratio-fill"
                        style={{ 
                          width: `${result.fake_frame_ratio * 100}%`,
                          backgroundColor: result.fake_frame_ratio > 0.5 ? '#ef4444' : '#22c55e'
                        }}
                      ></div>
                    </div>
                    <p className="ratio-text">
                      {result.fake_frame_ratio > 0.5 ? 'Majority fake frames detected' : 'Majority authentic frames'}
                    </p>
                  </div>
                </div>
              )}

              {/* Heatmap Display */}
              {result.heatmap_url && (
                <div className="heatmap-section">
                  <h4>🔥 Grad-CAM Heatmap</h4>
                  <p className="heatmap-description">
                    Red areas show regions the AI model focused on when making its decision.
                  </p>
                  <div className="heatmap-container">
                    <img 
                      src={result.heatmap_url} 
                      alt="Grad-CAM Heatmap" 
                      className="heatmap-image"
                    />
                  </div>
                </div>
              )}

              {/* Sample Heatmaps for Video */}
              {result.sample_heatmaps && result.sample_heatmaps.length > 0 && (
                <div className="heatmap-section">
                  <h4>🔥 Sample Frame Heatmaps</h4>
                  <p className="heatmap-description">
                    Heatmaps from key frames showing AI attention regions.
                  </p>
                  <div className="heatmap-grid">
                    {result.sample_heatmaps.map((url, index) => (
                      <div key={index} className="heatmap-item">
                        <img 
                          src={url} 
                          alt={`Frame ${index + 1} Heatmap`} 
                          className="heatmap-image"
                        />
                        <p className="heatmap-label">Frame {index + 1}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Details */}
              <div className="technical-details">
                <h4>⚙️ Technical Details</h4>
                <div className="details-grid">
                  <div className="detail-item">
                    <span className="detail-label">Processing Time:</span>
                    <span className="detail-value">{result.processing_time_ms}ms</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Model Score:</span>
                    <span className="detail-value">{result.model_score || result.avg_model_score}</span>
                  </div>
                  {result.file_info && (
                    <>
                      <div className="detail-item">
                        <span className="detail-label">File Size:</span>
                        <span className="detail-value">
                          {formatFileSize(result.file_info.size_bytes)}
                        </span>
                      </div>
                      {result.file_info.dimensions && (
                        <div className="detail-item">
                          <span className="detail-label">Dimensions:</span>
                          <span className="detail-value">{result.file_info.dimensions}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Recommendation */}
              <div className={`recommendation ${result.label.toLowerCase()}`}>
                <div className="recommendation-icon">
                  {result.label === 'FAKE' ? '⚠️' : '✅'}
                </div>
                <div className="recommendation-text">
                  <strong>
                    {result.label === 'FAKE' ? 'Caution Advised:' : 'Verification Complete:'}
                  </strong>
                  {result.label === 'FAKE' 
                    ? ' This content shows signs of AI manipulation. Exercise caution when sharing or believing this content.'
                    : ' This content appears to be authentic based on our analysis.'
                  }
                </div>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="card instructions-card">
            <h3>📋 How to Use SatyaNetra</h3>
            <div className="instructions-grid">
              <div className="instruction-step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h4>Choose Analysis Type</h4>
                  <p>Select between image or video analysis based on your content type.</p>
                </div>
              </div>
              <div className="instruction-step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h4>Upload Media</h4>
                  <p>Upload your image or video file. Preview will be shown before analysis.</p>
                </div>
              </div>
              <div className="instruction-step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h4>Analyze Content</h4>
                  <p>Click analyze to run MesoNet detection with Grad-CAM explanations.</p>
                </div>
              </div>
              <div className="instruction-step">
                <div className="step-number">4</div>
                <div className="step-content">
                  <h4>Review Results</h4>
                  <p>Examine the prediction, confidence score, heatmaps, and AI reasoning.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <p>🔍 SatyaNetra - Powered by MesoNet & Grad-CAM</p>
          <p>Advanced AI explainability for deepfake detection</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
