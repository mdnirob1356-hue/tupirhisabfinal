# Security Specification — টুপির হিসাব (Tupir Hisab)

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document lives under `/users/{userId}/...` and may only be read or written by the authenticated user where `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **PII Protection**: Staff records contain physical addresses (`address`, `lat`, `lng`) and are strictly isolated to the owning `userId` (`get` and `list` verify `isOwner(userId)` and `resource.data.ownerId == request.auth.uid`).
3. **Referential Integrity**:
   - `transactions` with type `নেয়া` or `জমা` must reference an existing or atomically created `staff/{staffId}` document.
   - `transactions` with type `বেচা` allow standalone `staffId == 'custom_sell'` and `code == 'GENERAL'`; `কিনা` allow standalone `staffId == 'custom_buy'` and `code == 'GENERAL'`.
   - `payments` must reference an existing or atomically created `staff/{staffId}` document.
4. **Immutable Fields & Timestamps**:
   - `ownerId` and `createdAt` can never change on update.
   - `createdAt == request.time` on create; `updatedAt == request.time` on update.
   - On `payments` update, `dateISO`, `timeLabel`, `staffId`, `staffName`, and `staffInitials` are immutable; only `['type', 'amount', 'note', 'updatedAt']` may change.
   - `transactions` are append-only/deletable (no client `update`).
5. **Strict Key & Type Validation**: Every `create` verifies exact `hasAll` + `hasOnly` keys, type safety, string `.size()` limits, numeric bounds, regex patterns, and `isValidId()` on single-document operations.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-tenant read**: User B attempts `get`/`list` on `/users/{userA}/staff`.
2. **Owner spoofing on create**: User A creates a staff doc with `ownerId: userB`.
3. **Unverified email write**: Token has `email_verified: false` attempting `create` on `staff`.
4. **Shadow/Ghost field injection**: Creating a `staff` doc with extra key `isAdmin: true`.
5. **ID poisoning**: Creating a doc with a 200-character or invalid-character `staffId`.
6. **Oversized string DoW**: Creating a `payment` with `note` > 240 characters.
7. **Orphaned stock transaction**: Creating a `নেয়া` transaction referencing nonexistent `staffId: 'ghost_999'`.
8. **Standalone bypass with arbitrary code**: Creating a `বেচা` transaction with `staffId: 'custom_sell'` and `code: 'PRD-100'` instead of `'GENERAL'`.
9. **Immutable payment timestamp tamper**: Updating `payments/{id}` modifying `dateISO` or `timeLabel`.
10. **Client-forged `createdAt`**: Creating a transaction with a hardcoded past timestamp instead of `request.time`.
11. **Value poisoning on update**: Updating `payments/{id}` setting `amount: "five hundred"` or `amount: -50`.
12. **Blanket list query**: Unauthenticated or cross-user `list` query on `/users/{userId}/transactions`.

## 3. Master Relationship Map
- Master Source of Truth: `request.auth.uid == userId` path boundary + `/users/{userId}/staff/{staffId}` for referenced `staffId` documents.
- `transactions/{txId}`: owned by `userId`; `নেয়া`/`জমা` require `existsAfter` on `staff/{staffId}`; `বেচা`/`কিনা` accept standalone `custom_sell`/`custom_buy` with `code == 'GENERAL'`.
- `payments/{paymentId}`: owned by `userId`; `create` requires `existsAfter` on `staff/{staffId}`; `update` allows only `['type', 'amount', 'note', 'updatedAt']`.
- `productCodes/{codeId}` and `meta/{metaId}`: strictly owned by `userId`.
