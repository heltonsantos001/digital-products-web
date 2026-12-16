import React from 'react';
import { PublicOrderBumpOffer } from '../../types';
import { formatCurrency, parseProductMeta } from '../../utils/formatters';
import { StoreProductImage } from '../storefront/StoreProductImage';
import { CheckCircle2, Loader2, Plus, Sparkles, Tag } from 'lucide-react';

interface OrderBumpCardProps {
  offer: PublicOrderBumpOffer;
  onAccept: (offerId: number) => void;
  isAdding: boolean;
  disabled?: boolean;
}

export const OrderBumpCard: React.FC<OrderBumpCardProps> = ({
  offer,
  onAccept,
  isAdding,
  disabled = false,
}) => {
  const meta = parseProductMeta(offer.product.description);
  const summaryText = meta.summary?.trim() || offer.product.description;
  const formattedDiscountPct = Number.isInteger(offer.discount_percentage)
    ? `${offer.discount_percentage}%`
    : `${offer.discount_percentage.toFixed(0)}%`;

  return (
    <article
      className="rounded-2xl border-2 border-dashed border-brand-yellow bg-gradient-to-br from-amber-50/90 via-white to-rose-50/60 p-4 sm:p-5 transition-all"
      aria-label={`Oferta especial: ${offer.product.name}`}
    >
      {/* Special Offer Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-pink text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wider shadow-xs">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Oferta Especial no Checkout</span>
        </span>

        {offer.discount_percentage > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] sm:text-[11px] font-black">
            <Tag className="w-3 h-3 shrink-0" />
            <span>{formattedDiscountPct} OFF</span>
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-stretch sm:items-center">
        <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl overflow-hidden bg-white border border-amber-200/80 shadow-xs shrink-0 self-center sm:self-start">
          <StoreProductImage
            src={offer.product.thumbnail_url}
            alt={offer.product.name}
            aspectRatio="w-full h-full"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <h4 className="text-sm sm:text-base font-black text-brand-navy leading-snug break-words">
              {offer.product.name}
            </h4>
            {summaryText && (
              <p className="text-xs text-slate-600 font-medium line-clamp-2 mt-1 leading-relaxed">
                {summaryText}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                {offer.original_price > offer.promotional_price && (
                  <span className="text-xs font-bold text-slate-400 line-through">
                    {formatCurrency(offer.original_price)}
                  </span>
                )}
                <span className="text-lg sm:text-xl font-black text-emerald-700">
                  {formatCurrency(offer.promotional_price)}
                </span>
              </div>

              {offer.savings_amount > 0 && (
                <p className="text-[11px] font-extrabold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Você economiza {formatCurrency(offer.savings_amount)}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={isAdding || disabled}
              onClick={() => onAccept(offer.offer_id)}
              className="candy-button w-full sm:w-auto bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-xs sm:text-sm px-5 py-2.5 rounded-full flex items-center justify-center gap-1.5 shadow-candy disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all"
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adicionando...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Adicionar ao Pedido</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
