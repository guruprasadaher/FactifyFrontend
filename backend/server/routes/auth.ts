import { RequestHandler } from "express";
import { OAuth2Client } from "google-auth-library";
import { UserModel } from "../models/user";
import { connectToMongo } from "../db";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleAuth: RequestHandler = async (req, res) => {
  await connectToMongo();
  
  try {
    const { token, demo, email, name, picture } = req.body;
    
    // Handle demo mode
    if (demo && email && name) {
      console.log("Demo mode: Creating Google user");
      
      // Check if user already exists
      let user = await UserModel.findOne({ email });

      if (!user) {
        // Create new demo user
        user = await UserModel.create({
          name,
          email,
          password: `google_demo_${Date.now()}`,
          googleId: `demo_${Date.now()}`,
        });
      }

      return res.json({
        message: "Demo Google authentication successful",
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          avatar: picture || name.charAt(0).toUpperCase()
        }
      });
    }
    
    if (!token) {
      return res.status(400).json({ error: "Google token is required" });
    }

    // Check if we have Google credentials configured
    if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID === 'your_google_client_id_here') {
      return res.status(400).json({ 
        error: "Google OAuth not configured. Please set up Google Client ID in .env file" 
      });
    }

    // Verify the Google token
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return res.status(400).json({ error: "Invalid Google token" });
    }

    const { sub: googleId, email: googleEmail, name: googleName, picture: googlePicture } = payload;

    if (!googleEmail || !googleName) {
      return res.status(400).json({ error: "Email and name are required from Google" });
    }

    // Check if user already exists
    let user = await UserModel.findOne({ email: googleEmail });

    if (!user) {
      // Create new user
      user = await UserModel.create({
        name: googleName,
        email: googleEmail,
        password: `google_${googleId}`, // Special password for Google users
        googleId, // Store Google ID for future reference
      });
    }

    res.json({
      message: "Google authentication successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: googlePicture || user.name.charAt(0).toUpperCase()
      }
    });

  } catch (error) {
    console.error("Google auth error:", error);
    res.status(500).json({ error: "Google authentication failed" });
  }
};
