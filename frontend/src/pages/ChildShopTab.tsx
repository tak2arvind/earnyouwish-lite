import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useTasks, useRewards, useClaimReward, useRewardClaims } from '../hooks/useQueries';
import { TaskStatus, RewardClaimStatus } from '../backend';
import StarBadge from '../components/StarBadge';

export default function ChildShopTab() {
  const { identity } = useInternetIdentity();
  const myPrincipal = identity?.getPrincipal().toString();

  const { data: tasks } = useTasks();
  const { data: rewards, isLoading } = useRewards();
  const { data: claims } = useRewardClaims();
  const claimReward = useClaimReward();

  // Compute balance from approved tasks only
  const earnedStars =
    tasks
      ?.filter((t) => t.status === TaskStatus.Approved && t.assignedChild.toString() === myPrincipal)
      .reduce((sum, t) => sum + t.starReward, BigInt(0)) ?? BigInt(0);

  // Check if a reward already has a pending/approved/active claim
  const hasActiveClaim = (rewardId: string) => {
    return claims?.some(
      (c) =>
        c.reward === rewardId &&
        c.child.toString() === myPrincipal &&
        (c.status === RewardClaimStatus.Pending ||
          c.status === RewardClaimStatus.Approved ||
          c.status === RewardClaimStatus.Active)
    );
  };

  const handleClaim = async (rewardId: string, rewardTitle: string) => {
    try {
      await claimReward.mutateAsync(rewardId);
      toast.success(`Claimed "${rewardTitle}"! 🎁 Waiting for parent approval.`);
    } catch (err: unknown) {
      toast.error('Could not claim reward', { description: extractMsg(err) });
    }
  };

  return (
    <div className="space-y-6">
      {/* Small inline stars note */}
      <div className="flex items-center justify-between bg-sun-100 border border-sun-200 rounded-2xl px-4 py-3">
        <span className="text-sm font-semibold text-muted-foreground">Stars available:</span>
        <StarBadge count={earnedStars} size="md" className="text-foreground" />
      </div>

      {/* Reward Shop */}
      <Card className="shadow-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-display flex items-center gap-2">
            🎁 Reward Shop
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
              No rewards available yet. Ask your parent to add some! 🌈
            </p>
          ) : (
            <div className="space-y-3">
              {rewards.map((reward) => {
                const canAfford = earnedStars >= reward.starPrice;
                const alreadyClaimed = hasActiveClaim(reward.id);
                const isTimedReward =
                  reward.domainsToUnblock && reward.domainsToUnblock.length > 0;
                const disabled = !canAfford || alreadyClaimed || claimReward.isPending;

                return (
                  <div
                    key={reward.id}
                    className="flex items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-foreground truncate">{reward.title}</p>
                        {isTimedReward && reward.durationSeconds && (
                          <Badge
                            variant="outline"
                            className="text-xs rounded-full border-primary text-primary shrink-0"
                          >
                            ⏱ {Math.round(Number(reward.durationSeconds) / 60)} min
                          </Badge>
                        )}
                      </div>
                      <StarBadge count={reward.starPrice} size="sm" className="text-muted-foreground" />
                      {!canAfford && (
                        <p className="text-xs text-destructive mt-0.5">
                          Need {reward.starPrice.toString()} ⭐ (you have {earnedStars.toString()})
                        </p>
                      )}
                      {alreadyClaimed && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Already claimed — waiting for approval
                        </p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleClaim(reward.id, reward.title)}
                      disabled={disabled}
                      className="rounded-xl font-bold shrink-0"
                    >
                      {claimReward.isPending ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : alreadyClaimed ? (
                        '⏳ Pending'
                      ) : (
                        'Claim ⭐'
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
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
