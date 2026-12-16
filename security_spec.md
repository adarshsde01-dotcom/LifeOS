# LIFEOS Firestore Security Specification

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document in `/users/{userId}` and all subcollections (`habits`, `habitLogs`, `sleepLogs`, `activityLogs`, `subjects`, `studySessions`, `transactions`, `reminders`, `preferences`) belongs exclusively to `userId == request.auth.uid`. Cross-user reads, lists, or writes are strictly forbidden.
2. **Identity Integrity**: Every document's `userId` field must strictly match `request.auth.uid` on create and remain immutable on update.
3. **Immutable Creation Timestamps & Server Time**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable on update and `updatedAt` must equal `request.time` on update.
4. **Strict Field Allowlists & Bounded Sizes**: No shadow/ghost fields allowed (`keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update). All strings enforce `.size()` limits and regex patterns where applicable; all numeric metrics enforce domain bounds.
5. **Valid Path IDs**: Every document ID path variable must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/alice/habits/h1` with `auth = null`.
2. **Cross-Tenant Read**: `GET /users/alice/transactions/t1` with `auth.uid = "bob"`.
3. **Cross-Tenant List**: `LIST /users/alice/reminders` with `auth.uid = "bob"`.
4. **Identity Spoofing on Create**: `CREATE /users/alice/habits/h1` as `alice` with `{ userId: "bob", ... }`.
5. **Shadow Field Injection**: `CREATE /users/alice/habits/h1` as `alice` with `{ ..., isAdmin: true }`.
6. **Fake Client Timestamp**: `CREATE /users/alice/sleepLogs/s1` as `alice` with `{ ..., createdAt: "2020-01-01T00:00:00Z" }`.
7. **Immutable Field Mutation**: `UPDATE /users/alice/transactions/t1` mutating `userId` or `createdAt`.
8. **Type Poisoning**: `CREATE /users/alice/transactions/t1` with `amount: "9999"` (string instead of number) or `amount: -50`.
9. **Resource Exhaustion (1MB String)**: `CREATE /users/alice/reminders/r1` with `title` of 5,000 characters.
10. **Path ID Poisoning**: `CREATE /users/alice/habits/<1500-char-id>` exceeding 128 chars or containing invalid symbols.
11. **Unbounded Array Attack**: `CREATE /users/alice/habits/h1` with `customDays` containing 50 elements or non-integers.
12. **Out-of-Enum Category/Type**: `CREATE /users/alice/transactions/t1` with `type: "crypto_scam"` or `currency: "XYZ"`.
