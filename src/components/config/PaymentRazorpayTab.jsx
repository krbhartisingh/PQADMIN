'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff } from 'lucide-react';

export default function PaymentRazorpayTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Razorpay Configuration</CardTitle>
        <CardDescription>Test and Production keys</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold">Test Environment</h3>
          <div className="space-y-2">
            <Label>Key ID</Label>
            <Input
              value={formData.payment_razorpay.test.key_id}
              onChange={(e) => updateField('payment_razorpay', 'test.key_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Key Secret <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['razorpay_test_secret'] ? 'text' : 'password'}
                value={formData.payment_razorpay.test.key_secret}
                onChange={(e) => updateField('payment_razorpay', 'test.key_secret', e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('razorpay_test_secret')}
              >
                {showPasswords['razorpay_test_secret'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 border rounded-lg">
          <h3 className="text-lg font-semibold">Production Environment</h3>
          <div className="space-y-2">
            <Label>Key ID</Label>
            <Input
              value={formData.payment_razorpay.production.key_id}
              onChange={(e) => updateField('payment_razorpay', 'production.key_id', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Key Secret <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['razorpay_prod_secret'] ? 'text' : 'password'}
                value={formData.payment_razorpay.production.key_secret}
                onChange={(e) => updateField('payment_razorpay', 'production.key_secret', e.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('razorpay_prod_secret')}
              >
                {showPasswords['razorpay_prod_secret'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        <Button
          onClick={() => saveConfig('payment_razorpay')}
          disabled={saving.payment_razorpay}
          className="w-full"
        >
          {saving.payment_razorpay ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Razorpay Config
        </Button>
      </CardContent>
    </Card>
  );
}

