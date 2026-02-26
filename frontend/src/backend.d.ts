import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface Reward {
    id: string;
    title: string;
    starPrice: bigint;
    rewardType: RewardType;
    durationSeconds?: bigint;
    domainsToUnblock?: Array<string>;
}
export interface Task {
    id: string;
    status: TaskStatus;
    title: string;
    starReward: bigint;
    assignedChild: Principal;
}
export interface NextDNSCredentials {
    profileId: string;
    apiKey: string;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface RSVP {
    name: string;
    inviteCode: string;
    timestamp: Time;
    attending: boolean;
}
export interface InviteCode {
    created: Time;
    code: string;
    used: boolean;
}
export interface Child {
    principal: Principal;
    displayName: string;
    starBalance: bigint;
}
export interface Wish {
    status: WishStatus;
    title: string;
    wishId: bigint;
    childPrincipal: Principal;
    price: bigint;
    childName: string;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface RewardClaim {
    id: string;
    startTime?: Time;
    status: RewardClaimStatus;
    reward: string;
    endTime?: Time;
    child: Principal;
}
export interface UserProfile {
    displayName: string;
}
export enum RewardClaimStatus {
    Active = "Active",
    Approved = "Approved",
    Rejected = "Rejected",
    Expired = "Expired",
    Pending = "Pending"
}
export enum RewardType {
    playRoblox = "playRoblox",
    watchNetflix = "watchNetflix",
    watchYouTube = "watchYouTube"
}
export enum TaskStatus {
    Open = "Open",
    Approved = "Approved",
    Rejected = "Rejected",
    Submitted = "Submitted"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_Parent_Unknown_Child {
    Parent = "Parent",
    Unknown = "Unknown",
    Child = "Child"
}
export enum WishStatus {
    Approved = "Approved",
    Rejected = "Rejected",
    Pending = "Pending"
}
export interface backendInterface {
    activateTimedReward(claimId: string): Promise<void>;
    addWish(title: string, price: bigint): Promise<void>;
    approveRewardClaim(claimId: string): Promise<void>;
    approveTask(taskId: string): Promise<void>;
    approveWish(wishId: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    claimReward(rewardId: string): Promise<string>;
    createDefaultRewards(): Promise<void>;
    createFamily(): Promise<string>;
    createReward(title: string, starPrice: bigint, rewardType: RewardType, durationSeconds: bigint | null): Promise<string>;
    createTask(title: string, starReward: bigint, assignedChild: Principal): Promise<string>;
    expireTimedReward(claimId: string): Promise<void>;
    generateInviteCode(): Promise<string>;
    getAllRSVPs(): Promise<Array<RSVP>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getChildren(): Promise<Array<Child>>;
    getInviteCodes(): Promise<Array<InviteCode>>;
    getNextDNSCredentials(): Promise<NextDNSCredentials | null>;
    getRewardClaims(): Promise<Array<RewardClaim>>;
    getRewards(): Promise<Array<Reward>>;
    getRole(): Promise<Variant_Parent_Unknown_Child>;
    getTasks(): Promise<Array<Task>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    joinFamily(inviteCode: string, displayName: string): Promise<void>;
    listMyWishes(): Promise<Array<Wish>>;
    listPendingWishes(): Promise<Array<Wish>>;
    rejectRewardClaim(claimId: string): Promise<void>;
    rejectTask(taskId: string): Promise<void>;
    rejectWish(wishId: bigint): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    saveNextDNSCredentials(apiKey: string, profileId: string): Promise<void>;
    seedRewardTypeDomains(): Promise<void>;
    submitRSVP(name: string, attending: boolean, inviteCode: string): Promise<void>;
    submitTask(taskId: string): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
}
