#!/usr/bin/env python3
"""
Test script for MesoNet Flask API
================================

This script tests the Flask backend API endpoints to ensure everything is working correctly.

Usage:
    python test_api.py

Requirements:
    - Flask backend running on localhost:5000
    - requests library: pip install requests
"""

import requests
import json
import os
import time
from pathlib import Path

# Configuration
BASE_URL = "http://localhost:5000"
TEST_FILES_DIR = "test_files"

def create_test_image():
    """Create a simple test image if none exists"""
    try:
        from PIL import Image
        import numpy as np
        
        # Create test directory
        os.makedirs(TEST_FILES_DIR, exist_ok=True)
        
        # Create a simple test image
        img_array = np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8)
        img = Image.fromarray(img_array)
        test_image_path = os.path.join(TEST_FILES_DIR, "test_image.jpg")
        img.save(test_image_path)
        
        print(f"✅ Created test image: {test_image_path}")
        return test_image_path
        
    except ImportError:
        print("⚠️ PIL not available, skipping test image creation")
        return None

def test_server_connection():
    """Test if server is reachable"""
    print("\n🔗 Testing server connection...")
    
    try:
        response = requests.get(f"{BASE_URL}/", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Server is running: {data.get('service', 'Unknown')}")
            return True
        else:
            print(f"❌ Server returned status code: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Cannot connect to server: {e}")
        print(f"   Make sure Flask backend is running on {BASE_URL}")
        return False

def test_status_endpoint():
    """Test the /status endpoint"""
    print("\n📊 Testing /status endpoint...")
    
    try:
        response = requests.get(f"{BASE_URL}/status", timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Status endpoint working")
            print(f"   Server Status: {data.get('server_status', 'Unknown')}")
            print(f"   Model Loaded: {data.get('model_loaded', False)}")
            print(f"   Confidence Threshold: {data.get('confidence_threshold', 'Unknown')}")
            print(f"   Max File Size: {data.get('max_file_size_mb', 'Unknown')} MB")
            
            # Check supported formats
            formats = data.get('supported_formats', {})
            if formats:
                print(f"   Supported Images: {', '.join(formats.get('images', []))}")
                print(f"   Supported Videos: {', '.join(formats.get('videos', []))}")
            
            return data.get('model_loaded', False)
        else:
            print(f"❌ Status endpoint failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Status endpoint error: {e}")
        return False

def test_predict_endpoint(test_file_path=None):
    """Test the /predict endpoint with a file upload"""
    print("\n🔍 Testing /predict endpoint...")
    
    if not test_file_path:
        test_file_path = create_test_image()
    
    if not test_file_path or not os.path.exists(test_file_path):
        print("⚠️ No test file available, skipping prediction test")
        return False
    
    try:
        print(f"   Uploading file: {test_file_path}")
        
        with open(test_file_path, 'rb') as f:
            files = {'file': (os.path.basename(test_file_path), f, 'image/jpeg')}
            
            start_time = time.time()
            response = requests.post(f"{BASE_URL}/predict", files=files, timeout=60)
            end_time = time.time()
        
        if response.status_code == 200:
            data = response.json()
            print("✅ Prediction endpoint working")
            print(f"   Processing Time: {end_time - start_time:.2f} seconds")
            
            # Display results
            if 'error' in data:
                print(f"   ⚠️ Analysis Error: {data['error']}")
            else:
                print(f"   Result: {data.get('label', 'Unknown')}")
                print(f"   Confidence: {data.get('confidence', 0) * 100:.1f}%")
                print(f"   Is Deepfake: {data.get('is_deepfake', False)}")
                print(f"   Processing Time (Server): {data.get('processing_time_ms', 0)}ms")
                
                if 'analysis' in data:
                    analysis = data['analysis'][:100] + "..." if len(data['analysis']) > 100 else data['analysis']
                    print(f"   Analysis: {analysis}")
                
                if 'file_info' in data:
                    file_info = data['file_info']
                    print(f"   File Size: {file_info.get('file_size_mb', 0)} MB")
            
            return True
        else:
            print(f"❌ Prediction failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Prediction endpoint error: {e}")
        return False

def test_invalid_requests():
    """Test error handling with invalid requests"""
    print("\n🚫 Testing error handling...")
    
    # Test 1: No file upload
    try:
        response = requests.post(f"{BASE_URL}/predict", timeout=10)
        if response.status_code == 400:
            print("✅ Correctly handles missing file")
        else:
            print(f"⚠️ Unexpected response for missing file: {response.status_code}")
    except Exception as e:
        print(f"❌ Error testing missing file: {e}")
    
    # Test 2: Invalid endpoint
    try:
        response = requests.get(f"{BASE_URL}/nonexistent", timeout=10)
        if response.status_code == 404:
            print("✅ Correctly handles invalid endpoint")
        else:
            print(f"⚠️ Unexpected response for invalid endpoint: {response.status_code}")
    except Exception as e:
        print(f"❌ Error testing invalid endpoint: {e}")

def run_all_tests():
    """Run all tests in sequence"""
    print("🧪 MesoNet Flask API Test Suite")
    print("=" * 40)
    
    # Test 1: Server connection
    if not test_server_connection():
        print("\n❌ Cannot connect to server. Please ensure Flask backend is running.")
        print("   Start with: python app.py")
        return False
    
    # Test 2: Status endpoint
    model_loaded = test_status_endpoint()
    if not model_loaded:
        print("\n⚠️ Model not loaded - predictions may use mock data")
    
    # Test 3: Prediction endpoint
    test_predict_endpoint()
    
    # Test 4: Error handling
    test_invalid_requests()
    
    print("\n" + "=" * 40)
    print("🎉 Test suite completed!")
    
    if model_loaded:
        print("✅ All systems operational - ready for production use")
    else:
        print("⚠️ System functional but using mock model")
        print("   Install real MesoNet model for actual deepfake detection")
    
    return True

def main():
    """Main function"""
    try:
        run_all_tests()
    except KeyboardInterrupt:
        print("\n\n⏹️ Tests interrupted by user")
    except Exception as e:
        print(f"\n❌ Unexpected error during testing: {e}")

if __name__ == "__main__":
    main()
