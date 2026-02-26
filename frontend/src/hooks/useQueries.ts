import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { useInternetIdentity } from './useInternetIdentity';
import type { Child, Task, Reward, RewardClaim, Wish, Variant_Parent_Unknown_Child, NextDNSCredentials } from '../backend';
import { RewardType } from '../backend';
import { Principal } from '@dfinity/principal';

// ── Role ──────────────────────────────────────────────────────────────────────

export function useRole() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Variant_Parent_Unknown_Child>({
    queryKey: ['role', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getRole();
    },
    enabled: !!actor && !actorFetching && !!identity,
    staleTime: 30_000,
  });
}

// ── Invite Code ───────────────────────────────────────────────────────────────

export function useInviteCode() {
  const queryClient = useQueryClient();

  return useQuery<string>({
    queryKey: ['inviteCode'],
    queryFn: async () => {
      const cached = queryClient.getQueryData<string>(['inviteCode']);
      if (cached) return cached;
      if (typeof window !== 'undefined') {
        const stored = sessionStorage.getItem('familyInviteCode');
        if (stored) return stored;
      }
      return '';
    },
    staleTime: Infinity,
  });
}

// ── Children ──────────────────────────────────────────────────────────────────

export function useChildren() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Child[]>({
    queryKey: ['children'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getChildren();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ── Tasks ─────────────────────────────────────────────────────────────────────

export function useTasks() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTasks();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ── Rewards ───────────────────────────────────────────────────────────────────

export function useRewards() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Reward[]>({
    queryKey: ['rewards'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRewards();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ── Reward Claims ─────────────────────────────────────────────────────────────

export function useRewardClaims() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<RewardClaim[]>({
    queryKey: ['rewardClaims'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRewardClaims();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ── Wishes ────────────────────────────────────────────────────────────────────

export function useListPendingWishes() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Wish[]>({
    queryKey: ['pendingWishes'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listPendingWishes();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

export function useListMyWishes() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Wish[]>({
    queryKey: ['myWishes'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listMyWishes();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ── NextDNS Credentials ───────────────────────────────────────────────────────

export function useGetNextDNSCredentials() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<NextDNSCredentials | null>({
    queryKey: ['nextDNSCredentials'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getNextDNSCredentials();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

export function useSaveNextDNSCredentials() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { profileId: string; apiKey: string }>({
    mutationFn: async ({ profileId, apiKey }) => {
      if (!actor) throw new Error('Actor not available');
      // Backend signature: saveNextDNSCredentials(apiKey: string, profileId: string)
      return actor.saveNextDNSCredentials(apiKey, profileId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nextDNSCredentials'] });
    },
  });
}

// ── Family Mutations ──────────────────────────────────────────────────────────

export function useCreateFamily() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<string, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.createFamily();
    },
    onSuccess: (inviteCode) => {
      queryClient.setQueryData(['inviteCode'], inviteCode);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('familyInviteCode', inviteCode);
      }
      queryClient.invalidateQueries({ queryKey: ['role'] });
    },
  });
}

export function useJoinFamily() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { inviteCode: string; displayName: string }>({
    mutationFn: async ({ inviteCode, displayName }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.joinFamily(inviteCode, displayName);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role'] });
      queryClient.invalidateQueries({ queryKey: ['inviteCode'] });
      queryClient.invalidateQueries({ queryKey: ['children'] });
    },
  });
}

export function useGenerateInviteCode() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<string, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.generateInviteCode();
    },
    onSuccess: (newCode) => {
      queryClient.setQueryData(['inviteCode'], newCode);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('familyInviteCode', newCode);
      }
      queryClient.invalidateQueries({ queryKey: ['inviteCodes'] });
      queryClient.invalidateQueries({ queryKey: ['family'] });
    },
  });
}

// ── Task Mutations ────────────────────────────────────────────────────────────

export function useCreateTask() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<string, Error, { title: string; starReward: bigint; assignedChild: Principal }>({
    mutationFn: async ({ title, starReward, assignedChild }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createTask(title, starReward, assignedChild);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useSubmitTask() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (taskId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.submitTask(taskId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useApproveTask() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (taskId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.approveTask(taskId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['children'] });
    },
  });
}

export function useRejectTask() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (taskId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.rejectTask(taskId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

// ── Reward Mutations ──────────────────────────────────────────────────────────

export function useCreateReward() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<string, Error, { title: string; starPrice: bigint; rewardType?: RewardType; durationSeconds?: bigint }>({
    mutationFn: async ({ title, starPrice, rewardType, durationSeconds }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createReward(
        title,
        starPrice,
        rewardType ?? RewardType.watchYouTube,
        durationSeconds ?? null
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
    },
  });
}

export function useCreateDefaultRewards() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not available');
      // Seed domain mappings first, then create default rewards
      await actor.seedRewardTypeDomains();
      return actor.createDefaultRewards();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
    },
  });
}

export function useClaimReward() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<string, Error, string>({
    mutationFn: async (rewardId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.claimReward(rewardId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
    },
  });
}

export function useApproveRewardClaim() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (claimId) => {
      if (!actor) throw new Error('Actor not available');
      // The backend handles NextDNS API call, star deduction, rollback, and canister timer atomically.
      await actor.approveRewardClaim(claimId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
      queryClient.invalidateQueries({ queryKey: ['children'] });
    },
    onError: () => {
      // Refresh claims list on error too so UI reflects any rollback
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
      queryClient.invalidateQueries({ queryKey: ['children'] });
    },
  });
}

export function useRejectRewardClaim() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (claimId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.rejectRewardClaim(claimId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
    },
  });
}

export function useActivateTimedReward() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (claimId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.activateTimedReward(claimId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
    },
  });
}

export function useExpireTimedReward() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (claimId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.expireTimedReward(claimId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rewardClaims'] });
    },
  });
}

// ── Wish Mutations ────────────────────────────────────────────────────────────

export function useAddWish() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, { title: string; price: bigint }>({
    mutationFn: async ({ title, price }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addWish(title, price);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myWishes'] });
    },
  });
}

export function useApproveWish() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, bigint>({
    mutationFn: async (wishId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.approveWish(wishId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingWishes'] });
      queryClient.invalidateQueries({ queryKey: ['rewards'] });
    },
  });
}

export function useRejectWish() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<void, Error, bigint>({
    mutationFn: async (wishId) => {
      if (!actor) throw new Error('Actor not available');
      return actor.rejectWish(wishId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingWishes'] });
    },
  });
}
