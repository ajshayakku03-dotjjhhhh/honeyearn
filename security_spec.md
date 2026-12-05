# Honey Earn Security Specification

## Data Invariants
1. Every wallet document (`/users/{userId}`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`, and starts with `balance == 0`, `totalEarned == 0`, and `totalWithdrawn == 0`.
2. Regular users can never view other users' PII (`/users/{userId}` `get`/`list` restricted to owner or admin).
3. Regular users can only increase `balance` and `totalEarned` in exact lockstep by `+2` (Interstitial) or `+5` (Rewarded) per ad watch, and can never modify `totalWithdrawn`.
4. Creating a withdrawal (`/withdrawals/{withdrawalId}`) requires `tokens >= 500`, `status == 'Pending'`, and an atomic balance deduction (`getAfter(user).balance == get(user).balance - tokens`) on `/users/{uid}`.
5. Only a verified Admin (`ajshayakku03@gmail.com` with `email_verified == true` or `/admins/{uid}`) can list all withdrawals, update withdrawal `status` (`Completed` / `Returned`), or adjust user wallets/profiles.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write on `/users/{uid}` or `/withdrawals/{wid}`.
2. Unverified email (`email_verified == false`) attempting to create `/users/{uid}` or `/withdrawals/{wid}`.
3. Spoofed user creation with starting `balance: 5000` instead of `0`.
4. Owner attempting to increment `balance` by `+1000` in a single ad update.
5. Owner attempting to set `totalWithdrawn: 500` directly on `/users/{uid}`.
6. Owner injecting a shadow field (`isAdmin: true`) during `/users/{uid}` create or update.
7. Non-owner attempting `get` on another user's `/users/{otherUid}` wallet (PII leak).
8. Non-admin attempting `list` on `/withdrawals` without `where('userId', '==', auth.uid)`.
9. User submitting `/withdrawals/{wid}` with `tokens: 100` (below minimum 500) or `status: 'Completed'`.
10. User submitting `/withdrawals/{wid}` without atomically deducting tokens from `/users/{uid}` (`getAfter` violation).
11. Regular user updating `/withdrawals/{wid}` `status` from `'Pending'` to `'Completed'` or `'Returned'`.
12. User forging client-provided `createdAt` / `updatedAt` timestamps instead of `request.time`, or poisoning doc IDs > 128 chars.
