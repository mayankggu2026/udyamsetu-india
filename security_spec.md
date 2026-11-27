# UdyamSetu India Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `/users/{userId}` document contains PII (`email`, `displayName`) and is readable/writable strictly when `request.auth.uid == userId`.
2. **Master Gate on Subcollections**:
   - Every `/users/{userId}/dossiers/{dossierId}` document cannot exist unless parent `/users/{userId}` exists and `ownerId == userId == request.auth.uid`.
   - Every `/expertTickets/{ticketId}/messages/{messageId}` document cannot exist unless parent `/expertTickets/{ticketId}` exists, and only the ticket owner or a verified expert/admin can read or append messages.
3. **PII Isolation on Expert Tickets**: `/expertTickets/{ticketId}` stores requester phone numbers and enterprise notes; `get` and `list` are strictly restricted to `ownerId == request.auth.uid` or `isExpertAdmin()` (with `request.auth.token.email_verified == true` verified on every check).
4. **Tiered Updates & Terminal Locking**:
   - Once an `ExpertTicket` reaches `status == 'resolved'`, updates are locked.
   - Ticket owners may only create with `status == 'queued'` and update `topic`, `preferredSlot`, `notes`, `updatedAt`.
   - Only verified MSME experts/admins may update `status`, `assignedExpertName`, `assignedExpertEmail`, `updatedAt`.
5. **Immutability & Temporal Integrity**: `uid`, `ownerId`, `id`, `ticketId`, `ticketOwnerId`, `senderUid`, and `createdAt` cannot change after creation; timestamps must equal `request.time`.
6. **Email Verification & Strict Field Bounds**: All writes enforce `request.auth.token.email_verified == true`, exact key allowlists (`hasAll` + `hasOnly`), `.size()` bounds on every string, and regex `isValidId()`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1/dossiers/d1` or `/expertTickets/t1` (`request.auth == null`).
2. **Cross-user get** by `u2` on `/users/u1` or `/expertTickets/t1` owned by `u1`.
3. **Cross-user list** by `u2` on `/expertTickets` querying all users' phone numbers.
4. **Identity spoofing create** by `u1` with `ownerId: "u2"` in `/users/u1/dossiers/d1` or `/expertTickets/t1`.
5. **Unverified email write** (`request.auth.token.email_verified == false`) attempting create/update on `/expertTickets/t1`.
6. **Self-escalating ticket status** by founder `u1` creating `/expertTickets/t1` with `status: "resolved"` or updating `status: "connected"`.
7. **Shadow field update** adding `extraProp: "hack"` in `/users/u1/dossiers/d1` or `/expertTickets/t1`.
8. **ID Poisoning** with 300-char or `/` containing `ticketId` / `messageId` (`isValidId` fails).
9. **Immutable field tampering** changing `createdAt`, `ownerId`, or modifying an immutable chat message in `/expertTickets/t1/messages/m1`.
10. **Fake client timestamp** setting `updatedAt` or `createdAt` to a custom past timestamp instead of `request.time`.
11. **Value poisoning** setting `notes` > 1200 chars, `body` > 1500 chars, or invalid `deskCategory: "admin"`.
12. **Orphaned subcollection create** in `/expertTickets/nonexistent/messages/m1` or cross-owner chat injection (`senderRole: "expert"` by non-admin `u2`).
