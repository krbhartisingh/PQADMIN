'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff } from 'lucide-react';

export default function PaymentCashfreeTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cashfree Configuration</CardTitle>
        <CardDescription>Test and Production keys</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold">Test Environment</h3>
          <div className="space-y-2">
            <Label>Client ID</Label>
            <Input
              value={formData.payment_cashfree.test.client_id}
              onChange={(e) => updateField('payment_cashfree', 'test.client_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Client Secret <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['cashfree_test_secret'] ? 'text' : 'password'}
                value={formData.payment_cashfree.test.client_secret}
                onChange={(e) => updateField('payment_cashfree', 'test.client_secret', e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('cashfree_test_secret')}
              >
                {showPasswords['cashfree_test_secret'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
        <div className="space-y-4 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold">Production Environment</h3>
          <div className="space-y-2">
            <Label>Client ID</Label>
            <Input
              value={formData.payment_cashfree.production.client_id}
              onChange={(e) => updateField('payment_cashfree', 'production.client_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Client Secret <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['cashfree_prod_secret'] ? 'text' : 'password'}
                value={formData.payment_cashfree.production.client_secret}
                onChange={(e) => updateField('payment_cashfree', 'production.client_secret', e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('cashfree_prod_secret')}
              >
                {showPasswords['cashfree_prod_secret'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
        <Button onClick={() => saveConfig('payment_cashfree')} disabled={saving.payment_cashfree} className="w-full">
          {saving.payment_cashfree ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Cashfree Config
        </Button>
      </CardContent>
    </Card>
  );
}

