import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Activity, 
  FileText, 
  Image, 
  Link, 
  CheckCircle, 
  XCircle, 
  Calendar,
  TrendingUp,
  BarChart3,
  Trash2,
  RefreshCw,
  Filter,
  Search,
  AlertCircle,
  Clock,
  Eye
} from 'lucide-react';

interface ActivityItem {
  _id: string;
  type: 'text_detection' | 'image_detection' | 'url_detection';
  content: string;
  result: {
    prediction: 'real' | 'fake';
    confidence: number;
    analysis?: string;
    sources?: string[];
  };
  metadata?: {
    contentType?: string;
    fileSize?: number;
    fileName?: string;
    url?: string;
    processingTime?: number;
  };
  createdAt: string;
}

interface ActivityStats {
  total: number;
  realCount: number;
  fakeCount: number;
  avgConfidence: number;
  recentActivities: number;
  typeBreakdown: Record<string, { count: number; avgConfidence: number }>;
}

export default function ActivityLog() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [error, setError] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedType, setSelectedType] = useState<string>('all');

  const fetchActivities = async (page = 1, type = 'all') => {
    if (!user?.id && !user?._id) return;

    setIsLoading(true);
    setError('');

    try {
      const userId = user.id || user._id;
      const typeParam = type === 'all' ? '' : `&type=${type}`;
      const response = await fetch(`/api/activity?userId=${userId}&page=${page}&limit=10${typeParam}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch activities');
      }

      const data = await response.json();
      setActivities(data.activities || []);
      setCurrentPage(data.pagination.currentPage);
      setTotalPages(data.pagination.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activities');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!user?.id && !user?._id) return;

    setIsLoadingStats(true);

    try {
      const userId = user.id || user._id;
      const response = await fetch(`/api/activity/stats?userId=${userId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch statistics');
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error('Failed to load statistics:', err);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchActivities(1, selectedType);
      fetchStats();
    }
  }, [user, selectedType]);

  const handlePageChange = (page: number) => {
    fetchActivities(page, selectedType);
  };

  const handleTypeFilter = (type: string) => {
    setSelectedType(type);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    fetchActivities(currentPage, selectedType);
    fetchStats();
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'text_detection':
        return <FileText className="h-4 w-4" />;
      case 'image_detection':
        return <Image className="h-4 w-4" />;
      case 'url_detection':
        return <Link className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getActivityTypeLabel = (type: string) => {
    switch (type) {
      case 'text_detection':
        return 'Text Analysis';
      case 'image_detection':
        return 'Image Analysis';
      case 'url_detection':
        return 'URL Analysis';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const truncateContent = (content: string, maxLength = 100) => {
    return content.length > maxLength ? content.substring(0, maxLength) + '...' : content;
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Not Signed In</h2>
          <p className="text-muted-foreground">Please sign in to view your activity log.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Activity Log</h1>
          <p className="text-muted-foreground">Track your detection history and results</p>
        </div>
        <Button onClick={handleRefresh} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Analyses</p>
                <p className="text-2xl font-bold">
                  {isLoadingStats ? '...' : stats?.total || 0}
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Real Content</p>
                <p className="text-2xl font-bold text-success">
                  {isLoadingStats ? '...' : stats?.realCount || 0}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Fake Content</p>
                <p className="text-2xl font-bold text-destructive">
                  {isLoadingStats ? '...' : stats?.fakeCount || 0}
                </p>
              </div>
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Confidence</p>
                <p className="text-2xl font-bold">
                  {isLoadingStats ? '...' : `${stats?.avgConfidence || 0}%`}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedType === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleTypeFilter('all')}
            >
              All Types
            </Button>
            <Button
              variant={selectedType === 'text_detection' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleTypeFilter('text_detection')}
            >
              <FileText className="h-4 w-4 mr-1" />
              Text
            </Button>
            <Button
              variant={selectedType === 'image_detection' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleTypeFilter('image_detection')}
            >
              <Image className="h-4 w-4 mr-1" />
              Image
            </Button>
            <Button
              variant={selectedType === 'url_detection' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleTypeFilter('url_detection')}
            >
              <Link className="h-4 w-4 mr-1" />
              URL
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Activity List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
          <CardDescription>
            Your detection history and results
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2">Loading activities...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <p className="text-destructive">{error}</p>
              <Button onClick={handleRefresh} variant="outline" className="mt-4">
                Try Again
              </Button>
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Activities Yet</h3>
              <p className="text-muted-foreground mb-4">
                Start using Factify to detect fake content and your activity will appear here.
              </p>
              <Button onClick={() => window.location.href = '/detect'}>
                Start Detecting
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div key={activity._id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="p-2 bg-muted rounded-lg">
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">
                            {getActivityTypeLabel(activity.type)}
                          </Badge>
                          <Badge 
                            variant={activity.result.prediction === 'real' ? 'default' : 'destructive'}
                            className={activity.result.prediction === 'real' ? 'bg-success text-success-foreground' : ''}
                          >
                            {activity.result.prediction === 'real' ? (
                              <CheckCircle className="h-3 w-3 mr-1" />
                            ) : (
                              <XCircle className="h-3 w-3 mr-1" />
                            )}
                            {activity.result.prediction.toUpperCase()}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {activity.result.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-sm text-foreground mb-2">
                          {truncateContent(activity.content)}
                        </p>
                        {activity.result.analysis && (
                          <p className="text-xs text-muted-foreground mb-2">
                            {truncateContent(activity.result.analysis, 150)}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(activity.createdAt)}
                          </span>
                          {activity.metadata?.processingTime && (
                            <span>
                              Processed in {activity.metadata.processingTime}ms
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
