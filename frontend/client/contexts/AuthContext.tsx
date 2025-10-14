import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  _id?: string;
  id: string;
  name: string;
  email: string;
  avatar: string;
  role?: 'user' | 'admin';
  emailVerified?: boolean;
  preferences?: {
    emailNotifications?: boolean;
    marketingEmails?: boolean;
  };
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing user session on mount
    const checkAuth = () => {
      try {
        const storedUser = localStorage.getItem('factify_user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        localStorage.removeItem('factify_user');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const result = await response.json();
      
      // Map backend user data to frontend User interface
      const userData: User = {
        _id: result.user._id,
        id: result.user._id, // Use MongoDB _id
        name: result.user.name,
        email: result.user.email,
        avatar: result.user.avatar || result.user.name.charAt(0).toUpperCase(),
        role: result.user.role || 'user',
        emailVerified: result.user.emailVerified ?? false,
        preferences: result.user.preferences ?? { emailNotifications: true, marketingEmails: false }
      };

      setUser(userData);
      localStorage.setItem('factify_user', JSON.stringify(userData));
    } catch (error) {
      throw new Error('Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password }),
      });

      if (!response.ok) {
        throw new Error('Signup failed');
      }

      const result = await response.json();
      
      // Map backend user data to frontend User interface
      const userData: User = {
        _id: result.user._id,
        id: result.user._id, // Use MongoDB _id
        name: result.user.name,
        email: result.user.email,
        avatar: result.user.avatar || result.user.name.charAt(0).toUpperCase(),
        role: result.user.role || 'user',
        emailVerified: result.user.emailVerified ?? false,
        preferences: result.user.preferences ?? { emailNotifications: true, marketingEmails: false }
      };

      setUser(userData);
      localStorage.setItem('factify_user', JSON.stringify(userData));
    } catch (error) {
      throw new Error('Signup failed');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('factify_user');
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('factify_user', JSON.stringify(updatedUser));
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    signup,
    logout,
    updateUser,
    setUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export type { User };
