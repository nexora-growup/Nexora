# Nexora Visitor Telemetry Security Specification

## 1. Data Invariants
- Every document in `/site_visits/{visitId}` must use a bounded valid ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
- Visits are strictly non-PII (no email, IP address, phone number, or geolocation) and strictly immutable (`allow update: if false`).
- `createdAt` must equal `request.time` (`serverTimestamp()`).
- Only the verified application owner (`hsb.centre33@gmail.com` with `email_verified == true`) can `get`, `list`, or `delete` `/site_visits` records.
- Anonymous public visitors can only `create` valid, bounded `/site_visits/{visitId}` documents and can never read, list, update, or delete any document.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated `list` on `/site_visits`.
2. Unauthenticated `get` on `/site_visits/visit_123`.
3. Signed-in non-owner (`attacker@gmail.com`, verified) `list` on `/site_visits`.
4. Unverified owner spoof (`hsb.centre33@gmail.com`, `email_verified: false`) `list` on `/site_visits`.
5. Unauthenticated `create` with a shadow field (`isAdmin: true`).
6. Unauthenticated `create` missing required `createdAt` or forging a past `createdAt` timestamp (`createdAt != request.time`).
7. Unauthenticated `create` with oversized `host` string (> 100 chars) or invalid `visitId` (> 128 chars / bad characters).
8. Unauthenticated `create` with invalid `deviceType` (`"smartwatch"` instead of `mobile | tablet | desktop`).
9. Unauthenticated `create` with invalid `visitorKey` pattern (`"bad key!"`).
10. Unauthenticated or non-owner `update` on `/site_visits/visit_123`.
11. Unauthenticated or non-owner `delete` on `/site_visits/visit_123`.
12. Read/write on any undeclared collection (e.g. `/users/123` or `/admins/123`).
