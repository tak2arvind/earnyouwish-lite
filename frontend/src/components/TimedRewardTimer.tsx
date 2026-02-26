import React, { useEffect, useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { RewardClaim, Reward } from '../backend';
import { useExpireTimedReward } from '../hooks/useQueries';

interface TimedRewardTimerProps {
  claim: RewardClaim;
  reward: Reward;
}

export default function TimedRewardTimer({ claim, reward }: TimedRewardTimerProps) {
  const expireTimedReward = useExpireTimedReward();
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [totalSeconds, setTotalSeconds] = useState<number>(0);
  const [expired, setExpired] = useState(false);
  const [expiring, setExpiring] = useState(false);
  const hasExpiredRef = useRef(false);

  useEffect(() => {
    if (!claim.endTime) return;

    // endTime is in nanoseconds (ICP Time.Time = Int nanoseconds)
    const endTimeMs = Number(claim.endTime) / 1_000_000;
    const startTimeMs = claim.startTime ? Number(claim.startTime) / 1_000_000 : endTimeMs - 900_000;
    const total = Math.round((endTimeMs - startTimeMs) / 1000);
    setTotalSeconds(total);

    const tick = () => {
      const now = Date.now();
      const remaining = Math.max(0, Math.round((endTimeMs - now) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        handleExpire();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claim.endTime, claim.startTime]);

  const handleExpire = async () => {
    setExpiring(true);

    // Mark claim as expired in backend.
    // The backend canister timer handles re-adding YouTube to the NextDNS blocklist.
    try {
      await expireTimedReward.mutateAsync(claim.id);
    } catch {
      // Silently ignore if already expired
    }

    setExpired(true);
    setExpiring(false);
    toast.info('⏰ YouTube access has ended. Time to take a break!');
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPercent = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;

  if (expired) {
    return (
      <Card className="shadow-card border-border bg-gradient-to-br from-secondary to-muted">
        <CardContent className="pt-6 pb-6 text-center space-y-2">
          <div className="text-4xl">⏰</div>
          <p className="font-bold text-lg text-foreground font-display">YouTube Time is Over!</p>
          <p className="text-sm text-muted-foreground">
            Great job! YouTube has been blocked again. Earn more stars for next time! ⭐
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card border-border bg-gradient-to-br from-sun-100 to-tangerine-100">
      <CardContent className="pt-6 pb-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">📺</span>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-foreground font-display truncate">{reward.title}</p>
            <p className="text-sm text-muted-foreground">Access is active — enjoy!</p>
          </div>
          {expiring && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground shrink-0" />}
        </div>

        {/* Countdown */}
        <div className="text-center">
          <span className="text-5xl font-bold font-display text-primary tabular-nums">
            {formatTime(secondsLeft)}
          </span>
          <p className="text-xs text-muted-foreground mt-1">remaining</p>
        </div>

        {/* Progress bar */}
        <Progress value={progressPercent} className="h-3 rounded-full" />

        <p className="text-xs text-center text-muted-foreground">
          YouTube will be automatically blocked when the timer ends 🔒
        </p>
      </CardContent>
    </Card>
  );
}
