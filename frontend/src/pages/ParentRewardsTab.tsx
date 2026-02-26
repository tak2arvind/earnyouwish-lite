import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useRewards, useCreateReward } from '../hooks/useQueries';
import StarBadge from '../components/StarBadge';

export default function ParentRewardsTab() {
  return (
    <div className="space-y-6">
      <RewardsList />
      <CreateRewardForm />
    </div>
  );
}

// ── Rewards List ──────────────────────────────────────────────────────────────

function RewardsList() {
  const { data: rewards, isLoading } = useRewards();

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          🎁 Reward Catalog
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : !rewards || rewards.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No rewards yet. Create one below! 🌈
          </p>
        ) : (
          <div className="space-y-3">
            {rewards.map((reward) => (
              <div
                key={reward.id}
                className="flex items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
              >
                <p className="font-bold text-foreground truncate flex-1">{reward.title}</p>
                <StarBadge count={reward.starPrice} size="md" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Create Reward Form ────────────────────────────────────────────────────────

function CreateRewardForm() {
  const createReward = useCreateReward();
  const [title, setTitle] = useState('');
  const [starPrice, setStarPrice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a reward title');
      return;
    }
    if (!starPrice || Number(starPrice) < 1) {
      toast.error('Star price must be at least 1');
      return;
    }

    try {
      const rewardId = await createReward.mutateAsync({
        title: title.trim(),
        starPrice: BigInt(starPrice),
      });
      toast.success(`Reward "${title}" created! (${rewardId})`);
      setTitle('');
      setStarPrice('');
    } catch (err: unknown) {
      toast.error('Failed to create reward', { description: extractMsg(err) });
    }
  };

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          <Plus className="w-5 h-5 text-primary" /> Create Reward
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rewardTitle" className="font-semibold">
              Reward Title
            </Label>
            <Input
              id="rewardTitle"
              placeholder="e.g. Extra screen time"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="starPrice" className="font-semibold">
              ⭐ Star Price
            </Label>
            <Input
              id="starPrice"
              type="number"
              min="1"
              placeholder="e.g. 10"
              value={starPrice}
              onChange={(e) => setStarPrice(e.target.value)}
              className="rounded-xl"
            />
          </div>
          <Button
            type="submit"
            disabled={createReward.isPending}
            className="w-full rounded-2xl font-bold"
          >
            {createReward.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            Create Reward
          </Button>
        </form>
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
