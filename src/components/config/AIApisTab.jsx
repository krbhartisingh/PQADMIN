'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Loader2, Save, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '../ui/alert';

export default function AIApisTab({ formData, updateField, saveConfig, saving, showPasswords, togglePasswordVisibility }) {
  const handleDefaultProviderChange = (value) => {
    updateField('ai_apis', 'default_provider', value);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI API Keys</CardTitle>
        <CardDescription>Configure Gemini and OpenAI API keys. Select one as default provider.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Default Provider Selection */}
        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
          <h3 className="text-lg font-semibold">Default Provider</h3>
          <p className="text-sm text-muted-foreground">
            Select which AI provider to use by default for quiz generation
          </p>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="default-openai"
                name="default_provider"
                value="openai"
                checked={formData.ai_apis.default_provider === 'openai'}
                onChange={(e) => handleDefaultProviderChange(e.target.value)}
                className="h-4 w-4 text-primary"
              />
              <Label htmlFor="default-openai" className="cursor-pointer font-normal">
                OpenAI (ChatGPT)
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="default-gemini"
                name="default_provider"
                value="gemini"
                checked={formData.ai_apis.default_provider === 'gemini'}
                onChange={(e) => handleDefaultProviderChange(e.target.value)}
                className="h-4 w-4 text-primary"
              />
              <Label htmlFor="default-gemini" className="cursor-pointer font-normal">
                Google Gemini
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="default-none"
                name="default_provider"
                value=""
                checked={!formData.ai_apis.default_provider || formData.ai_apis.default_provider === ''}
                onChange={(e) => handleDefaultProviderChange(e.target.value)}
                className="h-4 w-4 text-primary"
              />
              <Label htmlFor="default-none" className="cursor-pointer font-normal">
                No default (must specify in request)
              </Label>
            </div>
          </div>
          {formData.ai_apis.default_provider && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {formData.ai_apis.default_provider === 'openai' 
                  ? 'OpenAI will be used as the default AI provider for quiz generation.'
                  : 'Gemini will be used as the default AI provider for quiz generation.'}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Gemini */}
        <div className="space-y-4 p-4 border rounded-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Google Gemini</h3>
            {formData.ai_apis.default_provider === 'gemini' && (
              <span className="px-2 py-1 text-xs font-semibold bg-primary text-primary-foreground rounded">
                Default Provider
              </span>
            )}
          </div>
          <div className="space-y-2">
            <Label>API Key <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['gemini_api_key'] ? 'text' : 'password'}
                value={formData.ai_apis.gemini.api_key}
                onChange={(e) => updateField('ai_apis', 'gemini.api_key', e.target.value)}
                placeholder="Enter Gemini API key"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('gemini_api_key')}
              >
                {showPasswords['gemini_api_key'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Base URL</Label>
            <Input
              value={formData.ai_apis.gemini.base_url}
              onChange={(e) => updateField('ai_apis', 'gemini.base_url', e.target.value)}
              placeholder="https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"
            />
          </div>
          <div className="space-y-2">
            <Label>Model</Label>
            <Input
              value={formData.ai_apis.gemini.model}
              onChange={(e) => updateField('ai_apis', 'gemini.model', e.target.value)}
              placeholder="gemini-2.0-flash"
            />
          </div>
        </div>

        {/* OpenAI */}
        <div className="space-y-4 p-4 border rounded-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">OpenAI (ChatGPT)</h3>
            {formData.ai_apis.default_provider === 'openai' && (
              <span className="px-2 py-1 text-xs font-semibold bg-primary text-primary-foreground rounded">
                Default Provider
              </span>
            )}
          </div>
          <div className="space-y-2">
            <Label>API Key <Lock className="h-3 w-3 inline text-muted-foreground" /></Label>
            <div className="relative">
              <Input
                type={showPasswords['openai_api_key'] ? 'text' : 'password'}
                value={formData.ai_apis.openai.api_key}
                onChange={(e) => updateField('ai_apis', 'openai.api_key', e.target.value)}
                placeholder="Enter OpenAI API key"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full"
                onClick={() => togglePasswordVisibility('openai_api_key')}
              >
                {showPasswords['openai_api_key'] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Base URL</Label>
            <Input
              value={formData.ai_apis.openai.base_url}
              onChange={(e) => updateField('ai_apis', 'openai.base_url', e.target.value)}
              placeholder="https://api.openai.com/v1/chat/completions"
            />
          </div>
          <div className="space-y-2">
            <Label>Model</Label>
            <Input
              value={formData.ai_apis.openai.model}
              onChange={(e) => updateField('ai_apis', 'openai.model', e.target.value)}
              placeholder="gpt-3.5-turbo"
            />
          </div>
        </div>

        <Button
          onClick={() => saveConfig('ai_apis')}
          disabled={saving.ai_apis}
          className="w-full"
        >
          {saving.ai_apis ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save AI API Keys
        </Button>
      </CardContent>
    </Card>
  );
}

