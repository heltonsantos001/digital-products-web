import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Layers, ShoppingBag, Sparkles } from 'lucide-react';
import { ProductKit } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { StoreKitCover } from './StoreKitCover';

interface StoreKitCardProps {
  kit: ProductKit;
  onSelect: (kit: ProductKit) => void;
  onAddToCart: (kit: ProductKit) => void;
  onBuyNow: (kit: ProductKit) => void;
}

/**
 * Visually distinct storefront card for product kits showing included items,
 * individual total comparison, and direct purchase/cart actions.
 */
export const StoreKitCard: React.FC<StoreKitCardProps> = ({
  kit,
  onSelect,
  onAddToCart,
  onBuyNow,
}) => {
  const products = Array.isArray(kit.products) ? kit.products : [];
  const savings = Math.max(0, Number(kit.individual_total_price || 0) - Number(kit.price || 0));

  return (
    <div className="rounded-3xl border-2 border-[#d4b062] bg-gradient-to-b from-[#fffdf8] to-white overflow-hidden shadow-soft hover:shadow-xl transition-all flex flex-col justify-between group">
      <div>
        <div
          onClick={() => onSelect(kit)}
          className="relative cursor-pointer overflow-hidden bg-[#f5effa]"
        >
          <div className="absolute top-3 left-3 bg-[#1b1d33] text-white rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1.5 z-10">
            <Layers className="w-3 h-3 text-[#fbc737]" />
            <span>KIT COMPLETO · {products.length} {products.length === 1 ? 'ITEM' : 'ITENS'}</span>
          </div>

          {savings > 0 && (
            <div className="absolute top-3 right-3 bg-[#fbc737] text-[#29200f] rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1 z-10">
              <Sparkles className="w-3 h-3" />
              <span>Economize {formatCurrency(savings)}</span>
            </div>
          )}

          <StoreKitCover
            kitName={kit.name}
            products={products}
            aspectRatio="aspect-[4/3]"
            className="group-hover:scale-[1.02] transition-transform duration-300"
          />
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#8C6D46] block">
              Pacote de Materiais em PDF
            </span>
            <h3
              onClick={() => onSelect(kit)}
              className="font-black text-base sm:text-lg text-[#1e192c] tracking-tight mt-0.5 cursor-pointer hover:text-[#8C6D46] transition-colors break-words line-clamp-2"
            >
              {kit.name}
            </h3>
            {kit.description && (
              <p className="text-xs text-[#5d546f] leading-relaxed mt-1.5 line-clamp-2">
                {kit.description}
              </p>
            )}
          </div>

          {products.length > 0 && (
            <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8DFD3] p-3 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#644f38] block">
                Produtos incluídos no kit:
              </span>
              <ul className="space-y-1">
                {products.slice(0, 4).map((prod) => (
                  <li
                    key={prod.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#352d43]"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{prod.name}</span>
                    </span>
                    <span className="text-[10px] text-[#746b82] shrink-0">
                      {formatCurrency(prod.price)}
                    </span>
                  </li>
                ))}
                {products.length > 4 && (
                  <li className="text-[10px] font-extrabold text-[#7859a8] pl-4">
                    + {products.length - 4} outro(s) material(is)
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 pt-0 sm:p-5 sm:pt-0 space-y-3">
        <div className="pt-3 border-t border-[#eee7f4] flex items-end justify-between gap-2">
          <div>
            {kit.individual_total_price > kit.price && (
              <span className="block text-[11px] text-[#938a9e] line-through font-bold">
                Separado: {formatCurrency(kit.individual_total_price)}
              </span>
            )}
            <span className="block text-[10px] font-bold text-[#644f38]">
              Preço do Kit
            </span>
            <strong className="block font-black text-xl sm:text-2xl text-[#1e182b] leading-tight">
              {formatCurrency(kit.price)}
            </strong>
          </div>

          <Link
            to={`/kit/${kit.id}`}
            className="text-[11px] font-black text-[#52347b] hover:text-[#1e192c] underline underline-offset-2 shrink-0"
          >
            Ver detalhes
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAddToCart(kit)}
            className="rounded-xl border border-[#1b1d33] bg-white hover:bg-[#FAF8F5] text-[#1b1d33] font-extrabold text-[11px] sm:text-xs px-3 py-2.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Ao carrinho</span>
          </button>

          <button
            type="button"
            onClick={() => onBuyNow(kit)}
            className="rounded-xl bg-[#1b1d33] hover:bg-[#111322] text-white font-extrabold text-[11px] sm:text-xs px-3 py-2.5 shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Comprar kit</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
