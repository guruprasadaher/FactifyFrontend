import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, CheckCircle, Upload } from 'lucide-react';

type AnalyzeResult = {
  success?: boolean;
  message?: string;
  file?: {
    filename: string;
    originalName: string;
    size: number;
    mimetype: string;
  };
  deepfakeAnalysis?: {
    isDeepfake: boolean;
    confidence: number; // 0..100
    provider: string;
    analysis: string;
    details?: Record<string, any>;
    processingTime: number;
  };
  recommendation?: string;
  error?: string;
  details?: string;
};

export default function DeepfakeDetect() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!file) {
      setError('Please select an image or video file.');
      return;
    }
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      setError('Unsupported file type. Choose image or video.');
      return;
    }
  const fd = new FormData();
  const fieldName = isImage ? 'image' : 'video';
  fd.append(fieldName, file);
    setLoading(true);
    try {
      const url = isImage ? '/api/deepfake/analyze/image' : '/api/deepfake/analyze/video';
      const res = await fetch(url, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Analysis failed');
      setResult(data);
    } catch (e: any) {
      setError(e.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Deepfake Detection</CardTitle>
          <CardDescription>Upload an image or video to analyze using the configured provider.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file">Media file</Label>
              <Input
                id="file"
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/x-matroska,video/webm,video/avi"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <p className="text-xs text-muted-foreground">Max ~200MB. Supported: JPG, PNG, WEBP, MP4, MOV, MKV, WEBM, AVI.</p>
            </div>
            <Button type="submit" disabled={loading || !file}>
              {loading ? 'Analyzing…' : (
                <span className="inline-flex items-center"><Upload className="h-4 w-4 mr-2" />Analyze</span>
              )}
            </Button>
          </form>

          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {error}
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-3">
              <Separator />
              <div className="text-xs text-muted-foreground">{result.deepfakeAnalysis?.provider === 'mesonet' ? 'Powered by MesoNet' : `Provider: ${result.deepfakeAnalysis?.provider || 'unknown'}`}</div>
              <div className="flex items-center gap-2">
                {result.deepfakeAnalysis?.isDeepfake ? (
                  <span className="inline-flex items-center text-red-600"><AlertCircle className="h-4 w-4 mr-1" /> Fake</span>
                ) : (
                  <span className="inline-flex items-center text-green-600"><CheckCircle className="h-4 w-4 mr-1" /> Real</span>
                )}
                <span className="text-sm text-muted-foreground">Provider: {result.deepfakeAnalysis?.provider}</span>
              </div>
              <div>
                <div className="font-medium">
                  Confidence: {
                    result.deepfakeAnalysis?.isDeepfake 
                      ? (result.deepfakeAnalysis?.confidence ?? 0)
                      : (100 - (result.deepfakeAnalysis?.confidence ?? 0))
                  }%
                </div>
                <div className="text-sm text-muted-foreground">Time: {result.deepfakeAnalysis?.processingTime ?? 0} ms</div>
              </div>
              <div className="text-sm">{result.deepfakeAnalysis?.analysis}</div>
              
              {/* Heatmap Display */}
              {result.deepfakeAnalysis?.heatmapUrl && (
                <div className="space-y-2">
                  <div className="font-medium text-sm">🔥 Grad-CAM Heatmap</div>
                  <div className="text-xs text-muted-foreground">Red areas show regions the AI focused on when making its decision</div>
                  <div className="border rounded-lg overflow-hidden">
                    <img 
                      src={result.deepfakeAnalysis.heatmapUrl} 
                      alt="Grad-CAM Heatmap" 
                      className="w-full h-auto max-w-md mx-auto block"
                      style={{ maxHeight: '300px', objectFit: 'contain' }}
                    />
                  </div>
                </div>
              )}
              
              {/* Sample Heatmaps for Video */}
              {result.deepfakeAnalysis?.sampleHeatmaps && result.deepfakeAnalysis.sampleHeatmaps.length > 0 && (
                <div className="space-y-2">
                  <div className="font-medium text-sm">🔥 Sample Frame Heatmaps</div>
                  <div className="text-xs text-muted-foreground">Heatmaps from key video frames</div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {result.deepfakeAnalysis.sampleHeatmaps.map((url: string, index: number) => (
                      <div key={index} className="border rounded-lg overflow-hidden">
                        <img 
                          src={url} 
                          alt={`Frame ${index + 1} Heatmap`} 
                          className="w-full h-auto"
                          style={{ maxHeight: '200px', objectFit: 'contain' }}
                        />
                        <div className="p-2 bg-gray-50 text-xs text-center">Frame {index + 1}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {result.recommendation && (
                <div className="text-sm text-muted-foreground">{result.recommendation}</div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
