# Specification

## Summary
**Goal:** Fix the NextDNS reward approval flow in EarnYouWish Lite by wiring up real backend API calls, canister-stored credentials, and IC canister timers to automatically re-block YouTube after 15 minutes.

**Planned changes:**
- Add `saveNextDNSCredentials` and `getNextDNSCredentials` endpoints to the Motoko canister to store NextDNS Profile ID and API Key per parent principal
- Add a Settings tab on the parent dashboard to enter and save NextDNS credentials via the canister
- When a parent approves a "Watch YouTube" reward claim, the canister calls the NextDNS API to remove YouTube from the blocklist; on success the claim is marked approved, on failure the claim is reverted to pending and an error is returned
- After a successful YouTube unblock, the canister sets a 15-minute IC canister timer that calls the NextDNS API to re-add YouTube to the blocklist and marks the claim as expired
- On the parent Approvals tab, show a "YouTube Unblocked" badge and a 15-minute countdown on approved Watch YouTube claim cards
- Display a specific error message on the claim card when approval fails due to a NextDNS error, instructing the parent to check Settings
- Model reward types as an extensible variant/enum in the backend (e.g., `#watchYouTube`, `#watchNetflix`, `#playRoblox`) with per-type domain mappings

**User-visible outcome:** Parents can save their NextDNS credentials in a Settings tab, approve Watch YouTube rewards to automatically unblock YouTube via the NextDNS API, see a live countdown until YouTube is re-blocked, and receive clear error feedback if the NextDNS integration fails.
