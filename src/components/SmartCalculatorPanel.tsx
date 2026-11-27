import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Scale, Package } from 'lucide-react';
import { type StoreProduct } from '../types/store';
import { formatINR, getMeasurementMeta, roundCurrency } from '../utils/formatters';

interface SmartCalculatorPanelProps {
  product: StoreProduct;
}

export const SmartCalculatorPanel: React.FC<SmartCalculatorPanelProps> = ({ product }) => {
  const meta = useMemo(() => getMeasurementMeta(product.measurementType), [product.measurementType]);

  // Weight / Volume state
  const [subUnit, setSubUnit] = useState<'major' | 'minor'>(() =>
    product.measurementType === 'per_gram' ||
    product.measurementType === 'per_100g' ||
    product.measurementType === 'per_250g' ||
    product.measurementType === 'per_500g' ||
    product.measurementType === 'per_ml'
      ? 'minor'
      : 'major'
  );

  const [amountStr, setAmountStr] = useState<string>(() => {
    if (meta.calculatorKind === 'weight') {
      if (product.measurementType === 'per_kg') return '1';
      return String(meta.baseFactorToSmallUnit);
    }
    if (meta.calculatorKind === 'volume') {
      return product.measurementType === 'per_litre' ? '1' : '500';
    }
    return '1';
  });

  // Reset defaults when product changes
  useEffect(() => {
    if (meta.calculatorKind === 'weight') {
      if (product.measurementType === 'per_kg') {
        setSubUnit('major');
        setAmountStr('1');
      } else {
        setSubUnit('minor');
        setAmountStr(String(meta.baseFactorToSmallUnit));
      }
    } else if (meta.calculatorKind === 'volume') {
      if (product.measurementType === 'per_litre') {
        setSubUnit('major');
        setAmountStr('1');
      } else {
        setSubUnit('minor');
        setAmountStr('500');
      }
    } else {
      setAmountStr('1');
    }
  }, [product.id, product.measurementType, meta.calculatorKind, meta.baseFactorToSmallUnit]);

  const numericAmount = Math.max(0, Number(amountStr) || 0);

  const calculation = useMemo(() => {
    if (meta.calculatorKind === 'weight') {
      const pricePerGram = product.currentPrice / meta.baseFactorToSmallUnit;
      const gramsWanted = subUnit === 'major' ? numericAmount * 1000 : numericAmount;
      const total = roundCurrency(gramsWanted * pricePerGram);
      const unitDesc = subUnit === 'major' ? `${numericAmount} KG` : `${numericAmount} g`;
      const kgPrice = roundCurrency(pricePerGram * 1000);
      return {
        total,
        formula: `${unitDesc} (${formatINR(kgPrice)} / KG)`,
        presets: [
          { label: '100g', unit: 'minor' as const, val: '100' },
          { label: '250g', unit: 'minor' as const, val: '250' },
          { label: '500g', unit: 'minor' as const, val: '500' },
          { label: '1 KG', unit: 'major' as const, val: '1' },
          { label: '2.5 KG', unit: 'major' as const, val: '2.5' },
          { label: '5 KG', unit: 'major' as const, val: '5' },
        ],
        quickBreakdown: [
          { label: '100g', price: roundCurrency(100 * pricePerGram) },
          { label: '250g', price: roundCurrency(250 * pricePerGram) },
          { label: '500g', price: roundCurrency(500 * pricePerGram) },
          { label: '1 KG', price: roundCurrency(1000 * pricePerGram) },
        ],
      };
    }

    if (meta.calculatorKind === 'volume') {
      const pricePerMl = product.currentPrice / meta.baseFactorToSmallUnit;
      const mlWanted = subUnit === 'major' ? numericAmount * 1000 : numericAmount;
      const total = roundCurrency(mlWanted * pricePerMl);
      const unitDesc = subUnit === 'major' ? `${numericAmount} Litre` : `${numericAmount} mL`;
      const litrePrice = roundCurrency(pricePerMl * 1000);
      return {
        total,
        formula: `${unitDesc} (${formatINR(litrePrice)} / Litre)`,
        presets: [
          { label: '100 mL', unit: 'minor' as const, val: '100' },
          { label: '250 mL', unit: 'minor' as const, val: '250' },
          { label: '500 mL', unit: 'minor' as const, val: '500' },
          { label: '1 Litre', unit: 'major' as const, val: '1' },
          { label: '2 Litres', unit: 'major' as const, val: '2' },
        ],
        quickBreakdown: [
          { label: '100 mL', price: roundCurrency(100 * pricePerMl) },
          { label: '250 mL', price: roundCurrency(250 * pricePerMl) },
          { label: '500 mL', price: roundCurrency(500 * pricePerMl) },
          { label: '1 Litre', price: roundCurrency(1000 * pricePerMl) },
        ],
      };
    }

    // Count / Packet / Piece / Box / Dozen / Custom (NO weight calculation)
    const total = roundCurrency(numericAmount * product.currentPrice);
    return {
      total,
      formula: `${numericAmount} × ${formatINR(product.currentPrice)} / ${product.unitLabel}`,
      presets: [],
      quickBreakdown: [],
    };
  }, [meta, product.currentPrice, product.unitLabel, subUnit, numericAmount]);

  if (meta.calculatorKind === 'count') {
    const qty = Math.max(0, Math.floor(numericAmount));
    const stepQty = (delta: number) => {
      const next = Math.max(1, qty + delta);
      setAmountStr(String(next));
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Package className="w-4 h-4 text-[#2874F0]" />
            <span>Quantity Calculator</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Sold per {product.unitLabel}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => stepQty(-1)}
            className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Decrease quantity"
          >
            <Minus className="w-5 h-5" />
          </button>

          <input
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            className="flex-1 min-h-[48px] text-center font-mono-num text-xl font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            aria-label={`Quantity in ${product.unitLabel}`}
          />

          <button
            type="button"
            onClick={() => stepQty(1)}
            className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Increase quantity"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 5, 10, 12].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setAmountStr(String(n))}
              className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold cursor-pointer ${
                qty === n ? 'btn-flow-water' : 'btn-flow-glass'
              }`}
            >
              {n} {product.unitLabel}
            </button>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-sky-50/85 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {qty} × {formatINR(product.currentPrice)} / {product.unitLabel}
            </p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
              Total Payable
              {product.measurementType === 'per_dozen' ? ` (${qty * 12} pieces)` : ''}
            </p>
          </div>
          <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[#2874F0] dark:text-blue-400">
            {formatINR(roundCurrency(qty * product.currentPrice))}
          </div>
        </div>
      </div>
    );
  }

  // Weight or Volume calculator
  const majorLabel = meta.calculatorKind === 'weight' ? 'KG' : 'Litre';
  const minorLabel = meta.calculatorKind === 'weight' ? 'Grams' : 'mL';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
          <Scale className="w-4 h-4 text-[#2874F0]" />
          <span>{meta.calculatorKind === 'weight' ? 'Smart Weight Calculator' : 'Smart Volume Calculator'}</span>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setSubUnit('major');
              setAmountStr('1');
            }}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              subUnit === 'major'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {majorLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setSubUnit('minor');
              setAmountStr('250');
            }}
            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              subUnit === 'minor'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {minorLabel}
          </button>
        </div>
      </div>

      <div className="relative">
        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          placeholder={`Enter ${subUnit === 'major' ? majorLabel : minorLabel}`}
          className="w-full min-h-[48px] pl-4 pr-20 font-mono-num text-xl font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
        />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 dark:text-slate-400">
          {subUnit === 'major' ? majorLabel : minorLabel}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {calculation.presets.map((preset) => {
          const isSelected = subUnit === preset.unit && amountStr === preset.val;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setSubUnit(preset.unit);
                setAmountStr(preset.val);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                isSelected ? 'btn-flow-water' : 'btn-flow-glass'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 rounded-2xl bg-sky-50/85 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {calculation.formula}
          </p>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
            Calculated Price
          </p>
        </div>
        <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-[#2874F0] dark:text-blue-400">
          {formatINR(calculation.total)}
        </div>
      </div>

      {calculation.quickBreakdown.length > 0 && (
        <div className="grid grid-cols-4 gap-2 pt-1">
          {calculation.quickBreakdown.map((item) => (
            <div
              key={item.label}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-center"
            >
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className="font-mono-num text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {formatINR(item.price)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
