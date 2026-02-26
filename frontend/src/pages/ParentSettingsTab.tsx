import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Shield, Wifi, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useGetNextDNSCredentials, useSaveNextDNSCredentials, useCreateDefaultRewards } from '../hooks/useQueries';

export default function ParentSettingsTab() {
  const { data: credentials, isLoading } = useGetNextDNSCredentials();
  const saveCredentials = useSaveNextDNSCredentials();
  const createDefaultRewards = useCreateDefaultRewards();

  const [profileId, setProfileId] = useState('');
  const [apiKey, setApiKey] = useState('');

  // Pre-fill form when credentials are loaded
  useEffect(() => {
    if (credentials) {
      setProfileId(credentials.profileId);
      setApiKey(credentials.apiKey);
    }
  }, [credentials]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId.trim() || !apiKey.trim()) {
      toast.error('Please fill in both fields');
      return;
    }
    try {
      await saveCredentials.mutateAsync({ profileId: profileId.trim(), apiKey: apiKey.trim() });
      toast.success('NextDNS credentials saved! 🔒');
    } catch (err) {
      toast.error('Failed to save credentials', { description: extractMsg(err) });
    }
  };

  const handleSeedDefaults = async () => {
    try {
      await createDefaultRewards.mutateAsync();
      toast.success('Default rewards created! 🎁 "Watch YouTube" is now in the shop.');
    } catch (err) {
      toast.error('Failed to create default rewards', { description: extractMsg(err) });
    }
  };

  return (
    <div className="space-y-6">
      {/* NextDNS Integration */}
      <Card className="shadow-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            NextDNS Integration
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Connect your NextDNS account to automatically control internet access when rewards are claimed.
            Credentials are stored securely in the canister — never exposed to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-2 py-4 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Loading credentials…</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              {credentials && (
                <div className="flex items-center gap-2 bg-leaf-100 border border-leaf-200 rounded-xl px-3 py-2 text-sm text-foreground font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-leaf-500 shrink-0" />
                  NextDNS credentials are configured
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="profileId" className="font-semibold text-foreground">
                  NextDNS Profile ID
                </Label>
                <Input
                  id="profileId"
                  type="text"
                  placeholder="e.g. abc123"
                  value={profileId}
                  onChange={(e) => setProfileId(e.target.value)}
                  className="rounded-xl"
                  autoComplete="off"
                />
                <p className="text-xs text-muted-foreground">
                  Found in your NextDNS dashboard URL: nextdns.io/abc123
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="apiKey" className="font-semibold text-foreground">
                  NextDNS API Key
                </Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="Your NextDNS API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="rounded-xl"
                  autoComplete="off"
                />
                <p className="text-xs text-muted-foreground">
                  Found at nextdns.io/account under "API" section.
                </p>
              </div>

              <Button
                type="submit"
                disabled={saveCredentials.isPending}
                className="w-full rounded-xl font-bold"
              >
                {saveCredentials.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4 mr-2" />
                    Save Credentials
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Default Rewards */}
      <Card className="shadow-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display flex items-center gap-2">
            <Wifi className="w-5 h-5 text-primary" />
            Default Rewards
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Seed the reward shop with pre-built timed internet access rewards.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-secondary rounded-2xl px-4 py-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-2xl">📺</span>
              <div>
                <p className="font-bold text-foreground">Watch YouTube</p>
                <p className="text-sm text-muted-foreground">
                  1 ⭐ · 15 minutes · Unblocks youtube.com, googlevideo.com, ytimg.com
                </p>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleSeedDefaults}
            disabled={createDefaultRewards.isPending}
            className="w-full rounded-xl font-bold border-primary text-primary hover:bg-primary/10"
          >
            {createDefaultRewards.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating…
              </>
            ) : (
              '+ Add Default Rewards to Shop'
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            This will only add the reward if it doesn't already exist.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function extractMsg(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Reject text: (.+)/);
  if (match) return match[1].slice(0, 120);
  return msg.slice(0, 120);
}
