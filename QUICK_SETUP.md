# 🚀 Quick Google OAuth Setup for Factify

## Option 1: Automated Setup (Recommended)

Run the setup script:
```bash
node setup-google-oauth.js
```

Follow the prompts and enter your Google Client ID when asked.

## Option 2: Manual Setup

### Step 1: Get Google Client ID

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API (or Google Identity API)
4. Go to "APIs & Services" > "OAuth consent screen"
5. Configure with:
   - App name: "Factify"
   - User support email: your email
   - Developer contact: your email
6. Go to "APIs & Services" > "Credentials"
7. Create "OAuth 2.0 Client IDs" for Web application
8. Add authorized origins: `http://localhost:8080`
9. Copy the Client ID

### Step 2: Set Environment Variables

Create/edit `.env` file:
```env
GOOGLE_CLIENT_ID=your_actual_client_id_here
REACT_APP_GOOGLE_CLIENT_ID=your_actual_client_id_here
MONGO_URL=mongodb://localhost:27017/factify
PING_MESSAGE=ping pong
```

### Step 3: Restart Server

```bash
npm run dev
```

### Step 4: Test

1. Go to `http://localhost:8080/login`
2. Click "Continue with Google"
3. Sign in with your Google account
4. You should be redirected to the main app

## 🎯 What's Already Implemented

✅ Google OAuth backend endpoint (`/api/auth/google`)
✅ Frontend Google OAuth integration
✅ User model with Google ID support
✅ Automatic user creation/login
✅ Error handling and validation
✅ TypeScript support

## 🔧 Troubleshooting

- **"Google login failed"**: Check your Client ID is correct
- **"Invalid token"**: Make sure authorized origins include `http://localhost:8080`
- **"OAuth consent screen"**: Complete the consent screen setup in Google Console
- **CORS errors**: Ensure your domain is in authorized origins

## 📞 Need Help?

Check the detailed guide in `GOOGLE_OAUTH_SETUP.md` for more information.



