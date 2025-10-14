import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Layout from "./components/Layout";
import AuthLayout from "./components/AuthLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Index from "./pages/Index";
import DetectionPage from "./pages/DetectionPage";
import About from "./pages/About";
import FAQs from "./pages/FAQs";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import CreateBlogPost from "./pages/CreateBlogPost";
import Profile from "./pages/Profile";
import ActivityLog from "./pages/ActivityLog";
import NotFound from "./pages/NotFound";
import DeepfakeDetect from "./pages/DeepfakeDetect";
import FactifyComplete from "./pages/FactifyComplete";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="system">
      <AuthProvider>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Authentication routes - use AuthLayout */}
            <Route path="/login" element={
              <AuthLayout>
                <Login />
              </AuthLayout>
            } />
            <Route path="/signup" element={
              <AuthLayout>
                <Signup />
              </AuthLayout>
            } />
            
            {/* Main application routes - use Layout with protection */}
            <Route path="/" element={
              <Layout>
                <ProtectedRoute>
                  <Index />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/analysis" element={
              <Layout>
                <ProtectedRoute>
                  <FactifyComplete />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/about" element={
              <Layout>
                <ProtectedRoute>
                  <About />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/faqs" element={
              <Layout>
                <ProtectedRoute>
                  <FAQs />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/contact" element={
              <Layout>
                <ProtectedRoute>
                  <Contact />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/blog" element={
              <Layout>
                <ProtectedRoute>
                  <Blog />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/blog/:id" element={
              <Layout>
                <ProtectedRoute>
                  <BlogPost />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/blog/:id/edit" element={
              <Layout>
                <ProtectedRoute>
                  <CreateBlogPost />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/blog/new" element={
              <Layout>
                <ProtectedRoute>
                  <CreateBlogPost />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/profile" element={
              <Layout>
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="/activity" element={
              <Layout>
                <ProtectedRoute>
                  <ActivityLog />
                </ProtectedRoute>
              </Layout>
            } />
            <Route path="*" element={
              <Layout>
                <NotFound />
              </Layout>
            } />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);