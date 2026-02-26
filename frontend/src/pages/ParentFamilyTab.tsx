import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Copy, Check, RefreshCw, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useChildren, useInviteCode, useGenerateInviteCode } from '../hooks/useQueries';
import StarBadge from '../components/StarBadge';

export default function ParentFamilyTab() {
  const { data: inviteCode, isLoading: codeLoading } = useInviteCode();
  const generateInviteCode = useGenerateInviteCode();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const code = inviteCode;
    if (!code) {
      toast.error('No invite code available');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Invite code copied! 📋');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const handleGenerate = async () => {
    try {
      const newCode = await generateInviteCode.mutateAsync();
      toast.success(`New invite code generated: ${newCode} 🔑`);
    } catch (err: unknown) {
      toast.error('Failed to generate invite code', { description: extractMsg(err) });
    }
  };

  const displayCode = inviteCode;

  return (
    <div className="space-y-6">
      {/* Invite Code Card */}
      <Card className="shadow-card border-border bg-gradient-to-br from-sun-100 to-tangerine-100">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display flex items-center gap-2">
            🔑 Family Invite Code
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {codeLoading ? (
            <div className="flex justify-center py-4">
              <Skeleton className="h-16 w-48 rounded-2xl" />
            </div>
          ) : displayCode ? (
            <>
              <div className="flex items-center justify-center">
                <span className="text-4xl font-display font-bold tracking-widest text-foreground bg-card rounded-2xl px-6 py-4 border border-border shadow-sm select-all">
                  {displayCode}
                </span>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Share this code with your children so they can join your family.
                The code rotates automatically after each child joins.
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className="flex-1 rounded-2xl font-bold"
                  disabled={generateInviteCode.isPending}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 mr-2 text-leaf-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" /> Copy Code
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleGenerate}
                  variant="outline"
                  className="flex-1 rounded-2xl font-bold"
                  disabled={generateInviteCode.isPending}
                >
                  {generateInviteCode.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" /> New Code
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-muted-foreground text-sm text-center py-2">
                No invite code available. Generate one to invite your children.
              </p>
              <Button
                onClick={handleGenerate}
                className="w-full rounded-2xl font-bold"
                disabled={generateInviteCode.isPending}
              >
                {generateInviteCode.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" /> Generate Invite Code
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* My Children */}
      <ChildrenList />
    </div>
  );
}

function ChildrenList() {
  const { data: children, isLoading } = useChildren();

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          👨‍👩‍👧‍👦 My Children
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : !children || children.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No children have joined yet. Share your invite code!
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {children.map((child) => (
              <div
                key={child.principal.toString()}
                className="flex items-center justify-between bg-secondary rounded-2xl px-4 py-3"
              >
                <span className="font-bold text-base text-foreground">{child.displayName}</span>
                <StarBadge count={child.starBalance} size="md" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function extractMsg(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Reject text: (.+)/);
  if (match) return match[1].slice(0, 120);
  return msg.slice(0, 120);
}
