import React from 'react';
import {
  Apple,
  Carrot,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Droplets,
  Home,
  Package,
  ShoppingBasket,
  Sparkles,
  SprayCan,
  Utensils,
  Wheat,
} from 'lucide-react';

export const CATEGORY_ICON_OPTIONS = [
  { key: 'Wheat', label: 'Grains & Rice' },
  { key: 'Droplets', label: 'Oils & Liquids' },
  { key: 'Cookie', label: 'Snacks' },
  { key: 'Croissant', label: 'Biscuits & Bakery' },
  { key: 'CupSoda', label: 'Drinks' },
  { key: 'Carrot', label: 'Vegetables' },
  { key: 'Apple', label: 'Fruits' },
  { key: 'Home', label: 'Household' },
  { key: 'Sparkles', label: 'Personal Care' },
  { key: 'Coffee', label: 'Tea & Coffee' },
  { key: 'Utensils', label: 'Kitchen' },
  { key: 'SprayCan', label: 'Cleaning' },
  { key: 'ShoppingBasket', label: 'Grocery' },
  { key: 'Package', label: 'General' },
];

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  switch (name) {
    case 'Wheat':
      return <Wheat className={className} />;
    case 'Droplets':
      return <Droplets className={className} />;
    case 'Cookie':
      return <Cookie className={className} />;
    case 'Croissant':
      return <Croissant className={className} />;
    case 'CupSoda':
      return <CupSoda className={className} />;
    case 'Carrot':
      return <Carrot className={className} />;
    case 'Apple':
      return <Apple className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'Utensils':
      return <Utensils className={className} />;
    case 'SprayCan':
      return <SprayCan className={className} />;
    case 'ShoppingBasket':
      return <ShoppingBasket className={className} />;
    default:
      return <Package className={className} />;
  }
};
