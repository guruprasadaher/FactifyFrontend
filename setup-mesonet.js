#!/usr/bin/env node

/**
 * MesoNet Setup Helper Script
 * Helps configure MesoNet for Factify deepfake detection
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

function checkPython() {
  const pythonCommands = ['python', 'python3', 'py'];
  
  for (const cmd of pythonCommands) {
    try {
      const version = execSync(`${cmd} --version`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
      console.log(`✅ Found Python: ${version.trim()}`);
      return cmd;
    } catch (e) {
      // Continue to next command
    }
  }
  
  console.log('❌ Python not found. Please install Python 3.8-3.11');
  return null;
}

function checkTensorFlow(pythonCmd) {
  try {
    execSync(`${pythonCmd} -c "import tensorflow; print(tensorflow.__version__)"`, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });
    console.log('✅ TensorFlow is installed');
    return true;
  } catch (e) {
    console.log('❌ TensorFlow not installed');
    return false;
  }
}

function updateEnvFile(config) {
  const envPath = path.join(__dirname, '.env');
  const envExamplePath = path.join(__dirname, '.env.example');
  
  let envContent = '';
  
  // Read existing .env or use .env.example as template
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  } else if (fs.existsSync(envExamplePath)) {
    envContent = fs.readFileSync(envExamplePath, 'utf8');
  } else {
    console.log('❌ No .env or .env.example found');
    return false;
  }
  
  // Update or add MesoNet configuration
  const updates = {
    DEEPFAKE_PROVIDER: config.provider || 'mesonet',
    DEEPFAKE_DETECTION_ENABLED: 'true',
    MESONET_PYTHON: config.pythonCmd || 'python',
    MESONET_REPO_DIR: config.repoDir || '',
    MESONET_WEIGHTS: config.weightsPath || '',
    MESONET_FRAMES: config.frames || '16',
    MESONET_THRESHOLD: config.threshold || '0.5'
  };
  
  for (const [key, value] of Object.entries(updates)) {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (envContent.match(regex)) {
      envContent = envContent.replace(regex, `${key}=${value}`);
    } else {
      envContent += `\n${key}=${value}`;
    }
  }
  
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Updated .env file');
  return true;
}

async function main() {
  console.log('\n🤖 MesoNet Setup for Factify\n');
  console.log('This script will help you configure MesoNet for deepfake detection.\n');
  
  // Step 1: Check Python
  console.log('Step 1: Checking Python installation...');
  const pythonCmd = checkPython();
  
  if (!pythonCmd) {
    console.log('\n⚠️  Please install Python 3.8-3.11 and run this script again.');
    console.log('Download from: https://www.python.org/downloads/\n');
    rl.close();
    return;
  }
  
  // Step 2: Check TensorFlow
  console.log('\nStep 2: Checking TensorFlow installation...');
  const hasTensorFlow = checkTensorFlow(pythonCmd);
  
  if (!hasTensorFlow) {
    const installTF = await question('\nWould you like to install Python dependencies now? (y/n): ');
    if (installTF.toLowerCase() === 'y') {
      try {
        console.log('\n📦 Installing Python dependencies...');
        execSync(`${pythonCmd} -m pip install -r requirements.txt`, {
          stdio: 'inherit'
        });
        console.log('✅ Python dependencies installed');
      } catch (e) {
        console.log('❌ Failed to install dependencies. Please run manually:');
        console.log(`   ${pythonCmd} -m pip install -r requirements.txt\n`);
      }
    }
  }
  
  // Step 3: MesoNet repository
  console.log('\nStep 3: MesoNet Repository Setup');
  console.log('You need to clone the MesoNet repository:');
  console.log('   git clone https://github.com/DariusAf/MesoNet.git\n');
  
  const repoDir = await question('Enter the full path to your MesoNet repository (or press Enter to skip): ');
  
  if (repoDir && !fs.existsSync(repoDir)) {
    console.log(`⚠️  Directory not found: ${repoDir}`);
  }
  
  // Step 4: Model weights
  console.log('\nStep 4: Model Weights');
  console.log('You need pre-trained weights (.h5 file) for MesoNet.');
  console.log('Download from the MesoNet repository or train your own.\n');
  
  const weightsPath = await question('Enter the full path to your weights file (.h5) (or press Enter to skip): ');
  
  if (weightsPath && !fs.existsSync(weightsPath)) {
    console.log(`⚠️  File not found: ${weightsPath}`);
  }
  
  // Step 5: Configuration
  console.log('\nStep 5: Configuration');
  const frames = await question('Number of frames to sample from videos (default: 16): ') || '16';
  const threshold = await question('Classification threshold 0.0-1.0 (default: 0.5): ') || '0.5';
  
  // Step 6: Update .env
  console.log('\nStep 6: Updating configuration...');
  
  const config = {
    provider: 'mesonet',
    pythonCmd,
    repoDir: repoDir || '',
    weightsPath: weightsPath || '',
    frames,
    threshold
  };
  
  updateEnvFile(config);
  
  // Summary
  console.log('\n✨ Setup Complete!\n');
  console.log('Configuration Summary:');
  console.log('─'.repeat(50));
  console.log(`Python Command:  ${pythonCmd}`);
  console.log(`MesoNet Repo:    ${repoDir || '(not set)'}`);
  console.log(`Model Weights:   ${weightsPath || '(not set)'}`);
  console.log(`Video Frames:    ${frames}`);
  console.log(`Threshold:       ${threshold}`);
  console.log('─'.repeat(50));
  
  if (!repoDir || !weightsPath) {
    console.log('\n⚠️  MesoNet is not fully configured!');
    console.log('\nNext steps:');
    console.log('1. Clone MesoNet: git clone https://github.com/DariusAf/MesoNet.git');
    console.log('2. Download or train model weights (.h5 file)');
    console.log('3. Update .env with MESONET_REPO_DIR and MESONET_WEIGHTS');
    console.log('4. See MESONET_SETUP.md for detailed instructions\n');
  } else {
    console.log('\n✅ MesoNet is configured!');
    console.log('\nTo verify the setup:');
    console.log('1. Start the server: npm run dev');
    console.log('2. Visit: http://localhost:8080/api/deepfake/status');
    console.log('3. Check the readiness.mesonet section\n');
  }
  
  console.log('📖 For more information, see MESONET_SETUP.md\n');
  
  rl.close();
}

main().catch(err => {
  console.error('Error:', err);
  rl.close();
  process.exit(1);
});
