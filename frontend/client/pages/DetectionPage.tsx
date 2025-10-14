import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Upload, 
  FileImage, 
  FileVideo, 
  FileText, 
  Link as LinkIcon,
  AlertCircle,
  CheckCircle,
  XCircle,
  Brain,
  Zap,
  Shield,
  Clock
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

interface AnalysisResult {
  prediction: 'authentic' | 'fake' | 'uncertain';
  confidence: number;
  explanation: string;
  details: string[];
  provider?: string;
  rawDetails?: Record<string, boolean>;
  heatmapUrl?: string;
  sampleHeatmaps?: string[];
}

interface MediaInfo {
  source: 'url' | 'upload' | string;
  url?: string;
  title?: string;
  description?: string;
  author?: string;
  durationSec?: number;
  thumbnails?: Array<{ url: string; width?: number; height?: number }>;
  originalName?: string;
  size?: number;
  mimetype?: string;
  filename?: string;
  contentType?: string;
}

export default function DetectionPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('media');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [newsUrl, setNewsUrl] = useState('');
  const [newsText, setNewsText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  // Advanced (MesoNet) options
  const [mesoFrames, setMesoFrames] = useState<number | ''>('');
  const [mesoThreshold, setMesoThreshold] = useState<number | ''>('');
  const [mesoInvert, setMesoInvert] = useState(false);
  const [mesoOutputIndex, setMesoOutputIndex] = useState<number | ''>('');

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setMediaUrl(''); // Clear URL when file is uploaded
      setResult(null);
    }
  };

  const handleMediaUrl = (url: string) => {
    setMediaUrl(url);
    if (url) {
      setUploadedFile(null); // Clear file when URL is entered
      setResult(null);
    }
  };

  const simulateAnalysis = () => {
    setIsAnalyzing(true);
    setProgress(0);
    setResult(null);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsAnalyzing(false);
          
          // Simulate random result for demo
          const predictions: Array<'authentic' | 'fake' | 'uncertain'> = ['authentic', 'fake', 'uncertain'];
          const randomPrediction = predictions[Math.floor(Math.random() * predictions.length)];
          const confidence = Math.floor(Math.random() * 30) + 70; // 70-100%
          
          setResult({
            prediction: randomPrediction,
            confidence,
            explanation: getExplanation(randomPrediction),
            details: getDetails(randomPrediction)
          });
          
          return 100;
        }
        return prev + Math.random() * 20;
      });
    }, 200);
  };

  // Map backend deepfake response to this page's AnalysisResult
  // NOTE: Backend 'confidence' is always the "fakeness score" (0-100)
  // When displaying to users, we invert it for authentic predictions to show "confidence in authenticity"
  const mapDeepfakeToResult = (payload: any): AnalysisResult => {
    const df = payload?.deepfakeAnalysis || {};
    const isFake = !!df.isDeepfake;
    const confidence = typeof df.confidence === 'number' ? Math.round(df.confidence) : 0;
    const detailsList: string[] = [];
    if (df.details) {
      Object.entries(df.details).forEach(([k, v]) => {
        if (v) detailsList.push(k);
      });
    }
    if (!detailsList.length) {
      detailsList.push('No additional manipulation details reported');
    }
    return {
      prediction: isFake ? 'fake' : 'authentic',
      confidence,
      explanation: df.analysis || (isFake ? 'Content likely manipulated' : 'Content likely authentic'),
      details: detailsList,
      provider: df.provider,
      rawDetails: (df.details || {}) as Record<string, boolean>,
      heatmapUrl: df.heatmapUrl || null,
      sampleHeatmaps: df.sampleHeatmaps || [],
    };
  };

  const analyzeUploaded = async () => {
    if (!uploadedFile) return;
    setIsAnalyzing(true);
    setProgress(0);
    setResult(null);
    setError(null);
    try {
  const fd = new FormData();
      const isImage = uploadedFile.type.startsWith('image/');
      const fieldName = isImage ? 'image' : 'video';
      fd.append(fieldName, uploadedFile);
      if (user?.id) fd.append('userId', user.id);
  // Per-request MesoNet overrides (optional)
  if (mesoFrames !== '') fd.append('frames', String(mesoFrames));
  if (mesoThreshold !== '') fd.append('threshold', String(mesoThreshold));
  if (mesoInvert) fd.append('invert', 'true');
  if (mesoOutputIndex !== '') fd.append('outputIndex', String(mesoOutputIndex));

      const url = isImage ? '/api/deepfake/analyze/image' : '/api/deepfake/analyze/video';

      // Optional simple progress simulation while waiting
      const timer = setInterval(() => setProgress((p) => (p >= 95 ? p : p + Math.random() * 10)), 200);
      const res = await fetch(url, { method: 'POST', body: fd });
      clearInterval(timer);
      setProgress(100);

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Analysis failed');
      setResult(mapDeepfakeToResult(data));
      setMediaInfo(data.mediaInfo || null);
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeUrl = async () => {
    if (!mediaUrl) return;
    setIsAnalyzing(true);
    setProgress(0);
    setResult(null);
    setError(null);
    try {
      const timer = setInterval(() => setProgress((p) => (p >= 95 ? p : p + Math.random() * 10)), 200);
      const res = await fetch('/api/deepfake/analyze/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: mediaUrl,
          userId: user?.id,
          // Send in a namespaced object as well as flat keys for flexibility
          meso: {
            frames: mesoFrames === '' ? undefined : Number(mesoFrames),
            threshold: mesoThreshold === '' ? undefined : Number(mesoThreshold),
            invert: mesoInvert,
            outputIndex: mesoOutputIndex === '' ? undefined : Number(mesoOutputIndex)
          },
          frames: mesoFrames === '' ? undefined : Number(mesoFrames),
          threshold: mesoThreshold === '' ? undefined : Number(mesoThreshold),
          invert: mesoInvert,
          outputIndex: mesoOutputIndex === '' ? undefined : Number(mesoOutputIndex)
        })
      });
      clearInterval(timer);
      setProgress(100);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Analysis failed');
      setResult(mapDeepfakeToResult(data));
      setMediaInfo(data.mediaInfo || null);
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getExplanation = (prediction: string): string => {
    switch (prediction) {
      case 'authentic':
        return 'Our AI analysis found consistent patterns, natural lighting, and authentic metadata indicating this content is likely genuine.';
      case 'fake':
        return 'Multiple inconsistencies detected including unnatural facial movements, lighting anomalies, and compression artifacts typical of deepfake generation.';
      case 'uncertain':
        return 'Mixed signals detected. Some indicators suggest authenticity while others raise concerns. Manual review recommended.';
      default:
        return '';
    }
  };

  const getDetails = (prediction: string): string[] => {
    switch (prediction) {
      case 'authentic':
        return [
          'Natural facial expressions and micro-movements',
          'Consistent lighting and shadows',
          'Original metadata present',
          'No compression artifacts detected'
        ];
      case 'fake':
        return [
          'Unnatural eye movements detected',
          'Inconsistent skin texture patterns',
          'Temporal inconsistencies in facial features',
          'Suspicious compression signatures'
        ];
      case 'uncertain':
        return [
          'Mixed facial expression indicators',
          'Partial metadata inconsistencies',
          'Low resolution affects analysis',
          'Additional verification recommended'
        ];
      default:
        return [];
    }
  };

  const getResultIcon = (prediction: string) => {
    switch (prediction) {
      case 'authentic':
        return <CheckCircle className="h-6 w-6 text-success" />;
      case 'fake':
        return <XCircle className="h-6 w-6 text-destructive" />;
      case 'uncertain':
        return <AlertCircle className="h-6 w-6 text-warning" />;
      default:
        return null;
    }
  };

  const getResultColor = (prediction: string) => {
    switch (prediction) {
      case 'authentic':
        return 'success';
      case 'fake':
        return 'destructive';
      case 'uncertain':
        return 'warning';
      default:
        return 'secondary';
    }
  };

  const factorPalette = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
  const factorDefs = [
    { key: 'faceSwap', label: 'Face Swap' },
    { key: 'lipSync', label: 'Lip Sync' },
    { key: 'fullFace', label: 'Full Face' },
    { key: 'audioManipulation', label: 'Audio Manipulation' },
    { key: 'temporalInconsistencies', label: 'Temporal Inconsistencies' },
  ];
  const buildFactorData = () => {
    const raw = result?.rawDetails || {};
    const data = factorDefs
      .map((f) => ({ name: f.label, value: raw[f.key as keyof typeof raw] ? 1 : 0 }))
      .filter((d) => d.value > 0);
    if (!data.length) {
      return [{ name: 'General Authenticity Signals', value: 1 }];
    }
    return data;
  };

  const buildReport = () => {
    if (!result) return null;
    return {
      generatedAt: new Date().toISOString(),
      user: user ? { id: user.id, name: user.name, email: user.email } : null,
      mediaInfo,
      analysis: {
        prediction: result.prediction,
        confidence: result.confidence,
        provider: result.provider,
        explanation: result.explanation,
        details: result.details,
        factors: result.rawDetails || {}
      }
    };
  };

  const openPrintReport = () => {
    const report = buildReport();
    if (!report) return;
    const title = 'Factify Deepfake Analysis Report';
    const factors = Object.entries(report.analysis.factors as Record<string, boolean>)
      .filter(([_, v]) => !!v)
      .map(([k]) => k)
      .join(', ') || 'None flagged';
    const mediaTitle = mediaInfo?.title || mediaInfo?.originalName || 'Media';
    const mediaSource = mediaInfo?.url || '';
    const html = `<!doctype html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${title}</title>
      <style>
        body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;padding:24px;}
        h1{font-size:20px;margin:0 0 12px}
        h2{font-size:16px;margin:16px 0 8px}
        .box{border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:12px 0}
        .muted{color:#64748b}
        .row{display:flex;gap:12px;flex-wrap:wrap}
        .tag{display:inline-block;border:1px solid #e2e8f0;border-radius:999px;padding:2px 8px;margin:2px 4px;font-size:12px}
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      <div class="muted">Generated at ${new Date(report.generatedAt).toLocaleString()}</div>
      <div class="box">
        <h2>Summary</h2>
        <div><strong>Prediction:</strong> ${report.analysis.prediction}</div>
        <div><strong>Confidence:</strong> ${report.analysis.confidence}%</div>
        <div><strong>Provider:</strong> ${report.analysis.provider || 'n/a'}</div>
      </div>
      <div class="box">
        <h2>Media</h2>
        <div><strong>Title/Name:</strong> ${mediaTitle}</div>
        ${mediaSource ? `<div><strong>Source URL:</strong> ${mediaSource}</div>` : ''}
        ${mediaInfo?.mimetype ? `<div><strong>Type:</strong> ${mediaInfo.mimetype}</div>` : ''}
        ${mediaInfo?.size ? `<div><strong>Size:</strong> ${(mediaInfo.size/(1024*1024)).toFixed(2)} MB</div>` : ''}
        ${mediaInfo?.description ? `<div style="margin-top:8px"><strong>Description</strong><div class="muted">${(mediaInfo.description||'').replace(/</g,'&lt;')}</div></div>` : ''}
      </div>
      <div class="box">
        <h2>Explanation</h2>
        <div class="muted">${(report.analysis.explanation||'').replace(/</g,'&lt;')}</div>
      </div>
      <div class="box">
        <h2>Detection Details</h2>
        <div class="row">${(report.analysis.details||[]).map((d: string)=>`<span class="tag">${d.replace(/</g,'&lt;')}</span>`).join('')}</div>
      </div>
      <div class="box">
        <h2>Factors</h2>
        <div class="muted">${factors}</div>
      </div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script>
    </body></html>`;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  const downloadJsonReport = () => {
    const report = buildReport();
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const base = (mediaInfo?.title || mediaInfo?.originalName || 'factify-report').replace(/[^a-z0-9-_]+/gi,'_');
    a.download = `${base}-${Date.now()}.json`;
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareResults = async () => {
    if (!result) return;
    const summary = `Factify Deepfake Analysis\nPrediction: ${result.prediction}\nConfidence: ${result.confidence}%\nProvider: ${result.provider || 'n/a'}${mediaInfo?.url ? `\nSource: ${mediaInfo.url}`:''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Factify Deepfake Analysis', text: summary, url: mediaInfo?.url || undefined });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(summary);
      alert('Analysis summary copied to clipboard.');
    } catch {
      alert('Sharing not supported.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            AI Detection Tool
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload images, videos, or analyze news articles to detect deepfakes and misinformation
          </p>
        </div>

        {/* Detection Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="media" className="flex items-center gap-2">
              <FileImage className="h-4 w-4" />
              Image/Video Check
            </TabsTrigger>
            <TabsTrigger value="news" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              News Article Check
            </TabsTrigger>
          </TabsList>

          {/* Media Upload Tab */}
          <TabsContent value="media" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Media File
                </CardTitle>
                <CardDescription>
                  Upload an image or video file to check for deepfake manipulation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* File Upload Section */}
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors">
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex gap-4">
                      <FileImage className="h-12 w-12 text-muted-foreground" />
                      <FileVideo className="h-12 w-12 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-lg font-medium">Drop files here or click to upload</p>
                      <p className="text-sm text-muted-foreground">
                        Supports JPG, PNG, MP4, AVI, MOV (Max 50MB)
                      </p>
                    </div>
                    <Input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      className="w-64"
                    />
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <Separator />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                      Or enter media URL
                    </span>
                  </div>
                </div>

                {/* Advanced: MesoNet Options */}
                <div className="rounded-lg border p-4 space-y-3">
                  <div className="text-sm font-medium">Advanced (MesoNet)</div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <Label htmlFor="meso-frames">Frames (video)</Label>
                      <Input id="meso-frames" type="number" min={1} placeholder="e.g. 16" value={mesoFrames as any}
                        onChange={(e)=> setMesoFrames(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value||'0',10)))} />
                    </div>
                    <div>
                      <Label htmlFor="meso-threshold">Threshold (0-1)</Label>
                      <Input id="meso-threshold" type="number" step="0.01" min={0} max={1} placeholder="e.g. 0.5" value={mesoThreshold as any}
                        onChange={(e)=> setMesoThreshold(e.target.value === '' ? '' : Math.min(1, Math.max(0, parseFloat(e.target.value||'0'))))} />
                    </div>
                    <div>
                      <Label htmlFor="meso-output-index">Output Index</Label>
                      <Input id="meso-output-index" type="number" min={0} placeholder="e.g. 1" value={mesoOutputIndex as any}
                        onChange={(e)=> setMesoOutputIndex(e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value||'0',10)))} />
                    </div>
                    <div className="flex items-end gap-2">
                      <input id="meso-invert" type="checkbox" checked={mesoInvert} onChange={(e)=> setMesoInvert(e.target.checked)} />
                      <Label htmlFor="meso-invert">Invert probability</Label>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Leave blank to use defaults from server env. Use invert if your weights output probability of real instead of fake.</p>
                </div>

                {/* URL Input Section */}
                <div className="space-y-4">
                  <Label htmlFor="media-url">Image or Video URL</Label>
                  <div className="flex space-x-2">
                    <div className="relative flex-1">
                      <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="media-url"
                        placeholder="https://example.com/image.jpg or video.mp4"
                        value={mediaUrl}
                        onChange={(e) => handleMediaUrl(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Button
                      onClick={analyzeUrl}
                      disabled={!mediaUrl || isAnalyzing}
                      variant="outline"
                    >
                      {isAnalyzing ? (
                        <>
                          <Brain className="mr-2 h-4 w-4 animate-pulse" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          Analyze URL
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Supported: Direct links to JPG, PNG, GIF, MP4, MOV, AVI files, and YouTube video URLs
                  </p>
                </div>

                {(uploadedFile || mediaUrl) && (
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      {uploadedFile ? (
                        <>
                          {uploadedFile.type.startsWith('image/') ? (
                            <FileImage className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <FileVideo className="h-5 w-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className="font-medium">{uploadedFile.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <LinkIcon className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">Media URL</p>
                            <p className="text-sm text-muted-foreground truncate max-w-xs">
                              {mediaUrl}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                    <Button onClick={uploadedFile ? analyzeUploaded : analyzeUrl} disabled={isAnalyzing}>
                      {isAnalyzing ? (
                        <>
                          <Brain className="mr-2 h-4 w-4 animate-pulse" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          Analyze
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* News Article Tab */}
          <TabsContent value="news" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <LinkIcon className="h-5 w-5" />
                    Article URL
                  </CardTitle>
                  <CardDescription>
                    Paste the URL of a news article to verify
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Label htmlFor="news-url">Article URL</Label>
                  <Input
                    id="news-url"
                    placeholder="https://example.com/news-article"
                    value={newsUrl}
                    onChange={(e) => setNewsUrl(e.target.value)}
                  />
                  <Button 
                    onClick={simulateAnalysis} 
                    disabled={!newsUrl || isAnalyzing}
                    className="w-full"
                  >
                    {isAnalyzing ? (
                      <>
                        <Brain className="mr-2 h-4 w-4 animate-pulse" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-2 h-4 w-4" />
                        Verify Article
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Article Text
                  </CardTitle>
                  <CardDescription>
                    Or paste the article content directly
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Label htmlFor="news-text">Article Content</Label>
                  <Textarea
                    id="news-text"
                    placeholder="Paste the article content here..."
                    value={newsText}
                    onChange={(e) => setNewsText(e.target.value)}
                    rows={6}
                  />
                  <Button 
                    onClick={simulateAnalysis} 
                    disabled={!newsText || isAnalyzing}
                    className="w-full"
                  >
                    {isAnalyzing ? (
                      <>
                        <Brain className="mr-2 h-4 w-4 animate-pulse" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-2 h-4 w-4" />
                        Analyze Text
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md max-w-4xl mx-auto">
            <p className="text-sm text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </p>
          </div>
        )}

        {/* Analysis Progress */}
        {isAnalyzing && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 animate-pulse" />
                AI Analysis in Progress
              </CardTitle>
              <CardDescription>
                Our AI models are analyzing your content for authenticity markers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progress} className="w-full" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Processing...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>Estimated time: {Math.max(1, Math.round((100 - progress) * 0.05))}s</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span>Secure processing</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Analysis Results */}
        {result && (
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getResultIcon(result.prediction)}
                Analysis Complete
              </CardTitle>
              <CardDescription>
                Results from our AI detection system
                {result.provider === 'mesonet' && (
                  <span className="ml-2 inline-flex items-center text-xs text-muted-foreground">
                    Powered by MesoNet
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Media Info */}
              {mediaInfo && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Media Information</h4>
                  {mediaInfo.title && (
                    <p className="text-foreground font-medium">{mediaInfo.title}</p>
                  )}
                  {mediaInfo.description && (
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">{mediaInfo.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {mediaInfo.author && <span>By {mediaInfo.author}</span>}
                    {typeof mediaInfo.durationSec === 'number' && mediaInfo.durationSec > 0 && (
                      <span>Duration: {Math.floor(mediaInfo.durationSec / 60)}m {mediaInfo.durationSec % 60}s</span>
                    )}
                    {mediaInfo.originalName && <span>File: {mediaInfo.originalName}</span>}
                    {mediaInfo.mimetype && <span>Type: {mediaInfo.mimetype}</span>}
                    {mediaInfo.size && <span>Size: {(mediaInfo.size / (1024 * 1024)).toFixed(2)} MB</span>}
                    {mediaInfo.url && (
                      <a className="underline" href={mediaInfo.url} target="_blank" rel="noreferrer">Open source</a>
                    )}
                  </div>
                </div>
              )}

              {/* Result Summary */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
                <div className="flex items-center gap-3">
                  {getResultIcon(result.prediction)}
                  <div>
                    <h3 className="font-semibold text-lg capitalize">
                      {result.prediction === 'authentic' ? 'Likely Authentic' : 
                       result.prediction === 'fake' ? 'Likely Fake' : 'Uncertain'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Confidence: {result.prediction === 'fake' ? result.confidence : (100 - result.confidence)}%
                    </p>
                  </div>
                </div>
                <Badge variant={getResultColor(result.prediction) as any} className="text-sm">
                  {result.prediction === 'fake' ? result.confidence : (100 - result.confidence)}% Confidence
                </Badge>
              </div>

              {/* Explanation */}
              <div className="space-y-3">
                <h4 className="font-semibold">Explanation</h4>
                <p className="text-muted-foreground">{result.explanation}</p>
              </div>

              {/* Grad-CAM Heatmap */}
              {result.heatmapUrl && (
                <div className="space-y-3">
                  <h4 className="font-semibold">🔥 AI Attention Heatmap</h4>
                  <p className="text-sm text-muted-foreground">
                    Red areas show regions where the AI model detected suspicious patterns. 
                    This visualization helps explain the model's decision-making process.
                  </p>
                  <div className="border rounded-lg overflow-hidden bg-gray-50 p-4">
                    <img 
                      src={result.heatmapUrl} 
                      alt="Grad-CAM Heatmap showing AI attention regions" 
                      className="w-full h-auto max-w-lg mx-auto block rounded-lg shadow-sm"
                      style={{ maxHeight: '400px', objectFit: 'contain' }}
                    />
                  </div>
                </div>
              )}

              {/* Sample Heatmaps for Video */}
              {result.sampleHeatmaps && result.sampleHeatmaps.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold">🎬 Video Frame Heatmaps</h4>
                  <p className="text-sm text-muted-foreground">
                    Heatmaps from key video frames showing AI attention patterns across time.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {result.sampleHeatmaps.map((url: string, index: number) => (
                      <div key={index} className="border rounded-lg overflow-hidden bg-gray-50">
                        <img 
                          src={url} 
                          alt={`Frame ${index + 1} Heatmap`} 
                          className="w-full h-auto"
                          style={{ maxHeight: '250px', objectFit: 'contain' }}
                        />
                        <div className="p-3 bg-white border-t">
                          <div className="text-sm font-medium text-center">Frame {index + 1}</div>
                          <div className="text-xs text-muted-foreground text-center">AI Attention Map</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Detailed Analysis */}
              <div className="space-y-3">
                <h4 className="font-semibold">Detection Details</h4>
                <ul className="space-y-2">
                  {result.details.map((detail, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-muted-foreground">{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Factors Pie Chart */}
              <div className="space-y-3">
                <h4 className="font-semibold">Factors Influencing Detection</h4>
                <div className="w-full h-[260px]">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie dataKey="value" isAnimationActive data={buildFactorData()} cx="50%" cy="50%" outerRadius={90} label={(d) => d.name}>
                        {buildFactorData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={factorPalette[index % factorPalette.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-muted-foreground">This chart summarizes the manipulation signals detected for this media.</p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => {
                  setResult(null);
                  setUploadedFile(null);
                  setMediaUrl('');
                  setNewsUrl('');
                  setNewsText('');
                  setMediaInfo(null);
                }}>
                  Analyze Another
                </Button>
                <Button variant="outline" onClick={openPrintReport}>
                  Download Report (PDF)
                </Button>
                <Button variant="outline" onClick={downloadJsonReport}>
                  Download JSON
                </Button>
                <Button variant="outline" onClick={shareResults}>
                  Share Results
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
