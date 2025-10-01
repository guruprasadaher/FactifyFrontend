import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { ThemeToggle } from './ui/theme-toggle';

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      {/* Floating Header */}
      <header className="fixed top-4 right-4 z-50 lg:right-1/4 lg:transform lg:translate-x-1/2">
        <div className="flex items-center justify-center space-x-6 px-6 py-3 bg-background/90 backdrop-blur-md border border-border/50 rounded-full shadow-lg">
          <Link to="/" className="flex items-center space-x-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">Factify</span>
          </Link>
          
          <div className="h-4 w-px bg-border/50"></div>
          
          <div className="flex items-center space-x-3">
            <div className="text-xs text-muted-foreground hidden sm:block">
              Fighting misinformation
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-20">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="container py-6">
          <div className="flex flex-col items-center justify-between space-y-4 md:flex-row md:space-y-0">
            <div className="flex items-center space-x-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Factify</span>
            </div>
            <div className="flex items-center space-x-6 text-sm text-muted-foreground">
              <Link to="/about" className="hover:text-foreground transition-colors">
                About
              </Link>
              <Link to="/contact" className="hover:text-foreground transition-colors">
                Contact
              </Link>
              <Link to="/faqs" className="hover:text-foreground transition-colors">
                FAQs
              </Link>
            </div>
          </div>
          <div className="mt-4 text-left text-xs text-muted-foreground">
            © 2024 Factify. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}



