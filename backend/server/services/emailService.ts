import nodemailer from 'nodemailer';

interface EmailConfig {
  service?: string;
  host?: string;
  port?: number;
  secure?: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Check if email credentials are provided
    const hasEmailConfig = !!(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);
    
    if (hasEmailConfig) {
      const smtpHost = process.env.SMTP_HOST;
      const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
      const smtpSecure = typeof process.env.SMTP_SECURE !== 'undefined'
        ? ['1', 'true', 'yes'].includes(String(process.env.SMTP_SECURE).toLowerCase())
        : undefined;

      // Prefer explicit SMTP settings if provided; otherwise use Gmail SMTP defaults
      let transporterOptions: any;

      if (smtpHost) {
        console.log(`📧 Configuring real email service with custom SMTP: ${smtpHost}:${smtpPort ?? '(default)'} secure=${smtpSecure ?? '(default)'}`);
        transporterOptions = {
          host: smtpHost,
          port: smtpPort ?? 465,
          secure: typeof smtpSecure === 'boolean' ? smtpSecure : true,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
          },
        };
      } else {
        console.log('📧 Configuring real email service with Gmail SMTP');
        console.log(`📧 Email user: ${process.env.EMAIL_USER}`);
        transporterOptions = {
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
          },
        };
      }

      this.transporter = nodemailer.createTransport({
        ...transporterOptions,
        logger: ['1','true','yes'].includes(String(process.env.SMTP_DEBUG || '').toLowerCase()),
        debug: ['1','true','yes'].includes(String(process.env.SMTP_DEBUG || '').toLowerCase()),
      });
      
      // Test the connection
      this.testConnection().then(success => {
        if (success) {
          console.log('✅ Email service ready - real emails will be sent');
        } else {
          console.log('❌ Email service connection failed - check credentials or SMTP settings');
        }
      });
      
    } else {
      console.log('📧 No email credentials found - using development mode (console logs only)');
      console.log('💡 To send real emails, set EMAIL_USER and EMAIL_PASSWORD in .env file');
      
      // Use fake transporter for development
      this.transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true
      });
    }
  }

  async sendOTP(email: string, otp: string, purpose: string = 'signup'): Promise<boolean> {
    try {
      const subject = this.getSubjectByPurpose(purpose);
      const html = this.generateOTPEmailHTML(otp, purpose);

      const fromAddress = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@factify.com';
      const mailOptions = {
        from: `"Factify" <${fromAddress}>`,
        to: email,
        subject: subject,
        html: html
      };

      // Check if we have real email configuration
      const hasEmailConfig = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD;
      
      if (!hasEmailConfig) {
        // Development mode - just log the OTP
        console.log('📧 Development Mode - OTP Email (not actually sent):');
        console.log(`To: ${email}`);
        console.log(`Subject: ${subject}`);
        console.log(`OTP: ${otp}`);
        console.log('💡 Configure EMAIL_USER and EMAIL_PASSWORD to send real emails');
        console.log('---');
        return true;
      }

      // Send real email
      console.log(`📧 Sending real email to: ${email}`);
      const result = await this.transporter.sendMail({
        ...mailOptions,
      });
      console.log('✅ Real email sent successfully!');
      console.log(`📧 Message ID: ${result.messageId}`);
      if (Array.isArray((result as any).accepted) && (result as any).accepted.length) {
        console.log(`📧 Accepted: ${(result as any).accepted.join(', ')}`);
      }
      if (Array.isArray((result as any).rejected) && (result as any).rejected.length) {
        console.log(`⚠️ Rejected: ${(result as any).rejected.join(', ')}`);
      }
      console.log(`📧 To: ${email}`);
      console.log(`📧 Subject: ${subject}`);
      return true;
    } catch (error) {
      const e: any = error;
      console.error('❌ Email sending failed:', e?.message || e);
      if (e?.code) console.error('🔎 SMTP Error Code:', e.code);
      if (e?.response) console.error('📰 SMTP Response:', e.response?.toString?.() || e.response);
      return false;
    }
  }

  private getSubjectByPurpose(purpose: string): string {
    switch (purpose) {
      case 'signup':
        return 'Verify Your Email - Factify Account';
      case 'password-reset':
        return 'Reset Your Password - Factify';
      case 'login':
        return 'Login Verification - Factify';
      default:
        return 'Verification Code - Factify';
    }
  }

  private generateOTPEmailHTML(otp: string, purpose: string): string {
    const actionText = purpose === 'signup' ? 'complete your registration' : 
                      purpose === 'password-reset' ? 'reset your password' : 
                      'verify your login';

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
            .otp-box { background: white; border: 2px solid #007bff; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px; }
            .otp-code { font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 8px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🛡️ Factify</h1>
                <p>Email Verification</p>
            </div>
            <div class="content">
                <h2>Verification Code</h2>
                <p>Hello! Use the following verification code to ${actionText}:</p>
                
                <div class="otp-box">
                    <div class="otp-code">${otp}</div>
                </div>
                
                <p><strong>Important:</strong></p>
                <ul>
                    <li>This code will expire in <strong>10 minutes</strong></li>
                    <li>Don't share this code with anyone</li>
                    <li>If you didn't request this, please ignore this email</li>
                </ul>
                
                <p>If you're having trouble, please contact our support team.</p>
            </div>
            <div class="footer">
                <p>© 2024 Factify. All rights reserved.</p>
                <p>This is an automated email, please do not reply.</p>
            </div>
        </div>
    </body>
    </html>
    `;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('✅ Email service connection successful');
      return true;
    } catch (error) {
      console.error('❌ Email service connection failed:', error);
      return false;
    }
  }
}
let _instance: EmailService | null = null;
export function getEmailService(): EmailService {
  if (!_instance) {
    _instance = new EmailService();
  }
  return _instance;
}
