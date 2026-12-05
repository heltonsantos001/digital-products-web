import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Layers, ShoppingBag, Sparkles, X } from 'lucide-react';
import { ProductKit } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { StoreKitCover } from './StoreKitCover';
import { StoreProductImage } from './StoreProductImage';

interface StoreKitModalProps {
  kit: ProductKit | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (kit: ProductKit) => void;
  onBuyNow: (kit: ProductKit) => void;
}

/**
 * Quick-view modal for a product kit displaying all included products and prices.
 */
export const StoreKitModal: React.FC<StoreKitModalProps> = ({
  kit,
  isOpen,
  onClose,
  onAddToCart,
  onBuyNow,
}) => {
  if (!isOpen || !kit) return null;

  const products = Array.isArray(kit.products) ? kit.products : [];
  const savings = Math.max(0, Number(kit.individual_total_price || 0) - Number(kit.price || 0));

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 relative shadow-2xl max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#f4effa] text-[#55466f] flex items-center justify-center hover:bg-[#ede5f7] transition-colors cursor-pointer z-10"
          aria-label="Fechar detalhes do kit"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative rounded-2xl overflow-hidden bg-[#f5effa] border border-[#ede5f8]">
          <StoreKitCover kitName={kit.name} products={products} aspectRatio="aspect-[16/10]" />
          <div className="absolute top-2.5 left-2.5 bg-[#1b1d33] text-white rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 z-10">
            <Layers className="w-3 h-3 text-[#fbc737]" />
            <span>Kit com {products.length} {products.length === 1 ? 'produto' : 'produtos'}</span>
          </div>
          {savings > 0 && (
            <div className="absolute top-2.5 right-12 bg-[#fbc737] text-[#29200f] rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 z-10">
              <Sparkles className="w-3 h-3" />
              <span>Economia de {formatCurrency(savings)}</span>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#8C6D46] block">
              KIT DE PRODUTOS DIGITAIS · ENVIO POR E-MAIL
            </span>
            <h3 className="font-black text-xl sm:text-2xl text-[#1e192c] tracking-tight mt-1 break-words">
              {kit.name}
            </h3>
            {kit.description && (
              <p className="text-xs text-[#5f5670] leading-relaxed mt-2">
                {kit.description}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8DFD3] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#644f38]">
                Materiais incluídos neste kit
              </span>
              <span className="text-[11px] font-bold text-[#6f6481]">
                Soma individual: {formatCurrency(kit.individual_total_price)}
              </span>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-[#eee7f4]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-12 rounded-lg overflow-hidden bg-[#f5effa] shrink-0">
                      <StoreProductImage
                        src={prod.thumbnail_url}
                        alt={prod.name}
                        aspectRatio="aspect-[3/4]"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="font-extrabold text-xs text-[#1e192c] flex items-center gap-1 truncate">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{prod.name}</span>
                      </span>
                      <span className="text-[10px] text-[#746b82] block truncate">
                        {prod.category_name || prod.product_type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#5f5670] shrink-0">
                    {formatCurrency(prod.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#f0ebf5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              {kit.individual_total_price > kit.price && (
                <span className="block text-xs text-[#9a91a6] line-through font-bold">
                  De {formatCurrency(kit.individual_total_price)}
                </span>
              )}
              <span className="block text-[10px] text-[#9a91a6] font-bold uppercase">
                Preço do Kit
              </span>
              <strong className="font-black text-2xl text-[#1e182b]">
                {formatCurrency(kit.price)}
              </strong>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onAddToCart(kit)}
                className="rounded-xl border border-[#1b1d33] bg-white hover:bg-[#FAF8F5] text-[#1b1d33] font-black text-xs px-4 py-3 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Adicionar ao carrinho</span>
              </button>

              <button
                type="button"
                onClick={() => onBuyNow(kit)}
                className="rounded-xl bg-[#1b1d33] hover:bg-[#111322] text-white font-black text-xs sm:text-sm px-5 py-3 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Comprar agora</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <Link
              to={`/kit/${kit.id}`}
              onClick={onClose}
              className="text-xs font-bold text-[#52347b] hover:underline"
            >
              Abrir página completa do kit →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
