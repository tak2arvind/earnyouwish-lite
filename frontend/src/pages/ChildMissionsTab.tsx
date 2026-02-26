import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useTasks, useSubmitTask, useRewardClaims, useRewards, useActivateTimedReward } from '../hooks/useQueries';
import { TaskStatus, RewardClaimStatus } from '../backend';
import StarBadge from '../components/StarBadge';
import TimedRewardTimer from '../components/TimedRewardTimer';

export default function ChildMissionsTab() {
  const { identity } = useInternetIdentity();
  const myPrincipal = identity?.getPrincipal().toString();

  const { data: tasks, isLoading: tasksLoading } = useTasks();
  const { data: claims } = useRewardClaims();
  const { data: rewards } = useRewards();
  const activateTimedReward = useActivateTimedReward();

  // Compute balance from approved tasks only
  const earnedStars =
    tasks
      ?.filter((t) => t.status === TaskStatus.Approved && t.assignedChild.toString() === myPrincipal)
      .reduce((sum, t) => sum + t.starReward, BigInt(0)) ?? BigInt(0);

  // Find approved (not yet active) timed reward claims for this child — auto-activate them
  const approvedTimedClaims =
    claims?.filter((c) => {
      if (c.child.toString() !== myPrincipal) return false;
      if (c.status !== RewardClaimStatus.Approved) return false;
      const reward = rewards?.find((r) => r.id === c.reward);
      return reward?.domainsToUnblock && reward.domainsToUnblock.length > 0;
    }) ?? [];

  // Auto-activate approved timed rewards
  useEffect(() => {
    for (const claim of approvedTimedClaims) {
      activateTimedReward.mutateAsync(claim.id).catch(() => {
        // Silently ignore if already activated
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvedTimedClaims.map((c) => c.id).join(',')]);

  // Find active timed reward claims for this child
  const activeTimedClaims =
    claims?.filter((c) => {
      if (c.child.toString() !== myPrincipal) return false;
      return c.status === RewardClaimStatus.Active;
    }) ?? [];

  const getReward = (rewardId: string) => rewards?.find((r) => r.id === rewardId);

  return (
    <div className="space-y-6">
      {/* Active Timed Reward Timers */}
      {activeTimedClaims.map((claim) => {
        const reward = getReward(claim.reward);
        if (!reward) return null;
        return (
          <TimedRewardTimer key={claim.id} claim={claim} reward={reward} />
        );
      })}

      {/* Star Balance Card */}
      <Card className="shadow-card border-border bg-gradient-to-br from-sun-100 to-tangerine-100">
        <CardContent className="pt-8 pb-8 text-center">
          <p className="text-base font-semibold text-muted-foreground mb-2">My Star Balance</p>
          {tasksLoading ? (
            <Skeleton className="h-20 w-40 mx-auto rounded-2xl" />
          ) : (
            <div className="flex items-center justify-center">
              <StarBadge count={earnedStars} size="xl" className="text-foreground" />
            </div>
          )}
          <p className="text-sm text-muted-foreground mt-3">Keep completing tasks to earn more! 🚀</p>
        </CardContent>
      </Card>

      {/* My Tasks */}
      <MyTasksList myPrincipal={myPrincipal} />
    </div>
  );
}

function MyTasksList({ myPrincipal }: { myPrincipal?: string }) {
  const { data: tasks, isLoading } = useTasks();
  const submitTask = useSubmitTask();

  const myTasks = tasks?.filter((t) => t.assignedChild.toString() === myPrincipal) ?? [];

  const handleSubmit = async (taskId: string, taskTitle: string) => {
    try {
      await submitTask.mutateAsync(taskId);
      toast.success(`Task "${taskTitle}" submitted! ✅`);
    } catch (err: unknown) {
      toast.error('Failed to submit task', { description: extractMsg(err) });
    }
  };

  return (
    <Card className="shadow-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-display flex items-center gap-2">
          📋 My Missions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : myTasks.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            No tasks assigned yet. Check back soon! 🌟
          </p>
        ) : (
          <div className="space-y-3">
            {myTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 bg-secondary rounded-2xl px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground truncate">{task.title}</p>
                  <StarBadge count={task.starReward} size="sm" className="text-muted-foreground" />
                </div>
                <div className="shrink-0">
                  {task.status === TaskStatus.Open && (
                    <Button
                      size="sm"
                      onClick={() => handleSubmit(task.id, task.title)}
                      disabled={submitTask.isPending}
                      className="rounded-xl font-bold"
                    >
                      {submitTask.isPending ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        'Submit ✅'
                      )}
                    </Button>
                  )}
                  {task.status === TaskStatus.Submitted && (
                    <TaskStatusBadge status="submitted" />
                  )}
                  {task.status === TaskStatus.Approved && (
                    <TaskStatusBadge status="approved" />
                  )}
                  {task.status === TaskStatus.Rejected && (
                    <TaskStatusBadge status="rejected" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TaskStatusBadge({ status }: { status: 'submitted' | 'approved' | 'rejected' }) {
  const config = {
    submitted: { label: '⏳ Submitted', className: 'bg-sun-200 text-foreground border-sun-300' },
    approved: { label: '✅ Approved', className: 'bg-leaf-100 text-accent-foreground border-leaf-200' },
    rejected: {
      label: '❌ Rejected',
      className: 'bg-destructive/10 text-destructive border-destructive/20',
    },
  };
  const { label, className } = config[status];
  return (
    <Badge variant="outline" className={`rounded-xl font-semibold text-xs ${className}`}>
      {label}
    </Badge>
  );
}

function extractMsg(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Reject text: (.+)/);
  if (match) return match[1].slice(0, 120);
  return msg.slice(0, 120);
}
