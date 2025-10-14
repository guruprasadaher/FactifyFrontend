#!/usr/bin/env python3
"""
SatyaNetra Test Suite
====================

Comprehensive testing script for the SatyaNetra deepfake detection system.
Tests all API endpoints, features, and error handling.

Usage:
    python test_satyanetra.py

Requirements:
    - SatyaNetra backend running on localhost:5000
    - requests library: pip install requests Pillow
"""

import requests
import json
import os
import time
import sys
from pathlib import Path
from PIL import Image
import numpy as np

# Configuration
BASE_URL = "http://localhost:5000"
TEST_FILES_DIR = "test_files"

class SatyaNetraTestSuite:
    """Comprehensive test suite for SatyaNetra system"""
    
    def __init__(self):
        self.base_url = BASE_URL
        self.test_files_dir = TEST_FILES_DIR
        self.results = {
            'passed': 0,
            'failed': 0,
            'errors': []
        }
        
        # Ensure test directory exists
        os.makedirs(self.test_files_dir, exist_ok=True)
    
    def log_result(self, test_name: str, success: bool, message: str = ""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if message:
            print(f"   {message}")
        
        if success:
            self.results['passed'] += 1
        else:
            self.results['failed'] += 1
            self.results['errors'].append(f"{test_name}: {message}")
    
    def create_test_image(self, filename: str = "test_image.jpg") -> str:
        """Create a test image for analysis"""
        try:
            # Create a simple test image with face-like features
            img_array = np.random.randint(0, 255, (256, 256, 3), dtype=np.uint8)
            
            # Add some structure to make it more realistic
            # Create a simple face-like pattern
            center_x, center_y = 128, 128
            
            # Face outline (circle)
            y, x = np.ogrid[:256, :256]
            mask = (x - center_x)**2 + (y - center_y)**2 < 80**2
            img_array[mask] = [220, 180, 160]  # Skin tone
            
            # Eyes
            eye1_mask = (x - 100)**2 + (y - 100)**2 < 10**2
            eye2_mask = (x - 156)**2 + (y - 100)**2 < 10**2
            img_array[eye1_mask] = [50, 50, 50]  # Dark eyes
            img_array[eye2_mask] = [50, 50, 50]
            
            # Mouth
            mouth_mask = (x - center_x)**2 + (y - 150)**2 < 15**2
            img_array[mouth_mask] = [180, 100, 100]  # Reddish mouth
            
            # Save image
            img = Image.fromarray(img_array)
            test_image_path = os.path.join(self.test_files_dir, filename)
            img.save(test_image_path)
            
            return test_image_path
            
        except Exception as e:
            print(f"⚠️ Could not create test image: {e}")
            return None
    
    def create_test_video(self, filename: str = "test_video.mp4") -> str:
        """Create a simple test video"""
        try:
            import cv2
            
            # Create a simple test video
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            test_video_path = os.path.join(self.test_files_dir, filename)
            out = cv2.VideoWriter(test_video_path, fourcc, 10.0, (256, 256))
            
            # Create 30 frames with slight variations
            for i in range(30):
                # Create frame with changing pattern
                frame = np.random.randint(100, 200, (256, 256, 3), dtype=np.uint8)
                
                # Add moving circle to simulate motion
                center_x = 128 + int(20 * np.sin(i * 0.2))
                center_y = 128 + int(20 * np.cos(i * 0.2))
                cv2.circle(frame, (center_x, center_y), 30, (255, 255, 255), -1)
                
                out.write(frame)
            
            out.release()
            return test_video_path
            
        except ImportError:
            print("⚠️ OpenCV not available, skipping video creation")
            return None
        except Exception as e:
            print(f"⚠️ Could not create test video: {e}")
            return None
    
    def test_server_connection(self):
        """Test basic server connectivity"""
        try:
            response = requests.get(f"{self.base_url}/", timeout=5)
            if response.status_code == 200:
                data = response.json()
                service_name = data.get('service', '')
                if 'SatyaNetra' in service_name:
                    self.log_result("Server Connection", True, f"Connected to {service_name}")
                    return True
                else:
                    self.log_result("Server Connection", False, f"Unexpected service: {service_name}")
                    return False
            else:
                self.log_result("Server Connection", False, f"HTTP {response.status_code}")
                return False
        except Exception as e:
            self.log_result("Server Connection", False, str(e))
            return False
    
    def test_status_endpoint(self):
        """Test the /status endpoint"""
        try:
            response = requests.get(f"{self.base_url}/status", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                required_fields = ['service', 'status', 'model_loaded', 'features']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_result("Status Endpoint", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Check features
                features = data.get('features', {})
                expected_features = ['gradcam_heatmaps', 'video_analysis', 'textual_reasoning']
                
                for feature in expected_features:
                    if not features.get(feature, False):
                        self.log_result("Status Endpoint", False, f"Feature {feature} not enabled")
                        return False
                
                model_loaded = data.get('model_loaded', False)
                self.log_result("Status Endpoint", True, 
                              f"Model loaded: {model_loaded}, Features: {len(expected_features)}/3")
                return model_loaded
                
            else:
                self.log_result("Status Endpoint", False, f"HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Status Endpoint", False, str(e))
            return False
    
    def test_image_prediction(self):
        """Test image prediction endpoint"""
        test_image_path = self.create_test_image("test_prediction.jpg")
        
        if not test_image_path:
            self.log_result("Image Prediction", False, "Could not create test image")
            return False
        
        try:
            with open(test_image_path, 'rb') as f:
                files = {'file': ('test_image.jpg', f, 'image/jpeg')}
                
                start_time = time.time()
                response = requests.post(f"{self.base_url}/predict/image", 
                                       files=files, timeout=60)
                processing_time = time.time() - start_time
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required response fields
                required_fields = ['label', 'confidence', 'reason', 'processing_time_ms']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_result("Image Prediction", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Validate response values
                label = data.get('label')
                confidence = data.get('confidence')
                
                if label not in ['FAKE', 'REAL']:
                    self.log_result("Image Prediction", False, f"Invalid label: {label}")
                    return False
                
                if not (0 <= confidence <= 1):
                    self.log_result("Image Prediction", False, f"Invalid confidence: {confidence}")
                    return False
                
                # Check for heatmap URL
                has_heatmap = 'heatmap_url' in data
                
                self.log_result("Image Prediction", True, 
                              f"Label: {label}, Confidence: {confidence:.3f}, "
                              f"Time: {processing_time:.2f}s, Heatmap: {has_heatmap}")
                return True
                
            else:
                self.log_result("Image Prediction", False, 
                              f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Image Prediction", False, str(e))
            return False
        finally:
            # Clean up test file
            try:
                os.remove(test_image_path)
            except:
                pass
    
    def test_video_prediction(self):
        """Test video prediction endpoint"""
        test_video_path = self.create_test_video("test_prediction.mp4")
        
        if not test_video_path:
            self.log_result("Video Prediction", False, "Could not create test video")
            return False
        
        try:
            with open(test_video_path, 'rb') as f:
                files = {'file': ('test_video.mp4', f, 'video/mp4')}
                
                start_time = time.time()
                response = requests.post(f"{self.base_url}/predict/video", 
                                       files=files, timeout=120)
                processing_time = time.time() - start_time
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required response fields for video
                required_fields = ['label', 'confidence', 'fake_frame_ratio', 'reason', 
                                 'frames_analyzed', 'fake_frames_count']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_result("Video Prediction", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Validate response values
                label = data.get('label')
                confidence = data.get('confidence')
                fake_frame_ratio = data.get('fake_frame_ratio')
                frames_analyzed = data.get('frames_analyzed')
                
                if label not in ['FAKE', 'REAL']:
                    self.log_result("Video Prediction", False, f"Invalid label: {label}")
                    return False
                
                if not (0 <= confidence <= 1):
                    self.log_result("Video Prediction", False, f"Invalid confidence: {confidence}")
                    return False
                
                if not (0 <= fake_frame_ratio <= 1):
                    self.log_result("Video Prediction", False, f"Invalid fake_frame_ratio: {fake_frame_ratio}")
                    return False
                
                if frames_analyzed <= 0:
                    self.log_result("Video Prediction", False, f"Invalid frames_analyzed: {frames_analyzed}")
                    return False
                
                # Check for sample heatmaps
                sample_heatmaps = data.get('sample_heatmaps', [])
                
                self.log_result("Video Prediction", True, 
                              f"Label: {label}, Confidence: {confidence:.3f}, "
                              f"Fake ratio: {fake_frame_ratio:.3f}, Frames: {frames_analyzed}, "
                              f"Time: {processing_time:.2f}s, Heatmaps: {len(sample_heatmaps)}")
                return True
                
            else:
                self.log_result("Video Prediction", False, 
                              f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_result("Video Prediction", False, str(e))
            return False
        finally:
            # Clean up test file
            try:
                os.remove(test_video_path)
            except:
                pass
    
    def test_error_handling(self):
        """Test error handling for various invalid inputs"""
        tests_passed = 0
        total_tests = 4
        
        # Test 1: No file upload
        try:
            response = requests.post(f"{self.base_url}/predict/image", timeout=10)
            if response.status_code == 400:
                tests_passed += 1
            else:
                print(f"   Expected 400 for no file, got {response.status_code}")
        except Exception as e:
            print(f"   Error testing no file upload: {e}")
        
        # Test 2: Invalid file type
        try:
            files = {'file': ('test.txt', b'invalid content', 'text/plain')}
            response = requests.post(f"{self.base_url}/predict/image", files=files, timeout=10)
            if response.status_code == 400:
                tests_passed += 1
            else:
                print(f"   Expected 400 for invalid file type, got {response.status_code}")
        except Exception as e:
            print(f"   Error testing invalid file type: {e}")
        
        # Test 3: Invalid endpoint
        try:
            response = requests.get(f"{self.base_url}/nonexistent", timeout=10)
            if response.status_code == 404:
                tests_passed += 1
            else:
                print(f"   Expected 404 for invalid endpoint, got {response.status_code}")
        except Exception as e:
            print(f"   Error testing invalid endpoint: {e}")
        
        # Test 4: Empty file
        try:
            files = {'file': ('empty.jpg', b'', 'image/jpeg')}
            response = requests.post(f"{self.base_url}/predict/image", files=files, timeout=10)
            if response.status_code in [400, 500]:  # Either is acceptable for empty file
                tests_passed += 1
            else:
                print(f"   Expected 400/500 for empty file, got {response.status_code}")
        except Exception as e:
            print(f"   Error testing empty file: {e}")
        
        success = tests_passed == total_tests
        self.log_result("Error Handling", success, f"{tests_passed}/{total_tests} error cases handled correctly")
        return success
    
    def test_heatmap_generation(self):
        """Test that heatmaps are properly generated and accessible"""
        test_image_path = self.create_test_image("test_heatmap.jpg")
        
        if not test_image_path:
            self.log_result("Heatmap Generation", False, "Could not create test image")
            return False
        
        try:
            with open(test_image_path, 'rb') as f:
                files = {'file': ('test_heatmap.jpg', f, 'image/jpeg')}
                response = requests.post(f"{self.base_url}/predict/image", files=files, timeout=60)
            
            if response.status_code == 200:
                data = response.json()
                heatmap_url = data.get('heatmap_url')
                
                if heatmap_url:
                    # Try to access the heatmap
                    try:
                        heatmap_response = requests.get(heatmap_url, timeout=10)
                        if heatmap_response.status_code == 200:
                            # Check if it's actually an image
                            content_type = heatmap_response.headers.get('content-type', '')
                            if 'image' in content_type:
                                self.log_result("Heatmap Generation", True, 
                                              f"Heatmap accessible at {heatmap_url}")
                                return True
                            else:
                                self.log_result("Heatmap Generation", False, 
                                              f"Heatmap URL returns non-image content: {content_type}")
                                return False
                        else:
                            self.log_result("Heatmap Generation", False, 
                                          f"Heatmap URL not accessible: HTTP {heatmap_response.status_code}")
                            return False
                    except Exception as e:
                        self.log_result("Heatmap Generation", False, 
                                      f"Error accessing heatmap URL: {e}")
                        return False
                else:
                    self.log_result("Heatmap Generation", False, "No heatmap URL in response")
                    return False
            else:
                self.log_result("Heatmap Generation", False, 
                              f"Prediction failed: HTTP {response.status_code}")
                return False
                
        except Exception as e:
            self.log_result("Heatmap Generation", False, str(e))
            return False
        finally:
            # Clean up test file
            try:
                os.remove(test_image_path)
            except:
                pass
    
    def test_performance(self):
        """Test system performance with multiple requests"""
        test_image_path = self.create_test_image("test_performance.jpg")
        
        if not test_image_path:
            self.log_result("Performance Test", False, "Could not create test image")
            return False
        
        try:
            times = []
            successful_requests = 0
            total_requests = 5
            
            for i in range(total_requests):
                try:
                    with open(test_image_path, 'rb') as f:
                        files = {'file': (f'test_perf_{i}.jpg', f, 'image/jpeg')}
                        
                        start_time = time.time()
                        response = requests.post(f"{self.base_url}/predict/image", 
                                               files=files, timeout=60)
                        end_time = time.time()
                        
                        if response.status_code == 200:
                            times.append(end_time - start_time)
                            successful_requests += 1
                        
                except Exception as e:
                    print(f"   Request {i+1} failed: {e}")
            
            if successful_requests > 0:
                avg_time = sum(times) / len(times)
                min_time = min(times)
                max_time = max(times)
                
                # Consider performance good if average time < 10 seconds
                performance_good = avg_time < 10.0
                
                self.log_result("Performance Test", performance_good, 
                              f"{successful_requests}/{total_requests} successful, "
                              f"Avg: {avg_time:.2f}s, Min: {min_time:.2f}s, Max: {max_time:.2f}s")
                return performance_good
            else:
                self.log_result("Performance Test", False, "No successful requests")
                return False
                
        except Exception as e:
            self.log_result("Performance Test", False, str(e))
            return False
        finally:
            # Clean up test file
            try:
                os.remove(test_image_path)
            except:
                pass
    
    def run_all_tests(self):
        """Run the complete test suite"""
        print("🧪 SatyaNetra Test Suite")
        print("=" * 50)
        
        # Test 1: Basic connectivity
        if not self.test_server_connection():
            print("\n❌ Cannot connect to SatyaNetra server.")
            print("   Make sure the backend is running: python app.py")
            return False
        
        # Test 2: System status
        model_loaded = self.test_status_endpoint()
        
        # Test 3: Core functionality
        self.test_image_prediction()
        self.test_video_prediction()
        
        # Test 4: Error handling
        self.test_error_handling()
        
        # Test 5: Advanced features
        self.test_heatmap_generation()
        
        # Test 6: Performance
        self.test_performance()
        
        # Summary
        print("\n" + "=" * 50)
        print("📊 Test Results Summary")
        print("=" * 50)
        
        total_tests = self.results['passed'] + self.results['failed']
        success_rate = (self.results['passed'] / total_tests * 100) if total_tests > 0 else 0
        
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if self.results['errors']:
            print(f"\n🔍 Failed Tests:")
            for error in self.results['errors']:
                print(f"   • {error}")
        
        if success_rate >= 80:
            print(f"\n🎉 SatyaNetra system is functioning well!")
            if not model_loaded:
                print("⚠️  Note: Using mock model - install real MesoNet for production")
        else:
            print(f"\n⚠️  System needs attention - multiple test failures detected")
        
        return success_rate >= 80

def main():
    """Main function to run the test suite"""
    try:
        test_suite = SatyaNetraTestSuite()
        success = test_suite.run_all_tests()
        
        # Exit with appropriate code
        sys.exit(0 if success else 1)
        
    except KeyboardInterrupt:
        print("\n\n⏹️  Tests interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error during testing: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
