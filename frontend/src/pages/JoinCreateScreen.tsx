import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Users, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useCreateFamily, useJoinFamily } from '../hooks/useQueries';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';

export default function JoinCreateScreen() {
  const [displayName, setDisplayName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const createFamily = useCreateFamily();
  const joinFamily = useJoinFamily();

  const handleCreateFamily = async () => {
    try {
      const code = await createFamily.mutateAsync();
      toast.success(`Family created! Your invite code is: ${code}`, {
        duration: 10000,
        description: 'Share this code with your children so they can join.',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error('Could not create family', { description: extractErrorMessage(msg) });
    }
  };

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Please enter your name');
      return;
    }
    if (!inviteCode.trim()) {
      toast.error('Please enter the invite code');
      return;
    }
    try {
      await joinFamily.mutateAsync({ inviteCode: inviteCode.trim(), displayName: displayName.trim() });
      toast.success(`Welcome, ${displayName}! 🎉`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error('Could not join family', { description: extractErrorMessage(msg) });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader subtitle="Family Setup" />

      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-display text-foreground">Welcome! 👋</h2>
          <p className="text-muted-foreground">
            Create a new family or join an existing one with an invite code.
          </p>
        </div>

        {/* Create Family */}
        <Card className="shadow-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-xl font-display">
              <Users className="w-5 h-5 text-primary" />
              I'm a Parent
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Create a new family. You'll get a 6-digit invite code to share with your children.
            </p>
            <Button
              onClick={handleCreateFamily}
              disabled={createFamily.isPending}
              className="w-full rounded-2xl text-base font-bold py-5"
              size="lg"
            >
              {createFamily.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                '🏠 Create Family'
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-sm text-muted-foreground font-semibold">OR</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Join Family */}
        <Card className="shadow-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-xl font-display">
              <UserPlus className="w-5 h-5 text-accent-foreground" />
              I'm a Child
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoinFamily} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="displayName" className="text-sm font-semibold">
                  Your Name
                </Label>
                <Input
                  id="displayName"
                  placeholder="e.g. Emma"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="rounded-xl text-base"
                  maxLength={30}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inviteCode" className="text-sm font-semibold">
                  Invite Code
                </Label>
                <Input
                  id="inviteCode"
                  placeholder="e.g. 000001"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="rounded-xl text-base font-mono tracking-widest"
                  maxLength={6}
                />
              </div>
              <Button
                type="submit"
                disabled={joinFamily.isPending}
                className="w-full rounded-2xl text-base font-bold py-5 bg-accent text-accent-foreground hover:bg-accent/90"
                size="lg"
              >
                {joinFamily.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Joining...
                  </>
                ) : (
                  '⭐ Join Family'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>

      <AppFooter />
    </div>
  );
}

function extractErrorMessage(raw: string): string {
  // Extract the human-readable part from IC trap messages
  const match = raw.match(/Reject text: (.+)/);
  if (match) return match[1];
  if (raw.includes('Family already exists')) return 'A family has already been created.';
  if (raw.includes('Invalid invite code')) return 'That invite code is incorrect.';
  if (raw.includes('Already a child')) return 'You have already joined this family.';
  if (raw.includes('Already registered as parent')) return 'You are already the parent of this family.';
  if (raw.includes('No family exists')) return 'No family has been created yet.';
  return raw.slice(0, 120);
}
