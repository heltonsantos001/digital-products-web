import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { productService } from '../services/product.service';
import { kitService } from '../services/kit.service';
import { CheckoutOrderItemInput, Product, ProductKit } from '../types';

const CART_STORAGE_KEY = 'dpa_cart_items';

export type CartItemType = 'product' | 'kit';

export interface PersistedCartItem {
  item_type: CartItemType;
  id: number;
  quantity: number;
}

export interface HydratedCartItem extends PersistedCartItem {
  key: string;
  name: string;
  thumbnail_url: string | null;
  unitPrice: number | null;
  categoryLabel?: string;
  includedProducts?: Array<{ id: number; name: string; thumbnail_url: string | null }>;
  available: boolean;
  unavailableReason?: string;
}

interface CartContextType {
  items: HydratedCartItem[];
  totalQuantity: number;
  estimatedSubtotal: number;
  isDrawerOpen: boolean;
  syncing: boolean;
  syncError: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addProduct: (product: Product, quantity?: number) => void;
  addKit: (kit: ProductKit, quantity?: number) => void;
  updateQuantity: (itemType: CartItemType, id: number, quantity: number) => void;
  removeItem: (itemType: CartItemType, id: number) => void;
  clearCart: () => void;
  syncCartWithApi: () => Promise<HydratedCartItem[]>;
  toCheckoutItems: (sourceItems?: HydratedCartItem[]) => CheckoutOrderItemInput[];
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function getCartKey(itemType: CartItemType, id: number): string {
  return `${itemType}:${id}`;
}

function readStoredCart(): PersistedCartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is PersistedCartItem =>
          entry &&
          (entry.item_type === 'product' || entry.item_type === 'kit') &&
          Number.isInteger(Number(entry.id)) &&
          Number(entry.id) > 0 &&
          Number.isInteger(Number(entry.quantity)) &&
          Number(entry.quantity) > 0
      )
      .map((entry) => ({
        item_type: entry.item_type,
        id: Number(entry.id),
        quantity: Math.min(99, Math.max(1, Number(entry.quantity))),
      }));
  } catch {
    return [];
  }
}

function writeStoredCart(items: PersistedCartItem[]): void {
  try {
    const sanitized: PersistedCartItem[] = items.map((item) => ({
      item_type: item.item_type,
      id: item.id,
      quantity: item.quantity,
    }));
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}

function hydrateFromProduct(product: Product, quantity: number): HydratedCartItem {
  const isActive = product.status === 'active';
  return {
    key: getCartKey('product', product.id),
    item_type: 'product',
    id: product.id,
    quantity,
    name: product.name,
    thumbnail_url: product.thumbnail_url,
    unitPrice: Number(product.price),
    categoryLabel: product.category_name || 'Produto Digital',
    available: isActive,
    unavailableReason: isActive ? undefined : 'Este produto não está mais ativo.',
  };
}

function hydrateFromKit(kit: ProductKit, quantity: number): HydratedCartItem {
  const isActive = kit.status === 'active';
  const products = Array.isArray(kit.products) ? kit.products : [];
  const firstCover = products.find((p) => p.thumbnail_url)?.thumbnail_url || null;
  return {
    key: getCartKey('kit', kit.id),
    item_type: 'kit',
    id: kit.id,
    quantity,
    name: kit.name,
    thumbnail_url: firstCover,
    unitPrice: Number(kit.price),
    categoryLabel: `Kit com ${products.length} ${products.length === 1 ? 'material' : 'materiais'}`,
    includedProducts: products.map((p) => ({
      id: p.id,
      name: p.name,
      thumbnail_url: p.thumbnail_url,
    })),
    available: isActive && products.length > 0,
    unavailableReason: !isActive
      ? 'Este kit não está mais disponível.'
      : products.length === 0
      ? 'Este kit não possui produtos vinculados.'
      : undefined,
  };
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persistedItems, setPersistedItems] = useState<PersistedCartItem[]>(() => readStoredCart());
  const [hydratedMap, setHydratedMap] = useState<Record<string, Omit<HydratedCartItem, 'quantity'>>>({});
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    writeStoredCart(persistedItems);
  }, [persistedItems]);

  const syncCartWithApi = useCallback(
    async (targetPersisted?: PersistedCartItem[]): Promise<HydratedCartItem[]> => {
      const list = targetPersisted ?? persistedItems;
      if (list.length === 0) {
        setSyncError(null);
        return [];
      }

      setSyncing(true);
      setSyncError(null);

      try {
        const results = await Promise.all(
          list.map(async (entry): Promise<HydratedCartItem> => {
            const key = getCartKey(entry.item_type, entry.id);
            try {
              if (entry.item_type === 'product') {
                const product = await productService.getById(entry.id);
                return hydrateFromProduct(product, entry.quantity);
              }
              const kit = await kitService.getPublicById(entry.id);
              return hydrateFromKit(kit, entry.quantity);
            } catch {
              return {
                key,
                item_type: entry.item_type,
                id: entry.id,
                quantity: entry.quantity,
                name:
                  entry.item_type === 'kit'
                    ? `Kit #${entry.id}`
                    : `Produto #${entry.id}`,
                thumbnail_url: null,
                unitPrice: null,
                available: false,
                unavailableReason: 'Item indisponível ou removido do catálogo.',
              };
            }
          })
        );

        setHydratedMap((prev) => {
          const next = { ...prev };
          for (const item of results) {
            const { quantity: _q, ...meta } = item;
            next[item.key] = meta;
          }
          return next;
        });

        return results;
      } catch {
        setSyncError('Não foi possível atualizar os valores do carrinho.');
        return [];
      } finally {
        setSyncing(false);
      }
    },
    [persistedItems]
  );

  // Hydrate persisted cart items on initial mount if cart is non-empty
  useEffect(() => {
    if (persistedItems.length > 0) {
      syncCartWithApi(persistedItems);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addProduct = useCallback((product: Product, quantity: number = 1) => {
    const qtyToAdd = Math.max(1, Math.floor(quantity));
    const hydrated = hydrateFromProduct(product, qtyToAdd);
    const { quantity: _q, ...meta } = hydrated;

    setHydratedMap((prev) => ({ ...prev, [hydrated.key]: meta }));
    setPersistedItems((prev) => {
      const existing = prev.find((i) => i.item_type === 'product' && i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.item_type === 'product' && i.id === product.id
            ? { ...i, quantity: Math.min(99, i.quantity + qtyToAdd) }
            : i
        );
      }
      return [...prev, { item_type: 'product', id: product.id, quantity: qtyToAdd }];
    });
  }, []);

  const addKit = useCallback((kit: ProductKit, quantity: number = 1) => {
    const qtyToAdd = Math.max(1, Math.floor(quantity));
    const hydrated = hydrateFromKit(kit, qtyToAdd);
    const { quantity: _q, ...meta } = hydrated;

    setHydratedMap((prev) => ({ ...prev, [hydrated.key]: meta }));
    setPersistedItems((prev) => {
      const existing = prev.find((i) => i.item_type === 'kit' && i.id === kit.id);
      if (existing) {
        return prev.map((i) =>
          i.item_type === 'kit' && i.id === kit.id
            ? { ...i, quantity: Math.min(99, i.quantity + qtyToAdd) }
            : i
        );
      }
      return [...prev, { item_type: 'kit', id: kit.id, quantity: qtyToAdd }];
    });
  }, []);

  const updateQuantity = useCallback(
    (itemType: CartItemType, id: number, quantity: number) => {
      if (quantity <= 0) {
        setPersistedItems((prev) =>
          prev.filter((i) => !(i.item_type === itemType && i.id === id))
        );
        return;
      }
      const clamped = Math.min(99, Math.floor(quantity));
      setPersistedItems((prev) =>
        prev.map((i) =>
          i.item_type === itemType && i.id === id ? { ...i, quantity: clamped } : i
        )
      );
    },
    []
  );

  const removeItem = useCallback((itemType: CartItemType, id: number) => {
    setPersistedItems((prev) =>
      prev.filter((i) => !(i.item_type === itemType && i.id === id))
    );
  }, []);

  const clearCart = useCallback(() => {
    setPersistedItems([]);
    setHydratedMap({});
    setSyncError(null);
  }, []);

  const items: HydratedCartItem[] = useMemo(() => {
    return persistedItems.map((entry) => {
      const key = getCartKey(entry.item_type, entry.id);
      const cached = hydratedMap[key];
      if (cached) {
        return {
          ...cached,
          quantity: entry.quantity,
        };
      }
      return {
        key,
        item_type: entry.item_type,
        id: entry.id,
        quantity: entry.quantity,
        name: entry.item_type === 'kit' ? `Kit #${entry.id}` : `Produto #${entry.id}`,
        thumbnail_url: null,
        unitPrice: null,
        available: true,
      };
    });
  }, [persistedItems, hydratedMap]);

  const totalQuantity = useMemo(
    () => persistedItems.reduce((sum, item) => sum + item.quantity, 0),
    [persistedItems]
  );

  const estimatedSubtotal = useMemo(
    () =>
      items.reduce((sum, item) => {
        if (!item.available || item.unitPrice === null) return sum;
        return sum + item.unitPrice * item.quantity;
      }, 0),
    [items]
  );

  const toCheckoutItems = useCallback(
    (sourceItems?: HydratedCartItem[]): CheckoutOrderItemInput[] => {
      const list = sourceItems ?? items;
      return list
        .filter((i) => i.available && i.quantity > 0)
        .map((i) =>
          i.item_type === 'kit'
            ? { item_type: 'kit' as const, kit_id: i.id, quantity: i.quantity }
            : { item_type: 'product' as const, product_id: i.id, quantity: i.quantity }
        );
    },
    [items]
  );

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
    if (persistedItems.length > 0) {
      syncCartWithApi(persistedItems);
    }
  }, [persistedItems, syncCartWithApi]);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const value: CartContextType = {
    items,
    totalQuantity,
    estimatedSubtotal,
    isDrawerOpen,
    syncing,
    syncError,
    openDrawer,
    closeDrawer,
    addProduct,
    addKit,
    updateQuantity,
    removeItem,
    clearCart,
    syncCartWithApi,
    toCheckoutItems,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
};
