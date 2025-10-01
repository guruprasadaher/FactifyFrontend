#!/usr/bin/env node

/**
 * Google OAuth Setup Script for Factify
 * This script helps you set up Google OAuth quickly
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🚀 Factify Google OAuth Setup');
console.log('==============================\n');

console.log('This script will help you set up Google OAuth for your Factify application.\n');

console.log('📋 Prerequisites:');
console.log('1. Go to https://console.cloud.google.com/');
console.log('2. Create a new project or select existing one');
console.log('3. Enable Google+ API (or Google Identity API)');
console.log('4. Go to "APIs & Services" > "OAuth consent screen"');
console.log('5. Configure the consent screen with your app details');
console.log('6. Go to "APIs & Services" > "Credentials"');
console.log('7. Create "OAuth 2.0 Client IDs" for Web application');
console.log('8. Add authorized origins: http://localhost:8080');
console.log('9. Copy the Client ID\n');

rl.question('Enter your Google Client ID: ', (clientId) => {
  if (!clientId || clientId.trim() === '') {
    console.log('❌ No Client ID provided. Please run this script again with a valid Client ID.');
    rl.close();
    return;
  }

  const envContent = `# Google OAuth Configuration
GOOGLE_CLIENT_ID=${clientId.trim()}
REACT_APP_GOOGLE_CLIENT_ID=${clientId.trim()}

# MongoDB Configuration
MONGO_URL=mongodb://localhost:27017/factify

# Other Configuration
PING_MESSAGE=ping pong
`;

  try {
    fs.writeFileSync('.env', envContent);
    console.log('✅ .env file created successfully!');
    console.log('✅ Google OAuth credentials configured');
    console.log('\n🔄 Please restart your development server:');
    console.log('   npm run dev');
    console.log('\n🧪 Test Google OAuth:');
    console.log('   1. Go to http://localhost:8080/login');
    console.log('   2. Click "Continue with Google"');
    console.log('   3. Complete the Google sign-in flow');
    console.log('\n🎉 Google OAuth should now be working!');
  } catch (error) {
    console.error('❌ Error creating .env file:', error.message);
  }

  rl.close();
});

rl.on('close', () => {
  console.log('\n👋 Setup complete! Happy coding!');
  process.exit(0);
});



