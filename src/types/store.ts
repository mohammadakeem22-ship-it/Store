import type { Timestamp } from 'firebase/firestore';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export enum MeasurementType {
  PER_KG = 'per_kg',
  PER_GRAM = 'per_gram',
  PER_100G = 'per_100g',
  PER_250G = 'per_250g',
  PER_500G = 'per_500g',
  PER_PACKET = 'per_packet',
  PER_PIECE = 'per_piece',
  PER_LITRE = 'per_litre',
  PER_ML = 'per_ml',
  PER_BOX = 'per_box',
  PER_DOZEN = 'per_dozen',
  CUSTOM = 'custom',
}

export type CalculatorKind = 'weight' | 'volume' | 'count';

export interface MeasurementOption {
  type: MeasurementType;
  label: string;
  shortUnit: string;
  calculatorKind: CalculatorKind;
  baseFactorToSmallUnit?: number; // grams for weight, ml for volume
}

export const MEASUREMENT_OPTIONS: MeasurementOption[] = [
  { type: MeasurementType.PER_KG, label: 'Per KG', shortUnit: 'KG', calculatorKind: 'weight', baseFactorToSmallUnit: 1000 },
  { type: MeasurementType.PER_GRAM, label: 'Per Gram', shortUnit: 'Gram', calculatorKind: 'weight', baseFactorToSmallUnit: 1 },
  { type: MeasurementType.PER_100G, label: 'Per 100 Grams', shortUnit: '100g', calculatorKind: 'weight', baseFactorToSmallUnit: 100 },
  { type: MeasurementType.PER_250G, label: 'Per 250 Grams', shortUnit: '250g', calculatorKind: 'weight', baseFactorToSmallUnit: 250 },
  { type: MeasurementType.PER_500G, label: 'Per 500 Grams', shortUnit: '500g', calculatorKind: 'weight', baseFactorToSmallUnit: 500 },
  { type: MeasurementType.PER_PACKET, label: 'Per Packet', shortUnit: 'Packet', calculatorKind: 'count' },
  { type: MeasurementType.PER_PIECE, label: 'Per Piece', shortUnit: 'Piece', calculatorKind: 'count' },
  { type: MeasurementType.PER_LITRE, label: 'Per Litre', shortUnit: 'Litre', calculatorKind: 'volume', baseFactorToSmallUnit: 1000 },
  { type: MeasurementType.PER_ML, label: 'Per Millilitre', shortUnit: 'mL', calculatorKind: 'volume', baseFactorToSmallUnit: 1 },
  { type: MeasurementType.PER_BOX, label: 'Per Box', shortUnit: 'Box', calculatorKind: 'count' },
  { type: MeasurementType.PER_DOZEN, label: 'Per Dozen', shortUnit: 'Dozen', calculatorKind: 'count' },
  { type: MeasurementType.CUSTOM, label: 'Custom unit', shortUnit: 'Unit', calculatorKind: 'count' },
];

export enum SortOption {
  RECENT = 'recent',
  NAME_ASC = 'name_asc',
  NAME_DESC = 'name_desc',
  PRICE_LOW = 'price_low',
  PRICE_HIGH = 'price_high',
}

export enum AppTab {
  CATALOG = 'catalog',
  CALCULATOR = 'calculator',
  HISTORY = 'history',
  SETTINGS = 'settings',
}

export enum AdminSettingsSection {
  MENU = 'menu',
  CATEGORIES = 'categories',
  PRODUCTS = 'products',
  CHANGE_PRICE = 'change_price',
  DELETE_ITEMS = 'delete_items',
  OUT_OF_STOCK = 'out_of_stock',
  WORKERS = 'workers',
  PASSCODE = 'passcode',
}

// Validation constants synchronized with firebase-blueprint.json
export const STORE_ID = 'main-store';
export const ADMIN_EMAIL = 'mohammadakeem22@gmail.com';
export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const MAX_NAME_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 600;
export const MAX_CATEGORY_NAME_LENGTH = 60;
export const MAX_UNIT_LABEL_LENGTH = 32;
export const MAX_IMAGE_DATA_LENGTH = 450000;

export interface StoreCategory {
  id: string;
  storeId: string;
  name: string;
  iconName: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface StoreProduct {
  id: string;
  storeId: string;
  name: string;
  nameLower: string;
  description: string;
  categoryId: string;
  categoryName: string;
  currentPrice: number;
  previousPrice: number;
  priceChange: number;
  measurementType: MeasurementType;
  unitLabel: string;
  imageUrl: string;
  inStock?: boolean;
  dateAddedIndian: string;
  dateUpdatedIndian: string;
  timeUpdatedIndian: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;
}

export interface PriceHistoryEntry {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  unitLabel: string;
  oldPrice: number;
  newPrice: number;
  difference: number;
  dateIndian: string;
  timeIndian: string;
  isoDate: string;
  changedAt: Timestamp;
  changedBy: string;
  changedByEmail: string;
}

export interface WorkerAccount {
  id: string;
  storeId: string;
  displayName: string;
  stationLabel: string;
  email: string;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  managedBy: string;
}

export interface WorkerSessionInfo {
  id: string;
  displayName: string;
  stationLabel: string;
}

