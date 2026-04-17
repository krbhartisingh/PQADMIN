'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save } from 'lucide-react';

export default function FirebaseClientTab({ formData, updateField, saveConfig, saving }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Firebase Client Configuration</CardTitle>
        <CardDescription>Public Firebase config (sent to mobile app)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>API Key</Label>
            <Input
              value={formData.firebase_client.api_key}
              onChange={(e) => updateField('firebase_client', 'api_key', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Auth Domain</Label>
            <Input
              value={formData.firebase_client.auth_domain}
              onChange={(e) => updateField('firebase_client', 'auth_domain', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Project ID</Label>
            <Input
              value={formData.firebase_client.project_id}
              onChange={(e) => updateField('firebase_client', 'project_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Storage Bucket</Label>
            <Input
              value={formData.firebase_client.storage_bucket}
              onChange={(e) => updateField('firebase_client', 'storage_bucket', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Messaging Sender ID</Label>
            <Input
              value={formData.firebase_client.messaging_sender_id}
              onChange={(e) => updateField('firebase_client', 'messaging_sender_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>App ID</Label>
            <Input
              value={formData.firebase_client.app_id}
              onChange={(e) => updateField('firebase_client', 'app_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Measurement ID</Label>
            <Input
              value={formData.firebase_client.measurement_id}
              onChange={(e) => updateField('firebase_client', 'measurement_id', e.target.value)}
            />
          </div>
        </div>
        <Button
          onClick={() => saveConfig('firebase_client')}
          disabled={saving.firebase_client}
          className="w-full"
        >
          {saving.firebase_client ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Firebase Client Config
        </Button>
      </CardContent>
    </Card>
  );
}

