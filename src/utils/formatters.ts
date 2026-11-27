import type { Timestamp } from 'firebase/firestore';
import { MEASUREMENT_OPTIONS, MeasurementType, type CalculatorKind } from '../types/store';

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface IndianDateTimeParts {
  dateIndian: string; // DD/MM/YYYY
  timeIndian: string; // hh:mm AM/PM
  isoDate: string;    // YYYY-MM-DD in Asia/Kolkata
  readableDate: string; // 27 November 2026
}

export function getIndianDateTimeParts(inputDate: Date = new Date()): IndianDateTimeParts {
  const tz = 'Asia/Kolkata';

  const dateParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(inputDate);

  const day = dateParts.find((p) => p.type === 'day')?.value ?? '01';
  const month = dateParts.find((p) => p.type === 'month')?.value ?? '01';
  const year = dateParts.find((p) => p.type === 'year')?.value ?? '2026';

  const dateIndian = `${day}/${month}/${year}`;
  const isoDate = `${year}-${month}-${day}`;

  const timeIndian = new Intl.DateTimeFormat('en-IN', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
    .format(inputDate)
    .toUpperCase();

  const readableDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: tz,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(inputDate);

  return { dateIndian, timeIndian, isoDate, readableDate };
}

export function formatTimestampToIndian(ts: Timestamp | Date | null | undefined): IndianDateTimeParts {
  if (!ts) {
    return getIndianDateTimeParts(new Date());
  }
  const d = ts instanceof Date ? ts : typeof ts.toDate === 'function' ? ts.toDate() : new Date();
  return getIndianDateTimeParts(d);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${Date.now()}_${rand}`;
}

export function getMeasurementMeta(type: MeasurementType): {
  label: string;
  shortUnit: string;
  calculatorKind: CalculatorKind;
  baseFactorToSmallUnit: number;
} {
  const found = MEASUREMENT_OPTIONS.find((m) => m.type === type);
  return {
    label: found?.label ?? 'Custom unit',
    shortUnit: found?.shortUnit ?? 'Unit',
    calculatorKind: found?.calculatorKind ?? 'count',
    baseFactorToSmallUnit: found?.baseFactorToSmallUnit ?? 1,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
