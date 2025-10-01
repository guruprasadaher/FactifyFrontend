import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  User, 
  Mail, 
  Calendar,
  Shield,
  Edit3,
  Save,
  X,
  Camera,
  Settings,
  Activity,
  CheckCircle,
  AlertCircle,
  BookOpen,
  PenTool,
  Eye,
  Heart,
  MessageCircle,
  Clock
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    avatar: user?.avatar || ''
  });
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);
  const [userBlogPosts, setUserBlogPosts] = useState<any[]>([]);
  const [blogLoading, setBlogLoading] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [prefs, setPrefs] = useState({
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    marketingEmails: user?.preferences?.marketingEmails ?? false,
  });
  const [prefsSaving, setPrefsSaving] = useState(false);

  // Reset form data when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        avatar: user.avatar || ''
      });
      fetchUserBlogPosts();
    }
  }, [user]);

  // Fetch user's blog posts
  const fetchUserBlogPosts = async () => {
    if (!user?.id) return;
    
    setBlogLoading(true);
    try {
      const response = await fetch(`/api/users/${user.id}/blog?limit=5`);
      if (response.ok) {
        const data = await response.json();
        setUserBlogPosts(data.posts || []);
      }
    } catch (error) {
      console.error('Error fetching user blog posts:', error);
    } finally {
      setBlogLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user?.id,
          name: formData.name,
          email: formData.email,
          avatar: formData.avatar
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Update user context with new data
        setUser({
          ...user!,
          name: formData.name,
          email: formData.email,
          avatar: formData.avatar
        });
        
        // Update localStorage
        const userData = JSON.parse(localStorage.getItem('factify_user') || '{}');
        const updatedUserData = {
          ...userData,
          name: formData.name,
          email: formData.email,
          avatar: formData.avatar
        };
        localStorage.setItem('factify_user', JSON.stringify(updatedUserData));
        
        setIsEditing(false);
        console.log('Profile updated successfully');
      } else {
        setErrors({ api: data.error || 'Failed to update profile' });
      }
    } catch (error) {
      setErrors({ api: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    // Reset form data to original user data
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      avatar: user?.avatar || ''
    });
    setErrors({});
    setIsEditing(false);
  };

  const handleChangePassword = async () => {
    setErrors({});
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setErrors({ api: 'Please fill all password fields' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setErrors({ api: 'New password must be at least 6 characters' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setErrors({ api: 'New passwords do not match' });
      return;
    }
    setPasswordLoading(true);
    try {
      const resp = await fetch('/api/users/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id, currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to change password');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setShowSecurity(false);
    } catch (e: any) {
      setErrors({ api: e.message || 'Failed to change password' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSavePreferences = async () => {
    setPrefsSaving(true);
    try {
      const resp = await fetch('/api/users/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id, preferences: prefs })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to save preferences');
      // update user context/local
      const updated = { ...user!, preferences: data.preferences } as any;
      setUser(updated);
      const userData = JSON.parse(localStorage.getItem('factify_user') || '{}');
      localStorage.setItem('factify_user', JSON.stringify({ ...userData, preferences: data.preferences }));
      setShowPreferences(false);
    } catch (e: any) {
      setErrors({ api: e.message || 'Failed to save preferences' });
    } finally {
      setPrefsSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatJoinDate = (dateString?: string) => {
    if (!dateString) return 'Recently';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Recently';
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Not Signed In</h2>
          <p className="text-muted-foreground">Please sign in to view your profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Profile Settings</h1>
        <p className="text-muted-foreground">Manage your account information and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>
                    Update your personal details and contact information
                  </CardDescription>
                </div>
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit3 className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancel}
                      disabled={isLoading}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={isLoading || avatarUploading}
                    >
                      {isLoading ? (
                        <>
                          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Section */}
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={formData.avatar} alt={formData.name} />
                  <AvatarFallback className="text-lg">
                    {getInitials(formData.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{formData.name}</h3>
                  <p className="text-muted-foreground">{formData.email}</p>
                  {isEditing && (
                    <div className="mt-2 flex items-center gap-2">
                      <label className="inline-flex items-center">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setAvatarUploadError(null);
                            setAvatarUploading(true);
                            try {
                              const fd = new FormData();
                              fd.append('file', file);
                              if (user?.id) fd.append('userId', user.id);
                              const resp = await fetch('/api/files/upload/image', {
                                method: 'POST',
                                body: fd,
                              });
                              const data = await resp.json();
                              if (!resp.ok) {
                                throw new Error(data?.error || 'Failed to upload avatar');
                              }
                              setFormData(prev => ({ ...prev, avatar: data.file?.url || '' }));
                            } catch (err: any) {
                              setAvatarUploadError(err.message || 'Avatar upload failed');
                            } finally {
                              setAvatarUploading(false);
                              e.currentTarget.value = '';
                            }
                          }}
                        />
                        <Button asChild variant="ghost" size="sm" disabled={avatarUploading}>
                          <span>
                            <Camera className="h-4 w-4 mr-2" />
                            {avatarUploading ? 'Uploading...' : 'Change Photo'}
                          </span>
                        </Button>
                      </label>
                      {formData.avatar && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setFormData(prev => ({ ...prev, avatar: '' }))}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      )}
                    </div>
                  )}
                  {avatarUploadError && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {avatarUploadError}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className={!isEditing ? "bg-muted" : ""}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className={!isEditing ? "bg-muted" : ""}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* API Error Display */}
              {errors.api && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                  <p className="text-sm text-destructive flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    {errors.api}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Account Info Sidebar */}
        <div className="space-y-6">
          {/* Account Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Account Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="default" className="bg-success text-success-foreground">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Role</span>
                <Badge variant="secondary">
                  {user.role === 'admin' ? 'Administrator' : 'User'}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Email Verified</span>
                {user.emailVerified ? (
                  <Badge variant="default" className="bg-success text-success-foreground">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="secondary">Unverified</Badge>
                )}
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {formatJoinDate((user as any).createdAt)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span>Email verified</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => window.location.href = '/activity'}
              >
                <Activity className="h-4 w-4 mr-2" />
                Activity Log
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => { setShowSecurity((s) => !s); setShowPreferences(false); }}>
                <Shield className="h-4 w-4 mr-2" />
                Security Settings
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => { setShowPreferences((s) => !s); setShowSecurity(false); }}>
                <Settings className="h-4 w-4 mr-2" />
                Preferences
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* User's Blog Posts */}
        <div className="lg:col-span-3">
          {/* Security Section */}
          {showSecurity && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security
                </CardTitle>
                <CardDescription>Update your password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                    <Input id="confirmNewPassword" type="password" value={passwordForm.confirmNewPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmNewPassword: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleChangePassword} disabled={passwordLoading}>
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </Button>
                  <Button variant="outline" onClick={() => { setPasswordForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' }); setShowSecurity(false); }}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Preferences Section */}
          {showPreferences && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Preferences
                </CardTitle>
                <CardDescription>Manage your notification preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Email Notifications</div>
                    <div className="text-sm text-muted-foreground">Receive important updates via email</div>
                  </div>
                  <Switch checked={prefs.emailNotifications} onCheckedChange={(v) => setPrefs((p) => ({ ...p, emailNotifications: !!v }))} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Marketing Emails</div>
                    <div className="text-sm text-muted-foreground">Get product news and offers</div>
                  </div>
                  <Switch checked={prefs.marketingEmails} onCheckedChange={(v) => setPrefs((p) => ({ ...p, marketingEmails: !!v }))} />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSavePreferences} disabled={prefsSaving}>
                    {prefsSaving ? 'Saving...' : 'Save Preferences'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowPreferences(false)}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    My Blog Posts
                  </CardTitle>
                  <CardDescription>
                    Your recent blog posts and contributions
                  </CardDescription>
                </div>
                <Button asChild>
                  <Link to="/blog/new">
                    <PenTool className="h-4 w-4 mr-2" />
                    Write New Post
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {blogLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : userBlogPosts.length > 0 ? (
                <div className="space-y-4">
                  {userBlogPosts.map((post) => (
                    <div key={post.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {post.category}
                            </Badge>
                            {post.featured && (
                              <Badge variant="default" className="text-xs">
                                Featured
                              </Badge>
                            )}
                          </div>
                          <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                            <Link 
                              to={`/blog/${post.slug || post.id}`}
                              className="hover:text-primary transition-colors"
                            >
                              {post.title}
                            </Link>
                          </h3>
                          <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                            {post.excerpt}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              <span>{new Date(post.publishedAt).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>{post.readTime} min read</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              <span>{post.views || 0} views</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Heart className="h-3 w-3" />
                              <span>{post.likes || 0}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <MessageCircle className="h-3 w-3" />
                              <span>{post.comments?.length || 0}</span>
                            </div>
                          </div>
                        </div>
                        <div className="ml-4">
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/blog/${post.id}/edit`}>
                              <Edit3 className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="text-center pt-4">
                    <Button variant="outline" asChild>
                      <Link to="/blog">View All Posts</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No blog posts yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Share your insights and knowledge with the community
                  </p>
                  <Button asChild>
                    <Link to="/blog/new">
                      <PenTool className="h-4 w-4 mr-2" />
                      Write Your First Post
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
