'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Loader2, Save, Lock } from 'lucide-react';

export default function FirebaseAdminTab({ formData, updateField, saveConfig, saving }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Firebase Admin SDK</CardTitle>
        <CardDescription>Server-side Firebase admin configuration <Lock className="h-3 w-3 inline" /></CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Project ID</Label>
          <Input
            value={formData.firebase_admin.project_id}
            onChange={(e) => updateField('firebase_admin', 'project_id', e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Client Email</Label>
          <Input
            value={formData.firebase_admin.client_email}
            onChange={(e) => updateField('firebase_admin', 'client_email', e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Private Key <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
          <Textarea
            rows={6}
            value={formData.firebase_admin.private_key}
            onChange={(e) => updateField('firebase_admin', 'private_key', e.target.value)}
            placeholder="-----BEGIN PRIVATE KEY-----..."
          />
        </div>
        <Button
          onClick={() => saveConfig('firebase_admin')}
          disabled={saving.firebase_admin}
          className="w-full"
        >
          {saving.firebase_admin ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Firebase Admin Config
        </Button>
      </CardContent>
    </Card>
  );
}

