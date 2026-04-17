'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff } from 'lucide-react';

export default function VisionTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Google Cloud Vision API</CardTitle>
        <CardDescription>Configure Vision API for image text extraction</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>API Key <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
          <div className="relative">
            <Input
              type={showPasswords['vision_api_key'] ? 'text' : 'password'}
              value={formData.vision.api_key}
              onChange={(e) => updateField('vision', 'api_key', e.target.value)}
              placeholder="Enter Google Cloud Vision API key"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full"
              onClick={() => togglePasswordVisibility('vision_api_key')}
            >
              {showPasswords['vision_api_key'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Base URL</Label>
          <Input
            value={formData.vision.base_url}
            onChange={(e) => updateField('vision', 'base_url', e.target.value)}
            placeholder="https://vision.googleapis.com/v1/images:annotate"
          />
        </div>
        <Button
          onClick={() => saveConfig('vision')}
          disabled={saving.vision}
          className="w-full"
        >
          {saving.vision ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Vision API Config
        </Button>
      </CardContent>
    </Card>
  );
}

