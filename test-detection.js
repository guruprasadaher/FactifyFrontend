#!/usr/bin/env node

/**
 * Quick test script to verify deepfake detection is working
 * Usage: node test-detection.js
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:8080';

async function testDetectionService() {
  console.log('\n🧪 Testing Factify Deepfake Detection Service\n');
  console.log('=' .repeat(60));

  try {
    // Test 1: Check if server is running
    console.log('\n1. Checking if server is running...');
    try {
      const pingRes = await fetch(`${API_BASE}/api/ping`);
      const pingData = await pingRes.json();
      console.log('✅ Server is running:', pingData.message || 'OK');
    } catch (e) {
      console.log('❌ Server is not running!');
      console.log('   Start it with: npm run dev');
      return;
    }

    // Test 2: Check deepfake service status
    console.log('\n2. Checking deepfake detection service status...');
    const statusRes = await fetch(`${API_BASE}/api/deepfake/status`);
    const status = await statusRes.json();
    
    console.log(`   Provider: ${status.provider}`);
    console.log(`   Status: ${status.status}`);
    console.log(`   Threshold: ${status.threshold}%`);

    if (status.provider === 'mesonet') {
      console.log('\n   MesoNet Configuration:');
      const meso = status.readiness?.mesonet;
      if (meso) {
        console.log(`   - Python: ${meso.python}`);
        console.log(`   - Python Available: ${meso.pythonAvailable ? '✅' : '❌'}`);
        console.log(`   - Repo Directory: ${meso.repoDir || 'Not set'}`);
        console.log(`   - Repo Exists: ${meso.repoExists ? '✅' : '❌'}`);
        console.log(`   - Weights File: ${meso.weights || 'Not set'}`);
        console.log(`   - Weights Exists: ${meso.weightsExists ? '✅' : '❌'}`);
        console.log(`   - Frames: ${meso.frames}`);
        console.log(`   - Threshold: ${meso.threshold}`);

        const allReady = meso.pythonAvailable && meso.repoExists && meso.weightsExists;
        if (allReady) {
          console.log('\n   ✅ MesoNet is fully configured and ready!');
        } else {
          console.log('\n   ⚠️  MesoNet is not fully configured.');
          if (!meso.pythonAvailable) {
            console.log('      - Install Python and TensorFlow: pip install -r requirements.txt');
          }
          if (!meso.repoExists) {
            console.log('      - Clone MesoNet: git clone https://github.com/DariusAf/MesoNet.git');
          }
          if (!meso.weightsExists) {
            console.log('      - Download weights file and update .env with path');
          }
          console.log('      - See SETUP_NEXT_STEPS.md for details');
        }
      }
    } else if (status.provider === 'local') {
      console.log('\n   ℹ️  Using local/mock provider (for testing only)');
      console.log('      To use MesoNet, set DEEPFAKE_PROVIDER=mesonet in .env');
    }

    // Test 3: Check if we can test with a URL
    console.log('\n3. Testing URL analysis capability...');
    console.log('   (This test is skipped - requires actual image/video URL)');
    console.log('   You can test manually at: http://localhost:8080/detection');

    console.log('\n' + '='.repeat(60));
    console.log('\n✅ Service test complete!');
    console.log('\nNext steps:');
    console.log('1. Visit http://localhost:8080/detection to test the UI');
    console.log('2. Upload an image or video to analyze');
    console.log('3. Check the results for accurate confidence percentages\n');

  } catch (error) {
    console.error('\n❌ Error during testing:', error.message);
    console.log('\nTroubleshooting:');
    console.log('- Make sure the server is running: npm run dev');
    console.log('- Check your .env configuration');
    console.log('- See MESONET_SETUP.md for setup instructions\n');
  }
}

// Check if node-fetch is available, provide instructions if not
try {
  testDetectionService();
} catch (e) {
  if (e.message.includes('Cannot find module')) {
    console.log('\n⚠️  This script requires node-fetch');
    console.log('\nSimpler test: Just visit http://localhost:8080/api/deepfake/status in your browser\n');
  } else {
    throw e;
  }
}
