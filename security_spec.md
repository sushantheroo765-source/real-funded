# Security Specification — Real Funded

## 1. Data Invariants
1. **Identity & PII Isolation**: `/users/{userId}` documents contain trader `email` and `points`. Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or mutate their profile. Blanket `list` on `/users` is denied.
2. **Points & Telegram Claim Integrity**: A newly created `/users/{userId}` document must initialize `points == 0`, `telegramClaimed == false`, and `claimedRewards == []`. Reward points can only increment by `+1000` once when `telegramClaimed` transitions from `false` to `true`, and can only decrement by exact reward cost (`1000`, `1500`, `2500`, `5000`) when redeeming a reward.
3. **Account Ownership & Master Gate**: Every `/users/{userId}/accounts/{accountId}` must have `ownerId == userId == request.auth.uid` and an existing parent `/users/{userId}` document.
4. **Trade Ownership & Terminal Locking**: Every `/users/{userId}/accounts/{accountId}/trades/{tradeId}` must reference an existing parent account owned by `userId`. Once a trade reaches `status == 'closed'`, it is immutable.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user profile read**: User B attempts `get(/users/userA)` -> Denied.
2. **Users collection scrape**: Any user attempts `list(/users)` -> Denied.
3. **Unverified email write**: User with `email_verified: false` attempts `set(/users/uid, ...)` -> Denied.
4. **Arbitrary points minting on create**: User creates profile with `points: 50000` -> Denied.
5. **Double Telegram claim**: User with `telegramClaimed: true` attempts `claimTelegram` update again -> Denied.
6. **Shadow field injection**: User sends `isAdmin: true` or `role: "admin"` inside profile or account payload -> Denied via `hasOnly`.
7. **ID poisoning**: User attempts to write document with `accountId` > 64 chars or containing `/` / `$` -> Denied via `isValidId`.
8. **Negative lot size trade**: User attempts to create trade with `lots: -5` -> Denied.
9. **Spoofed ownerId on account**: User A attempts to create `/users/userA/accounts/acc1` with `ownerId: "userB"` -> Denied.
10. **Mutating closed trade**: User attempts to change `pnl` on a trade where `existing().status == 'closed'` -> Denied.
11. **Client timestamp forgery**: User passes custom `createdAt` not equal to `request.time` -> Denied.
12. **Free 5K account creation without parent user**: Creating trade or account without parent doc existing -> Denied via `exists()`.
