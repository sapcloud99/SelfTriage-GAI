# SelfTriage Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document under `/users/{userId}`, `/users/{userId}/moodLogs/{moodLogId}`, and `/users/{userId}/journalEntries/{entryId}` is readable and writable ONLY by the authenticated, email-verified user whose `request.auth.uid == userId` and `ownerId == request.auth.uid`.
2. **Master Gate Parent Integrity**: A `moodLog` or `journalEntry` cannot be created unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Identity & Creation Timestamps**: `ownerId` and `createdAt` can never change on update. `createdAt == request.time` on create; `updatedAt == request.time` on update.
4. **No Shadow Fields or Oversized Payloads**: Every `create` enforces `hasAll` + `hasOnly`; every `update` uses action-scoped `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`. Every string and list has an explicit `.size()` bound.
5. **No Blanket Collection Reads**: Default-deny catch-all at root; `allow list` on subcollections explicitly enforces `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/alice/moodLogs/m1`.
2. **Unverified email write** where `request.auth.token.email_verified == false`.
3. **Cross-user read** where user `bob` attempts `get` or `list` on `/users/alice/journalEntries`.
4. **Identity spoofing** where `alice` writes a `moodLog` under `/users/alice/moodLogs/m1` with `ownerId: "bob"`.
5. **Shadow field injection** on `/users/alice` create/update including ghost field `isAdmin: true`.
6. **ID poisoning** creating `/users/alice/moodLogs/bad$id..with..spaces` or a >128-char ID.
7. **Orphaned subcollection write** creating `/users/alice/moodLogs/m1` before `/users/alice` exists.
8. **Timestamp forgery** creating a `moodLog` with a backdated client `createdAt` != `request.time`.
9. **Immortal field mutation** updating `/users/alice/journalEntries/j1` with a modified `createdAt` or `ownerId`.
10. **Value poisoning** updating `moodScore` to `"high"` or `999` (outside 1..5) or `reflectionBody` > 5000 chars.
11. **Array flooding** setting `triedSources` on `/users/alice` to 35 elements (max 30) or non-string first element `[123]`.
12. **Client-side mutation of unallowed collection** writing to `/admins/alice` or `/public/dump`.
