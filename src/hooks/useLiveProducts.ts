'use client';

import { useState, useEffect, useCallback } from 'react';
import { Product } from '@/types';
import { PRODUCTS } from '@/data/products';

let cachedProducts: Product[] | null = null;
const listeners = new Set<() => void>();

function deduplicateProducts(list: Product[]): Product[] {
  const seen = new Set<string>();
  const result: Product[] = [];
  for (const item of list) {
    if (item?.id && !seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

export function mutateLiveProducts(newProducts: Product[]) {
  cachedProducts = deduplicateProducts(newProducts);
  listeners.forEach(l => l());
}

export function useLiveProducts() {
  const [products, setProducts] = useState<Product[]>(cachedProducts || PRODUCTS);
  const [loading, setLoading] = useState(!cachedProducts);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data.success && Array.isArray(data.products) && data.products.length > 0) {
        const unique = deduplicateProducts(data.products);
        cachedProducts = unique;
        setProducts(unique);
        listeners.forEach(l => l());
      }
    } catch (err) {
      console.error('Failed to load live products:', err);
    }
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      if (cachedProducts) {
        setProducts(cachedProducts);
      }
    };
    listeners.add(handleUpdate);

    refresh().finally(() => setLoading(false));

    return () => {
      listeners.delete(handleUpdate);
    };
  }, [refresh]);

  return { products, loading, refresh };
}
