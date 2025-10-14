import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

// Simple React app for testing MesoNet Flask backend
function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [serverStatus, setServerStatus] = useState(null);

  // Flask backend URL - change this if your Flask server runs on a different port
  const BACKEND_URL = 'http://localhost:5000';

  // Check server status on component mount
  React.useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/status`);
      setServerStatus(response.data);
    } catch (err) {
      console.error('Server status check failed:', err);
      setServerStatus({ error: 'Server not reachable' });
    }
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    setFile(selectedFile);
    setResult(null);
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    
    if (!file) {
      setError('Please select a file first');
      return;
    }

    // Validate file type
    const fileType = file.type;
    const isImage = fileType.startsWith('image/');
    const isVideo = fileType.startsWith('video/');
    
    if (!isImage && !isVideo) {
      setError('Please select an image or video file');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', file);

      // Send request to Flask backend
      const response = await axios.post(`${BACKEND_URL}/predict`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 120000, // 2 minutes timeout
      });

      setResult(response.data);
    } catch (err) {
      console.error('Prediction failed:', err);
      
      if (err.response) {
        // Server responded with error status
        setError(err.response.data?.error || `Server error: ${err.response.status}`);
      } else if (err.request) {
        // Request was made but no response received
        setError('No response from server. Is the Flask backend running?');
      } else {
        // Something else happened
        setError('Request failed: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const getResultColor = (label) => {
    switch (label) {
      case 'REAL':
        return '#22c55e'; // Green
      case 'FAKE':
        return '#ef4444'; // Red
      default:
        return '#6b7280'; // Gray
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔍 MesoNet Deepfake Detection</h1>
        <p>Upload an image or video to check for deepfake manipulation</p>
      </header>

      <main className="App-main">
        {/* Server Status */}
        <div className="status-card">
          <h3>🖥️ Server Status</h3>
          {serverStatus ? (
            <div>
              {serverStatus.error ? (
                <div className="status-error">
                  ❌ {serverStatus.error}
                  <br />
                  <small>Make sure Flask backend is running on {BACKEND_URL}</small>
                </div>
              ) : (
                <div className="status-success">
                  ✅ Server: {serverStatus.server_status}
                  <br />
                  🤖 Model: {serverStatus.model_loaded ? 'Loaded' : 'Not loaded'}
                  <br />
                  🎯 Threshold: {serverStatus.confidence_threshold}
                </div>
              )}
            </div>
          ) : (
            <div>Checking server status...</div>
          )}
        </div>

        {/* Upload Form */}
        <div className="upload-card">
          <h3>📁 Upload Media</h3>
          <form onSubmit={handleSubmit}>
            <div className="file-input-container">
              <input
                type="file"
                id="file-input"
                accept="image/*,video/*"
                onChange={handleFileChange}
                disabled={loading}
              />
              <label htmlFor="file-input" className="file-input-label">
                {file ? file.name : 'Choose Image or Video'}
              </label>
            </div>

            {file && (
              <div className="file-info">
                <p><strong>File:</strong> {file.name}</p>
                <p><strong>Size:</strong> {formatFileSize(file.size)}</p>
                <p><strong>Type:</strong> {file.type}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={!file || loading}
              className="analyze-button"
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Analyzing...
                </>
              ) : (
                '🔍 Analyze for Deepfakes'
              )}
            </button>
          </form>
        </div>

        {/* Error Display */}
        {error && (
          <div className="error-card">
            <h3>❌ Error</h3>
            <p>{error}</p>
          </div>
        )}

        {/* Results Display */}
        {result && (
          <div className="result-card">
            <h3>📊 Analysis Results</h3>
            
            {result.error ? (
              <div className="result-error">
                <p><strong>Analysis Failed:</strong> {result.error}</p>
              </div>
            ) : (
              <div className="result-success">
                {/* Main Result */}
                <div 
                  className="result-label"
                  style={{ color: getResultColor(result.label) }}
                >
                  <h2>{result.label}</h2>
                  <p className="confidence">
                    Confidence: {(result.confidence * 100).toFixed(1)}%
                  </p>
                </div>

                {/* Analysis Details */}
                <div className="result-details">
                  <p><strong>Analysis:</strong> {result.analysis}</p>
                  
                  <div className="result-stats">
                    <p><strong>Processing Time:</strong> {result.processing_time_ms}ms</p>
                    {result.frames_processed && (
                      <p><strong>Frames Processed:</strong> {result.frames_processed}</p>
                    )}
                    <p><strong>Model Threshold:</strong> {result.model_threshold}</p>
                  </div>

                  {result.file_info && (
                    <div className="file-details">
                      <h4>📄 File Information</h4>
                      <p><strong>Original Name:</strong> {result.file_info.original_name}</p>
                      <p><strong>Type:</strong> {result.file_info.file_type}</p>
                      <p><strong>Size:</strong> {result.file_info.file_size_mb} MB</p>
                    </div>
                  )}
                </div>

                {/* Recommendation */}
                <div className="recommendation">
                  {result.is_deepfake ? (
                    <div className="warning">
                      ⚠️ <strong>Warning:</strong> This content shows signs of AI manipulation. 
                      Exercise caution when sharing or believing this content.
                    </div>
                  ) : (
                    <div className="success">
                      ✅ <strong>Good:</strong> This content appears to be authentic based on our analysis.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="instructions-card">
          <h3>📋 Instructions</h3>
          <ol>
            <li>Make sure the Flask backend is running on <code>{BACKEND_URL}</code></li>
            <li>Upload an image (JPG, PNG, etc.) or video (MP4, AVI, etc.)</li>
            <li>Click "Analyze for Deepfakes" to run detection</li>
            <li>Review the results and confidence score</li>
          </ol>
          
          <h4>🔧 Backend Setup</h4>
          <p>To start the Flask backend:</p>
          <pre>
            cd flask_backend
            pip install -r requirements.txt
            python app.py
          </pre>
        </div>
      </main>

      <footer className="App-footer">
        <p>Powered by MesoNet Deep Learning Model</p>
      </footer>
    </div>
  );
}

export default App;
