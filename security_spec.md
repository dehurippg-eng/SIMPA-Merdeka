# Security Specification — SIMPA Merdeka Firestore Rules

## 1. Data Invariants
1. **Verified Email Gate**: Every authenticated read/write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **RBAC Integrity (No Self-Escalation)**: Users cannot create `role: "admin"` unless their verified email matches the bootstrapped admin (`dehurippg@gmail.com`) or they hold an active `teacher_invites` document with `role == "admin"` verified via `get()`. Users updating their own profile cannot modify `role`, `permissions`, or `status`, and self-service email migration (`migratedFromUid`) atomically enforces matching `role` and `permissions` via `get(/users/uid)` and `getAfter()`.
3. **PII Isolation**: `/users/{userId}` and `/teacher_invites/{inviteId}` can only be read (`get`) by the owning user (`uid`, verified `email`, or `migratedFromUid == request.auth.uid`) or an active Admin. Only Admins may `list` users or invites.
4. **Ownership & Immutability**: All user-authored documents (`modules`, `kktp_records`, `students`, `attendance_sessions`, `grade_sheets`, `exam_packages`, `cp_atp`, `kaldik_events`) must set `ownerId == request.auth.uid` on create and keep `ownerId` and `createdAt` immutable on update.
5. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Strict Keys & Size Bounds**: Every collection enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, `isValidId(docId)`, and bounded string/array sizes (including optional per-teacher school identity fields `schoolName`, `schoolAddress`, `schoolCity`, `principalName`, `principalNip` on `users`/`teacher_invites` and `schoolCity` on `modules`).
7. **Secure List Queries**: Every `allow list` rule evaluates `resource.data` directly (e.g., `resource.data.ownerId == request.auth.uid`) with zero `get()`/`exists()` O(n) calls.

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated read/write to `/users/{uid}` or `/modules/{id}`.
2. User with `email_verified: false` spoofing admin email `dehurippg@gmail.com`.
3. Non-admin teacher attempting `create` on `/users/{uid}` with `role: "admin"`.
4. Non-admin teacher attempting `update` on `/users/{uid}` changing `permissions` or `status`.
5. User A attempting `get` on `/users/{userB}` (PII leak).
6. Non-admin teacher attempting `list` on `/users` or `/teacher_invites`.
7. Attacker injecting a ghost field (`isVerified: true`) into `/modules/{id}` create or update.
8. Teacher A creating a `/modules/{id}` document with `ownerId: "teacherB"`.
9. Teacher A updating `/modules/{id}` and mutating `ownerId` or `createdAt`.
10. Attacker writing a 200-char invalid document ID containing `/` or spaces (`../admin`).
11. Attacker passing client-forged `createdAt` timestamp instead of `request.time`.
12. Suspended user attempting to reactivate their own `status: "active"` or write to `/modules`.
