# Firestore Security Specification — Smart Store Price Manager

## 1. Data Invariants

1. **Admin-Only Mutations**: Only verified store administrators (`mohammadakeem22@gmail.com` with `email_verified == true` or documents in `/admins/{uid}`) may create, update, or delete `categories`, `products`, `priceHistory`, or `workers`.
2. **Referential Integrity on Products**: Every product document must reference an existing `categoryId` in `/categories/{categoryId}` (enforced via `exists()` / `existsAfter()`).
3. **Immutable Audit Trail**: `priceHistory` entries cannot be updated by any client and must reference a valid `productId` (`existsAfter()`).
4. **Measurement Unit Protection During Price Change**: A dedicated price-change action must preserve `measurementType` and `unitLabel` unchanged.
5. **PII Isolation**: `/workers/{workerId}` contains staff emails and is readable only by admins or the worker whose verified email matches `resource.data.email`.
6. **Temporal Integrity & Strict Schema**: All `createdAt`, `updatedAt`, and `changedAt` fields must equal `request.time`; shadow/ghost keys and oversized payloads are rejected via `hasOnly` and explicit size bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Worker creates a product** (`POST /products/p1` by non-admin worker UID).
2. **Worker updates product price** (`PATCH /products/p1` `{ currentPrice: 1 }` by worker UID).
3. **Worker deletes a category** (`DELETE /categories/cat_rice` by worker UID).
4. **Unverified email spoofing admin** (`request.auth.token.email == 'mohammadakeem22@gmail.com'`, `email_verified: false`).
5. **Shadow field injection on product create** (admin sends `{ ...validProduct, isAdminOverride: true }`).
6. **ID poisoning with oversized document ID** (`POST /products/<200-char-invalid-id!@#>`).
7. **Client-forged timestamp on price history** (`changedAt: '2020-01-01T00:00:00Z'` instead of `request.time`).
8. **Worker scrapes all worker emails** (`LIST /workers` by non-admin worker).
9. **Orphaned product creation** (`categoryId: 'non_existent_category'` where `/categories/non_existent_category` does not exist).
10. **Negative or zero price poisoning** (`currentPrice: -50` or `currentPrice: 0`).
11. **Self-promotion to admin** (`POST /admins/{workerUid}` by worker UID).
12. **Tampering with existing price history** (`PATCH /priceHistory/{id}` `{ oldPrice: 999 }` by any user).
