'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Loader2, Save, Plus, X } from 'lucide-react';

export default function AppSettingsTab({ formData, updateField, saveConfig, saving }) {
  // Ensure bugs_fixed and improvements are arrays
  const bugsFixed = Array.isArray(formData.app_settings.bugs_fixed) 
    ? formData.app_settings.bugs_fixed 
    : (formData.app_settings.bugs_fixed ? [formData.app_settings.bugs_fixed] : []);
  
  const improvements = Array.isArray(formData.app_settings.improvements) 
    ? formData.app_settings.improvements 
    : (formData.app_settings.improvements ? [formData.app_settings.improvements] : []);

  const addBugFixed = () => {
    const newBugs = [...bugsFixed, ''];
    updateField('app_settings', 'bugs_fixed', newBugs);
  };

  const removeBugFixed = (index) => {
    const newBugs = bugsFixed.filter((_, i) => i !== index);
    updateField('app_settings', 'bugs_fixed', newBugs);
  };

  const updateBugFixed = (index, value) => {
    const newBugs = [...bugsFixed];
    newBugs[index] = value;
    updateField('app_settings', 'bugs_fixed', newBugs);
  };

  const addImprovement = () => {
    const newImprovements = [...improvements, ''];
    updateField('app_settings', 'improvements', newImprovements);
  };

  const removeImprovement = (index) => {
    const newImprovements = improvements.filter((_, i) => i !== index);
    updateField('app_settings', 'improvements', newImprovements);
  };

  const updateImprovement = (index, value) => {
    const newImprovements = [...improvements];
    newImprovements[index] = value;
    updateField('app_settings', 'improvements', newImprovements);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>App Settings</CardTitle>
        <CardDescription>Configure app version requirements and maintenance mode</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Minimum Android Version</Label>
            <Input value={formData.app_settings.min_version_android} onChange={(e) => updateField('app_settings', 'min_version_android', e.target.value)} placeholder="1.0.0" />
          </div>
          <div className="space-y-2">
            <Label>Minimum iOS Version</Label>
            <Input value={formData.app_settings.min_version_ios} onChange={(e) => updateField('app_settings', 'min_version_ios', e.target.value)} placeholder="1.0.0" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Play Store URL</Label>
            <Input value={formData.app_settings.play_store_url || ''} onChange={(e) => updateField('app_settings', 'play_store_url', e.target.value)} placeholder="https://play.google.com/store/apps/details?id=com.padhaq.app" />
          </div>
          <div className="space-y-2">
            <Label>App Store URL</Label>
            <Input value={formData.app_settings.app_store_url || ''} onChange={(e) => updateField('app_settings', 'app_store_url', e.target.value)} placeholder="https://apps.apple.com/app/padhaq/id" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch id="force_update" checked={formData.app_settings.force_update_required} onCheckedChange={(checked) => updateField('app_settings', 'force_update_required', checked)} />
            <Label htmlFor="force_update" className="cursor-pointer">Force Update Required</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="maintenance_mode" checked={formData.app_settings.maintenance_mode} onCheckedChange={(checked) => updateField('app_settings', 'maintenance_mode', checked)} />
            <Label htmlFor="maintenance_mode" className="cursor-pointer">Maintenance Mode</Label>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Maintenance Message</Label>
          <Input value={formData.app_settings.maintenance_message || ''} onChange={(e) => updateField('app_settings', 'maintenance_message', e.target.value)} placeholder="The app is currently under maintenance. Please try again later." />
        </div>
        <div className="space-y-2">
          <Label>Update Message</Label>
          <Input value={formData.app_settings.update_message || ''} onChange={(e) => updateField('app_settings', 'update_message', e.target.value)} placeholder="A new version of the app is available. Please update to continue." />
        </div>
        
        <div className="border-t pt-4 space-y-4">
          <h3 className="text-lg font-semibold">Version Details (for Update Dialog)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Available Android Version</Label>
              <Input 
                value={formData.app_settings.available_version_android || ''} 
                onChange={(e) => updateField('app_settings', 'available_version_android', e.target.value)} 
                placeholder="3.0.0" 
              />
              <p className="text-sm text-muted-foreground">Version available on Play Store</p>
            </div>
            <div className="space-y-2">
              <Label>Available iOS Version</Label>
              <Input 
                value={formData.app_settings.available_version_ios || ''} 
                onChange={(e) => updateField('app_settings', 'available_version_ios', e.target.value)} 
                placeholder="3.0.0" 
              />
              <p className="text-sm text-muted-foreground">Version available on App Store</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Bugs Fixed</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addBugFixed}
                className="h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Bug
              </Button>
            </div>
            <div className="space-y-2">
              {bugsFixed.map((bug, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={bug}
                    onChange={(e) => updateBugFixed(index, e.target.value)}
                    placeholder={`Bug ${index + 1}: e.g., Fixed crash on quiz submission`}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeBugFixed(index)}
                    className="h-10 w-10 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {bugsFixed.length === 0 && (
                <p className="text-sm text-muted-foreground">No bugs added. Click "Add Bug" to add one.</p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Improvements</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addImprovement}
                className="h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Improvement
              </Button>
            </div>
            <div className="space-y-2">
              {improvements.map((improvement, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={improvement}
                    onChange={(e) => updateImprovement(index, e.target.value)}
                    placeholder={`Improvement ${index + 1}: e.g., Improved app performance`}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeImprovement(index)}
                    className="h-10 w-10 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {improvements.length === 0 && (
                <p className="text-sm text-muted-foreground">No improvements added. Click "Add Improvement" to add one.</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="space-y-2">
          <Label>Daily Quiz Generation Limit</Label>
          <Input 
            type="number" 
            value={formData.app_settings.daily_quiz_limit || ''} 
            onChange={(e) => updateField('app_settings', 'daily_quiz_limit', parseInt(e.target.value) || 0)} 
            placeholder="1" 
            min="0"
          />
          <p className="text-sm text-muted-foreground">Number of quizzes a user can generate per day</p>
        </div>
        
        <Button onClick={() => saveConfig('app_settings')} disabled={saving.app_settings} className="w-full">
          {saving.app_settings ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save App Settings
        </Button>
      </CardContent>
    </Card>
  );
}

