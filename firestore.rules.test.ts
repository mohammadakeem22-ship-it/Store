/**
 * Security Rule Verification Suite — Smart Store Price Manager
 * Verifies the hardened schema and integrity attack payloads from security_spec.md.
 * Run with @firebase/rules-unit-testing against Firestore emulator when testing locally.
 */

export const SECURITY_ATTACK_PAYLOADS = [
  {
    name: '1. Shadow field injection on product create',
    operation: 'CREATE',
    path: 'products/prod_shadow',
    payload: {
      id: 'prod_shadow',
      storeId: 'main-store',
      name: 'Shadow Product',
      isAdminOverride: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. ID poisoning with invalid characters/oversized doc ID',
    operation: 'CREATE',
    path: `products/${'a'.repeat(150)}!@#`,
    payload: { id: `${'a'.repeat(150)}!@#` },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Client-forged timestamp on price history',
    operation: 'CREATE',
    path: 'priceHistory/hist_forged',
    payload: {
      id: 'hist_forged',
      storeId: 'main-store',
      productId: 'prod_basmati',
      changedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Orphaned product creation with nonexistent categoryId',
    operation: 'CREATE',
    path: 'products/prod_orphan',
    payload: {
      id: 'prod_orphan',
      storeId: 'main-store',
      categoryId: 'non_existent_category',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Negative or zero price poisoning',
    operation: 'CREATE',
    path: 'products/prod_neg',
    payload: {
      id: 'prod_neg',
      storeId: 'main-store',
      currentPrice: -50,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Legacy admins collection write attempt',
    operation: 'CREATE',
    path: 'admins/any_uid',
    payload: { uid: 'any_uid', email: 'test@store.local' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Tampering with existing price history',
    operation: 'UPDATE',
    path: 'priceHistory/hist_1',
    payload: { oldPrice: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Email PII injection in priceHistory',
    operation: 'CREATE',
    path: 'priceHistory/hist_pii',
    payload: {
      id: 'hist_pii',
      storeId: 'main-store',
      productId: 'prod_basmati',
      changedBy: 'store-admin',
      changedByEmail: 'owner@example.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Tenant escape attempt on category',
    operation: 'CREATE',
    path: 'categories/cat_escape',
    payload: {
      id: 'cat_escape',
      storeId: 'other-store',
      name: 'Rogue',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Arbitrary createdBy spoofing',
    operation: 'CREATE',
    path: 'categories/cat_actor',
    payload: {
      id: 'cat_actor',
      storeId: 'main-store',
      name: 'Fake',
      createdBy: 'arbitrary-actor',
    },
    expected: 'PERMISSION_DENIED',
  },
] as const;
