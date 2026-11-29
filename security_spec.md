# Firestore Security Specification — Smart Store Price Manager

## 1. Data Invariants

1. **Passcode-Gated Store Admin**: Google Sign-In is disabled; store administration is gated by a server-verified scrypt passcode (`POST /api/admin/verify-passcode`) issuing short-lived HMAC-SHA256 unlock tokens (`X-Admin-Unlock-Token`). Legacy `/admins/{uid}` documents are permanently locked (`allow read, write: if false;`).
2. **Referential Integrity on Products**: Every product document must reference an existing `categoryId` in `/categories/{categoryId}` (enforced via `existsAfter()`).
3. **Immutable Audit Trail (Zero PII)**: `priceHistory` entries cannot be updated by any client, must reference a valid `productId` (`existsAfter()`), and enforce `changedBy == 'store-admin'` with `changedByEmail == ''`.
4. **Measurement Unit Protection During Price Change**: A dedicated price-change action must preserve `measurementType` and `unitLabel` unchanged.
5. **Temporal Integrity & Strict Schema**: All `createdAt`, `updatedAt`, and `changedAt` fields must equal `request.time`; shadow/ghost keys, tenant escapes (`storeId != 'main-store'`), and oversized payloads are rejected via `hasAll`, `hasOnly`, and explicit bounds.

## 2. Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Shadow field injection on product create** (`{ ...validProduct, isAdminOverride: true }`).
2. **ID poisoning with oversized/invalid document ID** (`POST /products/<150-char-invalid-id!@#>`).
3. **Client-forged timestamp on price history** (`changedAt: '2020-01-01T00:00:00Z'` instead of `request.time`).
4. **Orphaned product creation** (`categoryId: 'non_existent_category'` where `/categories/non_existent_category` does not exist).
5. **Negative or zero price poisoning** (`currentPrice: -50` or `currentPrice: 0`).
6. **Legacy `/admins/{uid}` write attempt** (`POST /admins/any_uid`).
7. **Tampering with existing price history** (`PATCH /priceHistory/{id}` `{ oldPrice: 999 }`).
8. **Email PII injection in priceHistory** (`changedByEmail: 'owner@example.com'`).
9. **Tenant escape attempt** (`storeId: 'other-store'`).
10. **Changing measurement unit during dedicated price update** (`unitLabel` altered alongside price-only update).
