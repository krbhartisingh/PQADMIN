'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff } from 'lucide-react';

export default function WhatsAppTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>WhatsApp API (AssistX)</CardTitle>
        <CardDescription>Configure WhatsApp API for OTP and messaging</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>API Token <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
          <div className="relative">
            <Input
              type={showPasswords['whatsapp_token'] ? 'text' : 'password'}
              value={formData.whatsapp.api_token}
              onChange={(e) => updateField('whatsapp', 'api_token', e.target.value)}
              placeholder="Enter AssistX API token"
            />
            <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full" onClick={() => togglePasswordVisibility('whatsapp_token')}>
              {showPasswords['whatsapp_token'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Base URL</Label>
          <Input value={formData.whatsapp.base_url} onChange={(e) => updateField('whatsapp', 'base_url', e.target.value)} placeholder="https://app.assistx.in/api/send/template" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Template Namespace</Label>
            <Input value={formData.whatsapp.template_namespace} onChange={(e) => updateField('whatsapp', 'template_namespace', e.target.value)} placeholder="authentication" />
          </div>
          <div className="space-y-2">
            <Label>Template Name</Label>
            <Input value={formData.whatsapp.template_name} onChange={(e) => updateField('whatsapp', 'template_name', e.target.value)} placeholder="authentication" />
          </div>
          <div className="space-y-2">
            <Label>Template Language</Label>
            <Input value={formData.whatsapp.template_language} onChange={(e) => updateField('whatsapp', 'template_language', e.target.value)} placeholder="en" />
          </div>
        </div>
        <Button onClick={() => saveConfig('whatsapp')} disabled={saving.whatsapp} className="w-full">
          {saving.whatsapp ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save WhatsApp Config
        </Button>
      </CardContent>
    </Card>
  );
}

