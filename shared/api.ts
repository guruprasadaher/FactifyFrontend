/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * User interface for user data
 */
export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  role?: 'user' | 'admin';
  emailVerified?: boolean;
  preferences?: {
    emailNotifications?: boolean;
    marketingEmails?: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
  googleId?: string;
}