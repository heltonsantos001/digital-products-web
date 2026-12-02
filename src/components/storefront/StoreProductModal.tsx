import React from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { StoreProductImage } from './StoreProductImage';

interface StoreProductModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onBuy: (product: Product) => void;
}

/**
 * Product details modal with direct checkout CTA.
 */
export const StoreProductModal: React.FC<StoreProductModalProps> = ({
  product,
  isOpen,
  onClose,
  onBuy,
}) => {
  if (!isOpen || !product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-sm sm:max-w-md w-full p-5 sm:p-6 relative shadow-2xl max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#f4effa] text-[#55466f] flex items-center justify-center hover:bg-[#ede5f7] transition-colors cursor-pointer z-10"
          aria-label="Fechar detalhes"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="rounded-2xl overflow-hidden bg-[#f5effa] border border-[#ede5f8] aspect-[4/3] flex items-center justify-center">
          <StoreProductImage
            src={product.thumbnail_url}
            alt={product.name}
            aspectRatio="aspect-[4/3]"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="mt-4">
          <span className="text-[10px] sm:text-[11px] font-bold text-[#746b85] uppercase tracking-wider block">
            {product.category_name
              ? `${product.category_name} · PDF DIGITAL`
              : 'PDF DIGITAL PARA IMPRIMIR'}
          </span>
          <h3 className="font-black text-xl sm:text-2xl text-[#1e192c] tracking-tight mt-1 break-words">
            {product.name}
          </h3>

          {product.description && (
            <p className="text-xs text-[#5f5670] leading-relaxed mt-2.5">
              {product.description}
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-[#f0ebf5] flex items-center justify-between gap-4">
            <div>
              <span className="block text-[10px] text-[#9a91a6] font-medium">
                Valor único
              </span>
              <strong className="font-black text-2xl text-[#1e182b]">
                {formatCurrency(product.price)}
              </strong>
            </div>

            <button
              onClick={() => onBuy(product)}
              className="rounded-xl bg-[#1b1d33] hover:bg-[#111322] text-white font-black text-xs sm:text-sm px-6 py-3.5 shadow-sm transition-all flex items-center gap-2 cursor-pointer shrink-0"
            >
              <span>Comprar agora</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
