'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff } from 'lucide-react';

export default function PhoneGatewayTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Phone Gateway</CardTitle>
        <CardDescription>Configure SMS/Phone gateway service</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>API Key <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
          <div className="relative">
            <Input
              type={showPasswords['phone_gateway_key'] ? 'text' : 'password'}
              value={formData.phone_gateway.api_key}
              onChange={(e) => updateField('phone_gateway', 'api_key', e.target.value)}
            />
            <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full" onClick={() => togglePasswordVisibility('phone_gateway_key')}>
              {showPasswords['phone_gateway_key'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>API URL</Label>
          <Input value={formData.phone_gateway.api_url} onChange={(e) => updateField('phone_gateway', 'api_url', e.target.value)} />
        </div>
        <Button onClick={() => saveConfig('phone_gateway')} disabled={saving.phone_gateway} className="w-full">
          {saving.phone_gateway ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Phone Gateway Config
        </Button>
      </CardContent>
    </Card>
  );
}

