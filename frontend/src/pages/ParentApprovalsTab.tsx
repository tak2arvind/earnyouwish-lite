import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, XCircle, AlertTriangle, Loader2, Youtube } from 'lucide-react';
import { toast } from 'sonner';
import { Principal } from '@dfinity/principal';
import {
  useTasks,
  useRewardClaims,
  useRewards,
  useChildren,
  useApproveTask,
  useRejectTask,
  useApproveRewardClaim,
  useRejectRewardClaim,
  useListPendingWishes,
  useApproveWish,
  useRejectWish,
  useGetNextDNSCredentials,
} from '../hooks/useQueries';
import { TaskStatus, RewardClaimStatus, RewardType } from '../backend';
import StarBadge from '../components/StarBadge';

export default function ParentApprovalsTab() {
  return (
    <div className="space-y-6">
      <PendingTaskApprovals />
      <PendingRewardClaims />
      <PendingWishApprovals />
    </div>
  );
}

// ── Pending Task Approvals ────────────────────────────────────────────────────

function PendingTaskApprovals() {
  const { data: tasks, isLoading } = useTasks();
  const { data: children } = useChildren();
  const approveTask = useApproveTask();
  const rejectTask = useRejectTask();

  const pendingTasks = tasks?.filter((t) => t.status === TaskStatus.Submitted) ?? [];

  const getChildName = (principal: Principal) => {
    const child = children?.find((c) => c.principal.toString() === principal.toString());
    return child?.displayName ?? principal.toString().slice(0, 8) + '…';
  };

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          ✅ Task Approvals
          {pendingTasks.length > 0 && (
            <Badge className="ml-1 bg-primary text-primary-foreground rounded-full">
              {pendingTasks.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-16 w-full rounded-xl" />
        ) : pendingTasks.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No tasks waiting for approval 🎉
          </p>
        ) : (
          <div className="space-y-3">
            {pendingTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground truncate">{task.title}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    {getChildName(task.assignedChild)} ·{' '}
                    <StarBadge count={task.starReward} size="sm" />
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() =>
                      approveTask
                        .mutateAsync(task.id)
                        .then(() => toast.success('Task approved! ⭐'))
                        .catch((e) => toast.error(extractMsg(e)))
                    }
                    disabled={approveTask.isPending || rejectTask.isPending}
                    className="rounded-xl bg-leaf-200 hover:bg-leaf-300 text-foreground font-bold border-leaf-300"
                    variant="outline"
                  >
                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      rejectTask
                        .mutateAsync(task.id)
                        .then(() => toast.info('Task rejected'))
                        .catch((e) => toast.error(extractMsg(e)))
                    }
                    disabled={approveTask.isPending || rejectTask.isPending}
                    className="rounded-xl text-destructive border-destructive hover:bg-destructive/10 font-bold"
                  >
                    <XCircle className="w-4 h-4 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Pending Reward Claims ─────────────────────────────────────────────────────

function PendingRewardClaims() {
  const { data: claims, isLoading } = useRewardClaims();
  const { data: rewards } = useRewards();
  const { data: children } = useChildren();
  const { data: credentials } = useGetNextDNSCredentials();
  const approveClaim = useApproveRewardClaim();
  const rejectClaim = useRejectRewardClaim();

  const pendingClaims = claims?.filter((c) => c.status === RewardClaimStatus.Pending) ?? [];
  const approvedOrActiveClaims = claims?.filter(
    (c) => c.status === RewardClaimStatus.Approved || c.status === RewardClaimStatus.Active
  ) ?? [];

  const getReward = (rewardId: string) => rewards?.find((r) => r.id === rewardId);

  const getChildName = (principal: Principal) => {
    const child = children?.find((c) => c.principal.toString() === principal.toString());
    return child?.displayName ?? principal.toString().slice(0, 8) + '…';
  };

  const handleApprove = async (claimId: string, rewardId: string) => {
    const reward = getReward(rewardId);
    const isTimedReward = reward?.domainsToUnblock && reward.domainsToUnblock.length > 0;

    try {
      await approveClaim.mutateAsync(claimId);

      if (isTimedReward) {
        toast.success('🎉 Reward approved! YouTube is now unblocked for 15 minutes.', {
          duration: 5000,
        });
      } else {
        toast.success('Reward claim approved! 🎁');
      }
    } catch (e) {
      const msg = extractMsg(e);
      const isNextDnsError =
        msg.toLowerCase().includes('nextdns') ||
        msg.toLowerCase().includes('dns') ||
        msg.toLowerCase().includes('rolled back') ||
        msg.toLowerCase().includes('credentials');

      if (isNextDnsError) {
        toast.error('Reward approval failed — NextDNS update could not be completed', {
          description:
            'The approval has been reversed. Please check your NextDNS credentials in the Settings tab and try again.',
          duration: 8000,
        });
      } else {
        toast.error('Failed to approve claim', { description: msg });
      }
    }
  };

  const getUnblockCountdown = (claim: { endTime?: bigint | null }) => {
    if (!claim.endTime) return null;
    const endTimeMs = Number(claim.endTime) / 1_000_000;
    const remaining = Math.max(0, Math.round((endTimeMs - Date.now()) / 1000));
    if (remaining <= 0) return null;
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const hasTimedPendingClaims = pendingClaims.some((c) => {
    const r = getReward(c.reward);
    return r?.domainsToUnblock && r.domainsToUnblock.length > 0;
  });

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          🎁 Reward Claims
          {pendingClaims.length > 0 && (
            <Badge className="ml-1 bg-primary text-primary-foreground rounded-full">
              {pendingClaims.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* NextDNS warning if no credentials set */}
        {hasTimedPendingClaims && !credentials && (
          <div className="flex items-start gap-2 bg-sun-100 border border-sun-300 rounded-xl px-3 py-2 text-sm text-foreground">
            <AlertTriangle className="w-4 h-4 text-tangerine-500 shrink-0 mt-0.5" />
            <span>
              <strong>NextDNS not configured.</strong> Approving timed rewards requires your
              NextDNS credentials. Go to <strong>Settings</strong> to add them before approving.
            </span>
          </div>
        )}

        {/* Active / Approved unblock status cards */}
        {approvedOrActiveClaims.length > 0 && (
          <div className="space-y-2">
            {approvedOrActiveClaims.map((claim) => {
              const reward = getReward(claim.reward);
              const isYouTube = reward?.rewardType === RewardType.watchYouTube;
              const countdown = getUnblockCountdown(claim);
              const isActive = claim.status === RewardClaimStatus.Active;

              return (
                <div
                  key={claim.id}
                  className="flex flex-col gap-2 bg-leaf-100 border border-leaf-200 rounded-2xl px-4 py-3"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    {isYouTube && (
                      <span className="inline-flex items-center gap-1.5 bg-leaf-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                        <Youtube className="w-3.5 h-3.5" />
                        YouTube Unblocked
                      </span>
                    )}
                    {!isYouTube && (
                      <span className="inline-flex items-center gap-1.5 bg-leaf-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                        ✅ {reward?.title ?? 'Reward'} Active
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {getChildName(claim.child)}
                    </span>
                    {isActive && countdown && (
                      <span className="ml-auto text-sm font-bold font-display text-leaf-700 tabular-nums">
                        ⏱ {countdown} left
                      </span>
                    )}
                    {!isActive && (
                      <span className="ml-auto text-xs text-muted-foreground italic">
                        Waiting for child to activate
                      </span>
                    )}
                  </div>
                  {isActive && reward?.durationSeconds && (
                    <p className="text-xs text-muted-foreground">
                      Will be automatically re-blocked when the timer expires 🔒
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pending claims */}
        {isLoading ? (
          <Skeleton className="h-16 w-full rounded-xl" />
        ) : pendingClaims.length === 0 && approvedOrActiveClaims.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No pending reward claims 🎉
          </p>
        ) : pendingClaims.length === 0 ? null : (
          <div className="space-y-3">
            {pendingClaims.map((claim) => {
              const reward = getReward(claim.reward);
              const isTimedReward = reward?.domainsToUnblock && reward.domainsToUnblock.length > 0;
              const isApprovingThis = approveClaim.isPending;
              return (
                <div
                  key={claim.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-foreground truncate">
                        {reward?.title ?? claim.reward}
                      </p>
                      {isTimedReward && (
                        <Badge
                          variant="outline"
                          className="text-xs rounded-full border-primary text-primary shrink-0"
                        >
                          ⏱ Timed
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      {getChildName(claim.child)} ·{' '}
                      <StarBadge count={reward?.starPrice ?? BigInt(0)} size="sm" />
                      {isTimedReward && reward?.durationSeconds && (
                        <span className="ml-1">
                          · {Math.round(Number(reward.durationSeconds) / 60)} min
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleApprove(claim.id, claim.reward)}
                      disabled={isApprovingThis || rejectClaim.isPending}
                      className="rounded-xl bg-leaf-200 hover:bg-leaf-300 text-foreground font-bold border-leaf-300"
                    >
                      {isApprovingThis ? (
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-1" />
                      )}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        rejectClaim
                          .mutateAsync(claim.id)
                          .then(() => toast.info('Claim rejected'))
                          .catch((e) => toast.error(extractMsg(e)))
                      }
                      disabled={isApprovingThis || rejectClaim.isPending}
                      className="rounded-xl text-destructive border-destructive hover:bg-destructive/10 font-bold"
                    >
                      <XCircle className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Pending Wish Approvals ────────────────────────────────────────────────────

function PendingWishApprovals() {
  const { data: wishes, isLoading } = useListPendingWishes();
  const approveWish = useApproveWish();
  const rejectWish = useRejectWish();

  const shortenPrincipal = (principal: { toString(): string }) => {
    const str = principal.toString();
    if (str.length <= 10) return str;
    return str.slice(0, 5) + '…' + str.slice(-3);
  };

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          ⭐ Wish Approvals
          {wishes && wishes.length > 0 && (
            <Badge className="ml-1 bg-primary text-primary-foreground rounded-full">
              {wishes.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-16 w-full rounded-xl" />
        ) : !wishes || wishes.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No pending wishes 🌟
          </p>
        ) : (
          <div className="space-y-3">
            {wishes.map((wish) => (
              <div
                key={wish.wishId.toString()}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground truncate">{wish.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-semibold text-foreground">
                      {wish.childName || 'Unknown'}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {shortenPrincipal(wish.childPrincipal)}
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <StarBadge count={wish.price} size="sm" />
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      approveWish
                        .mutateAsync(wish.wishId)
                        .then(() => toast.success('Wish approved! ⭐ A reward has been created.'))
                        .catch((e) => toast.error(extractMsg(e)))
                    }
                    disabled={approveWish.isPending || rejectWish.isPending}
                    className="rounded-xl bg-leaf-200 hover:bg-leaf-300 text-foreground font-bold border-leaf-300"
                  >
                    <CheckCircle className="w-4 h-4 mr-1" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      rejectWish
                        .mutateAsync(wish.wishId)
                        .then(() => toast.info('Wish rejected'))
                        .catch((e) => toast.error(extractMsg(e)))
                    }
                    disabled={approveWish.isPending || rejectWish.isPending}
                    className="rounded-xl text-destructive border-destructive hover:bg-destructive/10 font-bold"
                  >
                    <XCircle className="w-4 h-4 mr-1" /> Reject
                  </Button>
                </div>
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
  if (match) return match[1].slice(0, 200);
  return msg.slice(0, 200);
}
