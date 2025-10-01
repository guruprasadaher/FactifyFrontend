# Google OAuth Setup Guide

To enable Google authentication in your Factify application, follow these steps:

## 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API (or Google Identity API)

## 2. Configure OAuth Consent Screen

1. In the Google Cloud Console, go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type
3. Fill in the required information:
   - App name: "Factify"
   - User support email: your email
   - Developer contact information: your email
4. Add scopes: `email`, `profile`, `openid`
5. Add test users (your email) for testing

## 3. Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Choose "Web application"
4. Add authorized origins:
   - `http://localhost:8080` (for development)
   - `https://yourdomain.com` (for production)
5. Copy the Client ID

## 4. Set Environment Variables

Create a `.env` file in your project root with:

```env
# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id_here
```

## 5. Test the Integration

1. Start your development server: `npm run dev`
2. Go to `http://localhost:8080/login`
3. Click "Continue with Google"
4. Complete the Google sign-in flow
5. You should be redirected to the main application

## Troubleshooting

- Make sure the Client ID is correct in both environment variables
- Ensure the authorized origins include your domain
- Check that the OAuth consent screen is properly configured
- Verify that the Google+ API is enabled

## Security Notes

- Never commit your `.env` file to version control
- Use different Client IDs for development and production
- Regularly rotate your OAuth credentials
- Monitor your Google Cloud Console for any security issues



