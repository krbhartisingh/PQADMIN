'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Loader2, Save } from 'lucide-react';

export default function AdsTab({ formData, updateField, saveConfig, saving }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ads Configuration</CardTitle>
        <CardDescription>Configure app-ads.txt, ads.txt content, and rewarded ad settings</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Master Ads Enable/Disable Toggle */}
        <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border-2 border-primary/20">
          <div className="space-y-1">
            <Label htmlFor="ads_enabled" className="text-base font-semibold cursor-pointer">Enable Ads</Label>
            <p className="text-sm text-muted-foreground">
              When disabled, no ads will be loaded or shown in the app
            </p>
          </div>
          <Switch
            id="ads_enabled"
            checked={formData.ads.ads_enabled !== undefined ? formData.ads.ads_enabled : true}
            onCheckedChange={(checked) => updateField('ads', 'ads_enabled', checked)}
          />
        </div>

        <div className="space-y-2">
          <Label>app-ads.txt Content</Label>
          <Textarea rows={10} value={formData.ads.app_ads_txt_content} onChange={(e) => updateField('ads', 'app_ads_txt_content', e.target.value)} placeholder="Enter app-ads.txt content..." className="font-mono text-sm" />
        </div>
        <div className="space-y-2">
          <Label>ads.txt Content</Label>
          <Textarea rows={10} value={formData.ads.ads_txt_content} onChange={(e) => updateField('ads', 'ads_txt_content', e.target.value)} placeholder="Enter ads.txt content..." className="font-mono text-sm" />
        </div>
        
        <div className="border-t pt-4 space-y-4">
          <h3 className="text-lg font-semibold">Ad Unit IDs</h3>
          
          {/* Test/Production Toggle */}
          <div className="flex items-center space-x-2 p-4 bg-muted rounded-lg">
            <Switch
              id="use_test_ads"
              checked={formData.ads.use_test_ads || false}
              onCheckedChange={(checked) => updateField('ads', 'use_test_ads', checked)}
            />
            <Label htmlFor="use_test_ads" className="cursor-pointer">
              Use Test Ads (Enable to use test ad IDs, disable for production)
            </Label>
          </div>

          {/* Banner Ad IDs */}
          <div className="space-y-4">
            <h4 className="text-md font-medium">Banner Ad Unit IDs</h4>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label>Test Banner Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.banner_ad_id_test || ''} 
                  onChange={(e) => updateField('ads', 'banner_ad_id_test', e.target.value)} 
                  placeholder="ca-app-pub-3940256099942544/6300978111"
                />
              </div>
              <div className="space-y-2">
                <Label>Android Banner Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.banner_ad_id_android || ''} 
                  onChange={(e) => updateField('ads', 'banner_ad_id_android', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>iOS Banner Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.banner_ad_id_ios || ''} 
                  onChange={(e) => updateField('ads', 'banner_ad_id_ios', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Rewarded Ad IDs */}
          <div className="space-y-4">
            <h4 className="text-md font-medium">Rewarded Ad Unit IDs</h4>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label>Test Rewarded Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_ad_id_test || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_ad_id_test', e.target.value)} 
                  placeholder="ca-app-pub-3940256099942544/5224354917"
                />
              </div>
              <div className="space-y-2">
                <Label>Android Rewarded Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_ad_id_android || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_ad_id_android', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>iOS Rewarded Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_ad_id_ios || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_ad_id_ios', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Interstitial Ad IDs */}
          <div className="space-y-4">
            <h4 className="text-md font-medium">Interstitial Ad Unit IDs</h4>
            <p className="text-sm text-muted-foreground">Full-screen ads shown at natural break points</p>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label>Test Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.interstitial_ad_id_test || ''} 
                  onChange={(e) => updateField('ads', 'interstitial_ad_id_test', e.target.value)} 
                  placeholder="ca-app-pub-3940256099942544/1033173712"
                />
              </div>
              <div className="space-y-2">
                <Label>Android Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.interstitial_ad_id_android || ''} 
                  onChange={(e) => updateField('ads', 'interstitial_ad_id_android', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>iOS Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.interstitial_ad_id_ios || ''} 
                  onChange={(e) => updateField('ads', 'interstitial_ad_id_ios', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Rewarded Interstitial Ad IDs */}
          <div className="space-y-4">
            <h4 className="text-md font-medium">Rewarded Interstitial Ad Unit IDs</h4>
            <p className="text-sm text-muted-foreground">
              Full-screen ads that show automatically and reward users. 
              <strong className="block mt-1">Note: You must create a "Rewarded Interstitial" ad unit type in AdMob (not regular Interstitial).</strong>
            </p>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label>Test Rewarded Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_interstitial_ad_id_test || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_interstitial_ad_id_test', e.target.value)} 
                  placeholder="Create test ad unit in AdMob (Rewarded Interstitial type)"
                />
                <p className="text-xs text-muted-foreground">Create a test "Rewarded Interstitial" ad unit in AdMob for testing</p>
              </div>
              <div className="space-y-2">
                <Label>Android Rewarded Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_interstitial_ad_id_android || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_interstitial_ad_id_android', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>iOS Rewarded Interstitial Ad ID</Label>
                <Input 
                  type="text" 
                  value={formData.ads.rewarded_interstitial_ad_id_ios || ''} 
                  onChange={(e) => updateField('ads', 'rewarded_interstitial_ad_id_ios', e.target.value)} 
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t pt-4 space-y-4">
          <h3 className="text-lg font-semibold">Rewarded Ad Settings</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cooldown Period (Minutes)</Label>
              <Input 
                type="number" 
                value={formData.ads.rewarded_ad_cooldown_minutes || ''} 
                onChange={(e) => updateField('ads', 'rewarded_ad_cooldown_minutes', parseInt(e.target.value) || 30)} 
                placeholder="30" 
                min="1"
              />
              <p className="text-sm text-muted-foreground">Time between ad watches (in minutes)</p>
            </div>
            <div className="space-y-2">
              <Label>Coins Per Ad</Label>
              <Input 
                type="number" 
                value={formData.ads.rewarded_ad_coins || ''} 
                onChange={(e) => updateField('ads', 'rewarded_ad_coins', parseInt(e.target.value) || 10)} 
                placeholder="10" 
                min="1"
              />
              <p className="text-sm text-muted-foreground">Number of coins rewarded per ad watch</p>
            </div>
          </div>
        </div>
        
        <Button onClick={() => saveConfig('ads')} disabled={saving.ads} className="w-full">
          {saving.ads ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Ads Config
        </Button>
      </CardContent>
    </Card>
  );
}

