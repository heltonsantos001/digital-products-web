import React from 'react';
import { ArrowUpRight, BookOpen, ShoppingBag } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { StoreProductImage } from './StoreProductImage';

interface StoreProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  fallbackCategoryLabel?: string;
}

/**
 * Compact responsive product card used across storefront catalog grids.
 */
export const StoreProductCard: React.FC<StoreProductCardProps> = ({
  product,
  onSelect,
  onAddToCart,
  fallbackCategoryLabel = 'Recortar e colar',
}) => {
  return (
    <div className="rounded-2xl sm:rounded-3xl border border-[#cebfa8] bg-white overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group">
      <div>
        <div
          onClick={() => onSelect(product)}
          className="relative cursor-pointer overflow-hidden aspect-[3/4] bg-[#f5effa]"
        >
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-white/95 rounded-full px-2 py-0.5 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-[#352d43] shadow-xs flex items-center gap-1 z-10">
            <BookOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#7859a8] shrink-0" />
            <span className="sm:hidden">PDF</span>
            <span className="hidden sm:inline">PDF PARA IMPRIMIR</span>
          </div>

          <StoreProductImage
            src={product.thumbnail_url}
            alt={product.name}
            aspectRatio="aspect-[3/4]"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <div className="p-3 sm:p-4">
          <span className="text-[10px] sm:text-[11px] font-bold text-[#6f6481] block truncate">
            {product.category_name || fallbackCategoryLabel}
          </span>

          <h3
            onClick={() => onSelect(product)}
            className="font-black text-xs sm:text-sm md:text-base text-[#1e192c] tracking-tight mt-0.5 sm:mt-1 cursor-pointer hover:text-[#8C6D46] transition-colors break-words line-clamp-2 leading-snug"
          >
            {product.name}
          </h3>

          {product.description && (
            <p className="text-[11px] sm:text-xs text-[#5d546f] leading-snug sm:leading-relaxed mt-1 sm:mt-1.5 line-clamp-2">
              {product.description}
            </p>
          )}
        </div>
      </div>

      <div className="p-3 pt-0 sm:p-4 sm:pt-0">
        <div className="pt-2.5 sm:pt-3 border-t border-[#eee7f4] flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[9px] sm:text-[10px] font-medium text-[#938a9e]">
              Arquivo digital
            </span>
            <strong className="block font-black text-sm sm:text-base md:text-lg text-[#1e182b] leading-tight">
              {formatCurrency(product.price)}
            </strong>
            <span className="hidden sm:block text-[9px] text-[#9d94a9]">
              Sem entrega física
            </span>
          </div>

          <div className="flex items-center gap-1.5 w-full md:w-auto">
            {onAddToCart && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                title="Adicionar ao carrinho"
                aria-label={`Adicionar ${product.name} ao carrinho`}
                className="rounded-xl border border-[#d2c0a4] bg-white hover:bg-[#FAF8F5] text-[#1e192c] p-2 shadow-xs transition-all flex items-center justify-center cursor-pointer shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => onSelect(product)}
              className="flex-1 md:flex-initial justify-center rounded-xl bg-[#1b1d33] hover:bg-[#111322] text-white font-extrabold text-[11px] sm:text-xs px-3 py-2 shadow-xs hover:shadow-md transition-all flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Conhecer</span>
              <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
