import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError } from '../firebase/config';
import {
  MAX_CATEGORY_NAME_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_IMAGE_DATA_LENGTH,
  MAX_NAME_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MeasurementType,
  OperationType,
  STORE_ID,
  VALID_ID_REGEX,
  type StoreCategory,
  type StoreProduct,
  type WorkerAccount,
} from '../types/store';
import {
  generateSafeId,
  getIndianDateTimeParts,
  getMeasurementMeta,
  roundCurrency,
} from '../utils/formatters';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function assertValidId(id: string): string {
  if (!id || !VALID_ID_REGEX.test(id)) {
    return generateSafeId('doc');
  }
  return id.slice(0, 64);
}

export interface CategoryInput {
  name: string;
  iconName: string;
  imageUrl: string;
  sortOrder?: number;
}

export async function createCategory(input: CategoryInput, adminUser: User): Promise<string> {
  const id = generateSafeId('cat');
  const path = `categories/${id}`;
  const cleanName = clampString(input.name, MAX_CATEGORY_NAME_LENGTH);
  if (!cleanName) throw new Error('Category name is required.');

  try {
    await setDoc(doc(db, 'categories', id), {
      id,
      storeId: STORE_ID,
      name: cleanName,
      iconName: clampString(input.iconName || 'Package', 40),
      imageUrl: (input.imageUrl || '').slice(0, MAX_IMAGE_DATA_LENGTH),
      sortOrder: typeof input.sortOrder === 'number' ? Math.max(0, Math.min(10000, input.sortOrder)) : 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: adminUser.uid,
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  category: StoreCategory,
  updates: Partial<CategoryInput>,
  relatedProducts: StoreProduct[],
  adminUser: User
): Promise<void> {
  const path = `categories/${category.id}`;
  const newName = updates.name !== undefined ? clampString(updates.name, MAX_CATEGORY_NAME_LENGTH) : category.name;
  if (!newName) throw new Error('Category name cannot be empty.');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'categories', category.id), {
      name: newName,
      iconName: clampString(updates.iconName ?? category.iconName, 40),
      imageUrl: (updates.imageUrl ?? category.imageUrl).slice(0, MAX_IMAGE_DATA_LENGTH),
      sortOrder: typeof updates.sortOrder === 'number' ? updates.sortOrder : category.sortOrder,
      updatedAt: serverTimestamp(),
    });

    if (newName !== category.name) {
      for (const p of relatedProducts) {
        batch.update(doc(db, 'products', p.id), {
          categoryId: category.id,
          categoryName: newName,
          updatedAt: serverTimestamp(),
          updatedBy: adminUser.uid,
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryWithReassignment(
  categoryId: string,
  targetCategory: StoreCategory | null,
  affectedProducts: StoreProduct[],
  adminUser: User
): Promise<void> {
  const path = `categories/${categoryId}`;
  if (affectedProducts.length > 0 && !targetCategory) {
    throw new Error('Select a destination category to reassign existing products.');
  }

  try {
    const batch = writeBatch(db);
    for (const product of affectedProducts) {
      batch.update(doc(db, 'products', product.id), {
        categoryId: targetCategory!.id,
        categoryName: clampString(targetCategory!.name, MAX_CATEGORY_NAME_LENGTH),
        updatedAt: serverTimestamp(),
        updatedBy: adminUser.uid,
      });
    }
    batch.delete(doc(db, 'categories', categoryId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface ProductInput {
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  currentPrice: number;
  measurementType: MeasurementType;
  customUnitLabel?: string;
  imageUrl: string;
  inStock?: boolean;
}

export async function createProduct(input: ProductInput, adminUser: User): Promise<string> {
  const id = generateSafeId('prod');
  const path = `products/${id}`;
  const cleanName = clampString(input.name, MAX_NAME_LENGTH);
  if (!cleanName) throw new Error('Product name is required.');

  const price = roundCurrency(Number(input.currentPrice));
  if (!Number.isFinite(price) || price <= 0 || price > 10000000) {
    throw new Error('Enter a valid price greater than 0.');
  }

  const unitLabel =
    input.measurementType === MeasurementType.CUSTOM
      ? clampString(input.customUnitLabel || '', MAX_UNIT_LABEL_LENGTH)
      : getMeasurementMeta(input.measurementType).shortUnit;

  if (!unitLabel) {
    throw new Error('Enter a custom measurement unit.');
  }

  const nowParts = getIndianDateTimeParts(new Date());

  try {
    await setDoc(doc(db, 'products', id), {
      id,
      storeId: STORE_ID,
      name: cleanName,
      nameLower: cleanName.toLowerCase(),
      description: clampString(input.description || '', MAX_DESCRIPTION_LENGTH),
      categoryId: assertValidId(input.categoryId),
      categoryName: clampString(input.categoryName, MAX_CATEGORY_NAME_LENGTH),
      currentPrice: price,
      previousPrice: price,
      priceChange: 0,
      measurementType: input.measurementType,
      unitLabel,
      imageUrl: (input.imageUrl || '').slice(0, MAX_IMAGE_DATA_LENGTH),
      inStock: input.inStock !== false,
      dateAddedIndian: nowParts.dateIndian,
      dateUpdatedIndian: nowParts.dateIndian,
      timeUpdatedIndian: nowParts.timeIndian,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: adminUser.uid,
      updatedBy: adminUser.uid,
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProductDetails(
  existing: StoreProduct,
  input: ProductInput,
  adminUser: User
): Promise<void> {
  const path = `products/${existing.id}`;
  const cleanName = clampString(input.name, MAX_NAME_LENGTH);
  if (!cleanName) throw new Error('Product name is required.');

  const newPrice = roundCurrency(Number(input.currentPrice));
  if (!Number.isFinite(newPrice) || newPrice <= 0 || newPrice > 10000000) {
    throw new Error('Enter a valid price greater than 0.');
  }

  const unitLabel =
    input.measurementType === MeasurementType.CUSTOM
      ? clampString(input.customUnitLabel || '', MAX_UNIT_LABEL_LENGTH)
      : getMeasurementMeta(input.measurementType).shortUnit;

  if (!unitLabel) {
    throw new Error('Enter a custom measurement unit.');
  }

  const nowParts = getIndianDateTimeParts(new Date());
  const priceChanged = Math.abs(newPrice - existing.currentPrice) > 0.001;
  const previousPrice = priceChanged ? existing.currentPrice : existing.previousPrice;
  const priceChange = priceChanged
    ? roundCurrency(newPrice - existing.currentPrice)
    : existing.priceChange;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', existing.id), {
      name: cleanName,
      nameLower: cleanName.toLowerCase(),
      description: clampString(input.description || '', MAX_DESCRIPTION_LENGTH),
      categoryId: assertValidId(input.categoryId),
      categoryName: clampString(input.categoryName, MAX_CATEGORY_NAME_LENGTH),
      currentPrice: newPrice,
      previousPrice,
      priceChange,
      measurementType: input.measurementType,
      unitLabel,
      imageUrl: (input.imageUrl || '').slice(0, MAX_IMAGE_DATA_LENGTH),
      inStock: input.inStock !== undefined ? input.inStock : (existing.inStock !== false),
      dateUpdatedIndian: nowParts.dateIndian,
      timeUpdatedIndian: nowParts.timeIndian,
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid,
    });

    if (priceChanged) {
      const histId = generateSafeId('hist');
      batch.set(doc(db, 'priceHistory', histId), {
        id: histId,
        storeId: STORE_ID,
        productId: existing.id,
        productName: cleanName,
        unitLabel,
        oldPrice: existing.currentPrice,
        newPrice,
        difference: roundCurrency(newPrice - existing.currentPrice),
        dateIndian: nowParts.dateIndian,
        timeIndian: nowParts.timeIndian,
        isoDate: nowParts.isoDate,
        changedAt: serverTimestamp(),
        changedBy: adminUser.uid,
        changedByEmail: clampString(adminUser.email || '', 120),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateProductPriceOnly(
  product: StoreProduct,
  newPriceRaw: number,
  adminUser: User
): Promise<{ difference: number; oldPrice: number; newPrice: number }> {
  const path = `products/${product.id}`;
  const newPrice = roundCurrency(Number(newPriceRaw));
  if (!Number.isFinite(newPrice) || newPrice <= 0 || newPrice > 10000000) {
    throw new Error('Enter a valid price greater than 0.');
  }

  const oldPrice = product.currentPrice;
  const difference = roundCurrency(newPrice - oldPrice);
  if (Math.abs(difference) < 0.001) {
    throw new Error('New price is the same as the current price.');
  }

  const nowParts = getIndianDateTimeParts(new Date());
  const histId = generateSafeId('hist');

  try {
    const batch = writeBatch(db);
    // Dedicated price update preserves measurementType & unitLabel strictly
    batch.update(doc(db, 'products', product.id), {
      currentPrice: newPrice,
      previousPrice: oldPrice,
      priceChange: difference,
      dateUpdatedIndian: nowParts.dateIndian,
      timeUpdatedIndian: nowParts.timeIndian,
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid,
    });

    batch.set(doc(db, 'priceHistory', histId), {
      id: histId,
      storeId: STORE_ID,
      productId: product.id,
      productName: clampString(product.name, MAX_NAME_LENGTH),
      unitLabel: clampString(product.unitLabel, MAX_UNIT_LABEL_LENGTH),
      oldPrice,
      newPrice,
      difference,
      dateIndian: nowParts.dateIndian,
      timeIndian: nowParts.timeIndian,
      isoDate: nowParts.isoDate,
      changedAt: serverTimestamp(),
      changedBy: adminUser.uid,
      changedByEmail: clampString(adminUser.email || '', 120),
    });

    await batch.commit();
    return { difference, oldPrice, newPrice };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteProductsBulk(productIds: string[]): Promise<void> {
  if (productIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of productIds) {
      batch.delete(doc(db, 'products', id));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'products/bulk');
  }
}

export async function updateProductStockStatus(
  productId: string,
  inStock: boolean,
  adminUser: User
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      inStock: Boolean(inStock),
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function clearAllPriceHistory(historyIds: string[]): Promise<void> {
  if (historyIds.length === 0) return;
  try {
    const chunkSize = 400;
    for (let i = 0; i < historyIds.length; i += chunkSize) {
      const slice = historyIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const id of slice) {
        batch.delete(doc(db, 'priceHistory', id));
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'priceHistory/clearAll');
  }
}

export interface WorkerInput {
  displayName: string;
  stationLabel: string;
  contactInfo: string;
  active: boolean;
}

export async function saveWorkerRecord(
  input: WorkerInput,
  existing: WorkerAccount | null,
  adminUser: User
): Promise<string> {
  const id = existing ? existing.id : generateSafeId('worker');
  const path = `workers/${id}`;
  const cleanName = clampString(input.displayName, 60);
  const cleanStation = clampString(input.stationLabel, 60);
  const cleanContact = clampString(input.contactInfo || '', 120);

  if (!cleanName || !cleanStation) {
    throw new Error('Worker name and station / role are required.');
  }

  try {
    if (existing) {
      await updateDoc(doc(db, 'workers', id), {
        displayName: cleanName,
        stationLabel: cleanStation,
        email: cleanContact,
        active: Boolean(input.active),
        updatedAt: serverTimestamp(),
        managedBy: adminUser.uid,
      });
    } else {
      await setDoc(doc(db, 'workers', id), {
        id,
        storeId: STORE_ID,
        displayName: cleanName,
        stationLabel: cleanStation,
        email: cleanContact,
        active: Boolean(input.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        managedBy: adminUser.uid,
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteWorkerRecord(workerId: string): Promise<void> {
  const path = `workers/${workerId}`;
  try {
    await deleteDoc(doc(db, 'workers', workerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedInitialStoreData(adminUser: User): Promise<void> {
  const nowParts = getIndianDateTimeParts(new Date());
  const batch = writeBatch(db);

  const seedCategories = [
    {
      id: 'cat_rice',
      name: 'Rice',
      iconName: 'Wheat',
      imageUrl: '/src/assets/images/product_basmati_rice_1795800239037.jpg',
      sortOrder: 1,
    },
    {
      id: 'cat_oil',
      name: 'Oil',
      iconName: 'Droplets',
      imageUrl: '/src/assets/images/product_cooking_oil_1795800238135.jpg',
      sortOrder: 2,
    },
    {
      id: 'cat_snacks',
      name: 'Snacks',
      iconName: 'Cookie',
      imageUrl: '/src/assets/images/product_snacks_biscuits_1795800238663.jpg',
      sortOrder: 3,
    },
    {
      id: 'cat_biscuits',
      name: 'Biscuits',
      iconName: 'Croissant',
      imageUrl: '/src/assets/images/product_snacks_biscuits_1795800238663.jpg',
      sortOrder: 4,
    },
    {
      id: 'cat_drinks',
      name: 'Drinks',
      iconName: 'CupSoda',
      imageUrl: '/src/assets/images/product_beverages_drinks_1795800239243.jpg',
      sortOrder: 5,
    },
    {
      id: 'cat_vegetables',
      name: 'Vegetables',
      iconName: 'Carrot',
      imageUrl: '/src/assets/images/product_fresh_vegetables_1795800238626.jpg',
      sortOrder: 6,
    },
    {
      id: 'cat_fruits',
      name: 'Fruits',
      iconName: 'Apple',
      imageUrl: '',
      sortOrder: 7,
    },
    {
      id: 'cat_household',
      name: 'Household',
      iconName: 'Home',
      imageUrl: '',
      sortOrder: 8,
    },
    {
      id: 'cat_personal_care',
      name: 'Personal Care',
      iconName: 'Sparkles',
      imageUrl: '',
      sortOrder: 9,
    },
  ];

  for (const c of seedCategories) {
    batch.set(doc(db, 'categories', c.id), {
      id: c.id,
      storeId: STORE_ID,
      name: c.name,
      iconName: c.iconName,
      imageUrl: c.imageUrl,
      sortOrder: c.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: adminUser.uid,
    });
  }

  const seedProducts = [
    {
      id: 'prod_basmati_rice',
      name: 'Basmati Rice',
      description: 'Aged long-grain aromatic basmati rice, ideal for daily meals and biryani.',
      categoryId: 'cat_rice',
      categoryName: 'Rice',
      currentPrice: 85,
      previousPrice: 80,
      priceChange: 5,
      measurementType: MeasurementType.PER_KG,
      unitLabel: 'KG',
      imageUrl: '/src/assets/images/product_basmati_rice_1795800239037.jpg',
    },
    {
      id: 'prod_sunflower_oil',
      name: 'Refined Cooking Oil',
      description: 'Light pure golden cooking oil suitable for everyday Indian frying and curries.',
      categoryId: 'cat_oil',
      categoryName: 'Oil',
      currentPrice: 145,
      previousPrice: 155,
      priceChange: -10,
      measurementType: MeasurementType.PER_LITRE,
      unitLabel: 'Litre',
      imageUrl: '/src/assets/images/product_cooking_oil_1795800238135.jpg',
    },
    {
      id: 'prod_fresh_tomatoes',
      name: 'Farm Fresh Tomatoes',
      description: 'Firm ripe red hybrid tomatoes sorted daily for kitchen and salad use.',
      categoryId: 'cat_vegetables',
      categoryName: 'Vegetables',
      currentPrice: 40,
      previousPrice: 45,
      priceChange: -5,
      measurementType: MeasurementType.PER_KG,
      unitLabel: 'KG',
      imageUrl: '/src/assets/images/product_fresh_vegetables_1795800238626.jpg',
    },
    {
      id: 'prod_butter_biscuits',
      name: 'Classic Butter Biscuits',
      description: 'Crispy bakery butter tea biscuits in family pack.',
      categoryId: 'cat_biscuits',
      categoryName: 'Biscuits',
      currentPrice: 30,
      previousPrice: 30,
      priceChange: 0,
      measurementType: MeasurementType.PER_PACKET,
      unitLabel: 'Packet',
      imageUrl: '/src/assets/images/product_snacks_biscuits_1795800238663.jpg',
    },
    {
      id: 'prod_mango_drink',
      name: 'Alphonso Mango Juice',
      description: 'Chilled mango pulp beverage bottle, 500 mL serving.',
      categoryId: 'cat_drinks',
      categoryName: 'Drinks',
      currentPrice: 45,
      previousPrice: 40,
      priceChange: 5,
      measurementType: MeasurementType.PER_PIECE,
      unitLabel: 'Piece',
      imageUrl: '/src/assets/images/product_beverages_drinks_1795800239243.jpg',
    },
    {
      id: 'prod_namkeen_mix',
      name: 'Spiced Mixture Namkeen',
      description: 'Crunchy traditional savoury snack blend.',
      categoryId: 'cat_snacks',
      categoryName: 'Snacks',
      currentPrice: 55,
      previousPrice: 50,
      priceChange: 5,
      measurementType: MeasurementType.PER_250G,
      unitLabel: '250g',
      imageUrl: '/src/assets/images/product_snacks_biscuits_1795800238663.jpg',
    },
  ];

  for (const p of seedProducts) {
    batch.set(doc(db, 'products', p.id), {
      id: p.id,
      storeId: STORE_ID,
      name: p.name,
      nameLower: p.name.toLowerCase(),
      description: p.description,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      currentPrice: p.currentPrice,
      previousPrice: p.previousPrice,
      priceChange: p.priceChange,
      measurementType: p.measurementType,
      unitLabel: p.unitLabel,
      imageUrl: p.imageUrl,
      inStock: true,
      dateAddedIndian: nowParts.dateIndian,
      dateUpdatedIndian: nowParts.dateIndian,
      timeUpdatedIndian: nowParts.timeIndian,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: adminUser.uid,
      updatedBy: adminUser.uid,
    });

    if (p.priceChange !== 0) {
      const histId = `hist_seed_${p.id}`;
      batch.set(doc(db, 'priceHistory', histId), {
        id: histId,
        storeId: STORE_ID,
        productId: p.id,
        productName: p.name,
        unitLabel: p.unitLabel,
        oldPrice: p.previousPrice,
        newPrice: p.currentPrice,
        difference: p.priceChange,
        dateIndian: nowParts.dateIndian,
        timeIndian: nowParts.timeIndian,
        isoDate: nowParts.isoDate,
        changedAt: serverTimestamp(),
        changedBy: adminUser.uid,
        changedByEmail: clampString(adminUser.email || '', 120),
      });
    }
  }

  // Register current admin in /admins
  batch.set(doc(db, 'admins', adminUser.uid), {
    uid: adminUser.uid,
    email: clampString(adminUser.email || '', 120),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seedInitialStoreData');
  }
}
