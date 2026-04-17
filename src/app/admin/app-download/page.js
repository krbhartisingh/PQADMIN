'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, ExternalLink, Info, Copy, CheckCircle2, XCircle, Loader2, Upload, Trash2, FileUp } from 'lucide-react';

export default function AppDownloadPage() {
  const [apkInfo, setApkInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [testingDownload, setTestingDownload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchApkInfo();
  }, []);

  const fetchApkInfo = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/download/info');
      const data = await response.json();
      setApkInfo(data);
    } catch (error) {
      console.error('Error fetching APK info:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const testDownload = async () => {
    setTestingDownload(true);
    try {
      const response = await fetch('/api/download/apk', { method: 'HEAD' });
      if (response.ok) {
        alert('✅ APK is accessible and ready for download!');
      } else {
        alert('❌ APK is not accessible. Please check the setup.');
      }
    } catch (error) {
      alert('❌ Error testing download: ' + error.message);
    } finally {
      setTestingDownload(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.apk')) {
        alert('❌ Please select a valid APK file');
        return;
      }
      if (file.size > 100 * 1024 * 1024) {
        alert('❌ File size must be under 100MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('❌ Please select an APK file first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('apk', selectedFile);
      formData.append('fileName', 'padhaq.apk');

      const response = await fetch('/api/upload/apk', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ APK uploaded successfully!');
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        // Refresh APK info
        await fetchApkInfo();
      } else {
        alert('❌ Upload failed: ' + data.message);
      }
    } catch (error) {
      alert('❌ Error uploading APK: ' + error.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async () => {
    if (!confirm('⚠️ Are you sure you want to delete the current APK file?')) {
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch('/api/upload/apk?fileName=padhaq.apk', {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        alert('✅ APK deleted successfully!');
        await fetchApkInfo();
      } else {
        alert('❌ Delete failed: ' + data.message);
      }
    } catch (error) {
      alert('❌ Error deleting APK: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const downloadUrl = apkInfo?.data?.download_url || '';
  const isConfigured = apkInfo?.data?.hosting_type !== 'not_configured';

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">APK Download Management</h1>
        <p className="text-muted-foreground mt-2">
          Manage your Android APK download link for Razorpay and other payment gateway verifications
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload APK File
              </CardTitle>
              <CardDescription>
                Upload your Android APK file for download and Razorpay verification
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="apk-file">Select APK File</Label>
                <div className="flex gap-2">
                  <Input
                    id="apk-file"
                    ref={fileInputRef}
                    type="file"
                    accept=".apk"
                    onChange={handleFileSelect}
                    disabled={uploading}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleUpload}
                    disabled={!selectedFile || uploading}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <FileUp className="mr-2 h-4 w-4" />
                        Upload
                      </>
                    )}
                  </Button>
                </div>
                {selectedFile && (
                  <p className="text-sm text-muted-foreground">
                    Selected: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Maximum file size: 100MB. Only .apk files are allowed.
                </p>
              </div>

              {uploading && (
                <div className="space-y-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-sm text-center text-muted-foreground">
                    Uploading... {uploadProgress}%
                  </p>
                </div>
              )}

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> Upload a signed, production-ready APK file. 
                  The file will be saved as <code className="bg-muted px-1 py-0.5 rounded">padhaq.apk</code> 
                  and will replace any existing APK.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {isConfigured ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500" />
                )}
                APK Download Status
              </CardTitle>
              <CardDescription>
                {isConfigured
                  ? 'Your APK download is configured and ready'
                  : 'APK download is not configured yet'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isConfigured ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label className="text-sm font-medium">Hosting Type</Label>
                      <p className="text-sm text-muted-foreground capitalize">
                        {apkInfo?.data?.hosting_type}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">App Version</Label>
                      <p className="text-sm text-muted-foreground">
                        {apkInfo?.data?.version} (Code: {apkInfo?.data?.version_code})
                      </p>
                    </div>
                    {apkInfo?.data?.file_size_mb && (
                      <div>
                        <Label className="text-sm font-medium">File Size</Label>
                        <p className="text-sm text-muted-foreground">
                          {apkInfo?.data?.file_size_mb} MB
                        </p>
                      </div>
                    )}
                    {apkInfo?.data?.file_name && (
                      <div>
                        <Label className="text-sm font-medium">File Name</Label>
                        <p className="text-sm text-muted-foreground">
                          {apkInfo?.data?.file_name}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Download URL (for Razorpay)</Label>
                    <div className="flex gap-2">
                      <Input value={downloadUrl} readOnly className="font-mono text-sm" />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => copyToClipboard(downloadUrl)}
                      >
                        {copied ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Use this URL when submitting to Razorpay or other payment gateways
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button onClick={testDownload} disabled={testingDownload}>
                      {testingDownload ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Info className="mr-2 h-4 w-4" />
                      )}
                      Test Download
                    </Button>
                    <Button variant="outline" asChild>
                      <a href="/api/download/apk" target="_blank" rel="noopener noreferrer">
                        <Download className="mr-2 h-4 w-4" />
                        Download APK
                      </a>
                    </Button>
                    <Button variant="outline" onClick={fetchApkInfo}>
                      Refresh Info
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={handleDelete}
                      disabled={deleting}
                    >
                      {deleting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      Delete APK
                    </Button>
                  </div>
                </>
              ) : (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    APK not configured. Please follow the setup instructions below.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Setup Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Setup Instructions</CardTitle>
              <CardDescription>
                Choose one of the following methods to set up your APK download
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="local" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="local">Local Hosting</TabsTrigger>
                  <TabsTrigger value="external">External URL</TabsTrigger>
                </TabsList>

                <TabsContent value="local" className="space-y-4">
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Recommended for Razorpay verification</strong>
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <h4 className="font-semibold">Step 1: Upload APK File</h4>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                      <li>Copy your signed APK file to: <code className="bg-muted px-1 py-0.5 rounded">public/downloads/padhaq.apk</code></li>
                      <li>Ensure the file is production-ready and signed</li>
                      <li>File should be under 50MB for optimal performance</li>
                    </ol>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-semibold">Step 2: Test Download</h4>
                    <p className="text-sm text-muted-foreground">
                      Click the "Test Download" button above to verify the APK is accessible
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-semibold">Step 3: Submit to Razorpay</h4>
                    <p className="text-sm text-muted-foreground">
                      Copy the download URL and submit it to Razorpay for verification
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="external" className="space-y-4">
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Use this if you host your APK on Google Drive, Firebase Storage, or CDN
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <h4 className="font-semibold">Step 1: Upload to External Service</h4>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                      <li>Upload your APK to Google Drive, Firebase Storage, or any CDN</li>
                      <li>Make the file publicly accessible</li>
                      <li>Get the direct download URL</li>
                    </ol>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-semibold">Step 2: Configure in App Settings</h4>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                      <li>Go to: <strong>Admin → Configs → App Settings</strong></li>
                      <li>Add field: <code className="bg-muted px-1 py-0.5 rounded">apk_download_url</code></li>
                      <li>Set value to your external download URL</li>
                      <li>Save the configuration</li>
                    </ol>
                  </div>

                  <Button variant="outline" asChild>
                    <a href="/admin/configs">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Go to App Settings
                    </a>
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Razorpay Submission Info */}
          <Card>
            <CardHeader>
              <CardTitle>Razorpay Submission Information</CardTitle>
              <CardDescription>
                Information you'll need when submitting to Razorpay
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-sm font-medium">App Name</Label>
                  <p className="text-sm text-muted-foreground">{apkInfo?.data?.app_name}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Package Name</Label>
                  <p className="text-sm text-muted-foreground font-mono">
                    {apkInfo?.data?.package_name}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">App Version</Label>
                  <p className="text-sm text-muted-foreground">{apkInfo?.data?.version}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Download URL</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground truncate">{downloadUrl}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(downloadUrl)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>

              {apkInfo?.data?.play_store_url && (
                <div>
                  <Label className="text-sm font-medium">Play Store URL (Optional)</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-muted-foreground truncate">
                      {apkInfo?.data?.play_store_url}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(apkInfo?.data?.play_store_url)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> Make sure your APK has Razorpay SDK integrated and
                  the payment flow is working before submitting for verification.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Documentation */}
          <Card>
            <CardHeader>
              <CardTitle>Documentation</CardTitle>
              <CardDescription>
                Detailed guides and troubleshooting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                For detailed setup instructions, troubleshooting, and best practices, check:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                <li>
                  <code className="bg-muted px-1 py-0.5 rounded">RAZORPAY_APK_SETUP.md</code> -
                  Complete Razorpay submission guide
                </li>
                <li>
                  <code className="bg-muted px-1 py-0.5 rounded">
                    public/downloads/README.md
                  </code>{' '}
                  - APK hosting instructions
                </li>
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

