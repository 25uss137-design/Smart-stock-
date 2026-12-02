# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A non-admin user cannot self-assign `role: "admin"` during `/users/{userId}` creation or modify `role` / `status` during updates.
2. A non-admin user cannot create or delete documents in `/admins/{userId}`, `/products/{productId}`, `/suppliers/{supplierId}`, or `/shops/{shopId}`.
3. A verified staff user can only update `["quantity", "updatedAt"]` on `/products/{productId}` (and cannot alter `costPrice`, `sellingPrice`, `sku`, or `createdBy`).
4. Every `/transactions/{transactionId}` creation must reference an existing `/products/{productId}`, set `recordedBy == request.auth.uid`, use server timestamp `timestamp == request.time`, and atomically match `getAfter` product stock quantity (`newStock`).
5. User PII (`email`) is isolated in `/users/{userId}/private/info` and readable only by the owner or an admin.
6. Unverified email tokens (`email_verified == false`) cannot bypass admin email checks or perform writes.
7. All document IDs are strictly bounded (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`) and all strings have explicit `.size()` limits.
8. Every `allow list` query enforces `resource.data.shopId == 'main'` (or admin-only / self-owned check) with zero `get()`/`exists()` inside `allow list`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Registration**: Non-admin creates `/users/{uid}` with `{ role: "admin" }`.
2. **Privilege Escalation Update**: Non-admin updates `/users/{uid}` with `{ role: "admin", updatedAt: serverTime }`.
3. **Direct Admin Grant**: Non-admin writes `/admins/{uid}` directly.
4. **Unverified Admin Email Spoof**: Request with `email == "leop30357@gmail.com"` and `email_verified == false`.
5. **Staff Price Tampering**: Non-admin updates `/products/{id}` changing `sellingPrice` alongside `quantity`.
6. **Staff Product Creation / Deletion**: Non-admin creates or deletes a `/products/{id}` document.
7. **Shadow Field Injection**: Admin or staff creates `/products/{id}` with an undocumented ghost field `{ isVerified: true }`.
8. **Orphaned Transaction**: Staff creates `/transactions/{id}` referencing a non-existent `productId`.
9. **Out-of-Sync Stock Transaction**: Staff creates `/transactions/{id}` with `newStock: 99` without updating the product document in the same batch (`getAfter` mismatch).
10. **Staff Ledger Tampering**: Staff or admin attempts to update or delete an immutable `/transactions/{id}` record.
11. **PII Scraping**: Non-admin reads `/users/{otherUid}/private/info` or lists `/users`.
12. **ID Poisoning / Resource Exhaustion**: Any write to `/products/{1500_char_id}` or oversized `name` (> 140 chars).
