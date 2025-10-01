import { RequestHandler } from "express";
import { connectToMongo } from "../db";
import { OTPUtils } from "../utils/otpUtils";
import { getEmailService } from "../services/emailService";

/**
 * Test OTP functionality - Development only
 * GET /api/test/otp
 */
export const testOTPFlow: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    await connectToMongo();

    const testEmail = "test@example.com";
    
    console.log("🧪 Testing OTP Flow...");
    
    // Step 1: Send OTP
    console.log("📧 Step 1: Sending OTP...");
    const sendResult = await OTPUtils.createAndSendOTP(testEmail, 'signup');
    
    if (!sendResult.success) {
      return res.json({
        step: 1,
        success: false,
        error: sendResult.message,
        testEmail
      });
    }

    // Get the OTP from database for testing
    const otpStatus = await OTPUtils.getOTPStatus(testEmail, 'signup');
    const latestOTP = otpStatus[0];

    if (!latestOTP) {
      return res.json({
        step: 1,
        success: false,
        error: "No OTP found in database",
        testEmail
      });
    }

    console.log(`🔑 Generated OTP: ${latestOTP.otp}`);

    // Step 2: Verify OTP
    console.log("🔍 Step 2: Verifying OTP...");
    const verifyResult = await OTPUtils.verifyOTP(testEmail, latestOTP.otp, 'signup');

    res.json({
      testEmail,
      step1_send: {
        success: sendResult.success,
        message: sendResult.message,
        otpId: sendResult.otpId
      },
      step2_verify: {
        success: verifyResult.success,
        message: verifyResult.message,
        otpId: verifyResult.otpId
      },
      generatedOTP: latestOTP.otp,
      otpDetails: {
        created: latestOTP.createdAt,
        expires: latestOTP.expiresAt,
        attempts: latestOTP.attempts,
        verified: latestOTP.verified
      },
      instructions: {
        "1": "This test automatically sends and verifies an OTP",
        "2": "In development mode, OTP is logged to console",
        "3": "Use the 'generatedOTP' value to test manual verification",
        "4": "Visit /signup to test the full user flow"
      }
    });

  } catch (error) {
    console.error("❌ OTP test error:", error);
    res.status(500).json({ 
      error: "OTP test failed", 
      details: error.message 
    });
  }
};

/**
 * Manual OTP verification test
 * POST /api/test/verify-otp
 */
export const testOTPVerification: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    await connectToMongo();

    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ 
        error: "Email and OTP are required",
        example: {
          email: "test@example.com",
          otp: "123456"
        }
      });
    }

    console.log(`🔍 Manual OTP verification for ${email}: ${otp}`);

    const result = await OTPUtils.verifyOTP(email, otp, 'signup');

    res.json({
      email,
      otp,
      result: {
        success: result.success,
        message: result.message,
        otpId: result.otpId
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("❌ Manual OTP verification error:", error);
    res.status(500).json({ 
      error: "OTP verification test failed", 
      details: error.message 
    });
  }
};

/**
 * Test email configuration
 * GET /api/test/email-config
 */
export const testEmailConfig: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    const hasEmailConfig = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD;
    
    const config = {
      hasEmailCredentials: hasEmailConfig,
      emailUser: process.env.EMAIL_USER || 'Not configured',
      emailPasswordSet: !!process.env.EMAIL_PASSWORD,
      mode: hasEmailConfig ? 'Real Email Mode' : 'Development Mode (Console Only)'
    };

    if (hasEmailConfig) {
      // Test email connection
  const connectionTest = await getEmailService().testConnection();
      
      res.json({
        status: 'Email Configuration Status',
        config,
        connectionTest: {
          success: connectionTest,
          message: connectionTest ? 'SMTP connection successful' : 'SMTP connection failed'
        },
        instructions: {
          current: hasEmailConfig ? 'Ready to send real emails!' : 'Currently logging OTPs to console',
          toEnableRealEmails: [
            '1. Get Gmail App Password (not regular password)',
            '2. Update .env file with EMAIL_USER and EMAIL_PASSWORD',
            '3. Restart the server',
            '4. Test again'
          ]
        }
      });
    } else {
      res.json({
        status: 'Email Configuration Status',
        config,
        instructions: {
          current: 'Development mode - OTPs logged to console',
          toEnableRealEmails: [
            '1. Go to Google Account → Security → 2-Step Verification → App passwords',
            '2. Generate app password for Mail',
            '3. Update .env: EMAIL_USER=your@gmail.com',
            '4. Update .env: EMAIL_PASSWORD=your-16-char-app-password',
            '5. Restart server'
          ],
          example: {
            'EMAIL_USER': 'your-email@gmail.com',
            'EMAIL_PASSWORD': 'abcd efgh ijkl mnop'
          }
        }
      });
    }

  } catch (error) {
    console.error("❌ Email config test error:", error);
    res.status(500).json({ 
      error: "Email config test failed", 
      details: error.message 
    });
  }
};

/**
 * Send test email to real address
 * POST /api/test/send-real-email
 */
export const sendTestEmail: RequestHandler = async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        error: "Email address is required",
        example: {
          email: "your-real-email@gmail.com"
        }
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: "Invalid email format" 
      });
    }

    console.log(`📧 Sending test OTP to real email: ${email}`);

    // Send real OTP to the provided email
    const result = await OTPUtils.createAndSendOTP(email, 'signup');

    if (result.success) {
      // Get the OTP for display (development only)
      const otpStatus = await OTPUtils.getOTPStatus(email, 'signup');
      const latestOTP = otpStatus[0];

      res.json({
        success: true,
        message: "OTP sent to real email address!",
        email: email,
        otpId: result.otpId,
        // Show OTP in response for testing (remove in production)
        generatedOTP: latestOTP?.otp,
        instructions: [
          "1. Check your email inbox for the OTP",
          "2. If using Gmail, check spam folder too", 
          "3. OTP expires in 10 minutes",
          "4. Use the OTP in signup or verify it manually"
        ],
        nextSteps: {
          verifyManually: "POST /api/test/verify-otp with email and otp",
          useInSignup: "Go to /signup and use this email address"
        }
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        troubleshooting: [
          "1. Check if EMAIL_USER and EMAIL_PASSWORD are set in .env",
          "2. Ensure you're using Gmail App Password (not regular password)",
          "3. Check server console for detailed error messages"
        ]
      });
    }

  } catch (error) {
    console.error("❌ Test email sending error:", error);
    res.status(500).json({ 
      error: "Failed to send test email", 
      details: error.message,
      troubleshooting: [
        "1. Check your Gmail credentials in .env file",
        "2. Ensure 2-factor authentication is enabled on Gmail", 
        "3. Use Gmail App Password, not regular password"
      ]
    });
  }
};
