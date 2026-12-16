import React from 'react';
import { AdminOrderBumpCampaign } from '../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../utils/formatters';
import { StoreProductImage } from '../storefront/StoreProductImage';
import { Calendar, Layers, Loader2, Package, Sparkles, Timer, X } from 'lucide-react';

interface OrderBumpDetailModalProps {
  campaign: AdminOrderBumpCampaign;
  loading: boolean;
  onClose: () => void;
  onEdit?: () => void;
}

export const OrderBumpDetailModal: React.FC<OrderBumpDetailModalProps> = ({
  campaign,
  loading,
  onClose,
  onEdit,
}) => {
  const badge = getStatusBadge(campaign.status);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes da campanha ${campaign.name}`}
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-8 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-brand-pink">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Campanha #{campaign.id}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                {badge.label}
              </span>
            </div>
            <h3 className="font-black text-brand-navy text-lg sm:text-xl break-words">
              {campaign.name}
            </h3>
            {campaign.internal_description && (
              <p className="text-xs text-slate-500 font-medium mt-1">
                {campaign.internal_description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
            aria-label="Fechar detalhes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-brand-navy mb-2" />
            <span className="text-xs font-bold">Carregando detalhes da campanha...</span>
          </div>
        ) : (
          <div className="space-y-5 text-xs">
            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5" />
                  Rotação & Limite
                </span>
                <p className="font-extrabold text-brand-navy mt-1">
                  {campaign.rotation_interval_seconds}s por slide
                </p>
                <p className="text-[11px] text-slate-500 font-semibold">
                  {campaign.max_offers_per_order
                    ? `Máx. ${campaign.max_offers_per_order} oferta(s) por pedido`
                    : 'Sem limite de ofertas por pedido'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Período de Validade
                </span>
                <p className="font-extrabold text-brand-navy mt-1">
                  Início: {campaign.starts_at ? formatDate(campaign.starts_at) : 'Imediato'}
                </p>
                <p className="text-[11px] text-slate-500 font-semibold">
                  Fim: {campaign.ends_at ? formatDate(campaign.ends_at) : 'Sem data final'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  Modo de Gatilho
                </span>
                <p className="font-extrabold text-brand-navy mt-1">
                  {campaign.trigger_mode === 'all'
                    ? 'Todos os gatilhos (ALL)'
                    : 'Qualquer gatilho (ANY)'}
                </p>
                <p className="text-[11px] text-slate-500 font-semibold">
                  Criada em {formatDate(campaign.created_at)}
                </p>
              </div>
            </div>

            {/* Triggers */}
            <div className="space-y-2">
              <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider">
                Produtos e Kits Gatilho ({campaign.triggers.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {campaign.triggers.map((t, idx) => (
                  <span
                    key={`${t.trigger_type}-${t.product_id || t.kit_id}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-ice-50 border border-brand-ice-200 text-brand-navy font-bold text-xs"
                  >
                    {t.trigger_type === 'kit' ? (
                      <Layers className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Package className="w-3.5 h-3.5 text-brand-purple" />
                    )}
                    <span>
                      {t.trigger_type === 'kit'
                        ? t.kit_name || `Kit #${t.kit_id}`
                        : t.product_name || `Produto #${t.product_id}`}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Offers */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-black text-brand-navy uppercase tracking-wider">
                Ofertas Configuradas ({campaign.offers.length})
              </h4>
              <div className="space-y-2">
                {campaign.offers.map((offer) => {
                  const offerBadge = getStatusBadge(offer.status);
                  return (
                    <div
                      key={offer.id}
                      className="p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                          <StoreProductImage
                            src={offer.product_thumbnail_url}
                            alt={offer.product_name}
                            aspectRatio="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-brand-navy truncate">
                              {offer.product_name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${offerBadge.bg}`}
                            >
                              {offerBadge.label}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                            Ordem: {offer.display_order} • Máx. {offer.max_quantity}x •{' '}
                            {offer.allow_if_in_cart
                              ? 'Permitido mesmo se no carrinho'
                              : 'Oculto se já no carrinho'}
                            {offer.min_cart_total !== null
                              ? ` • Mín. carrinho: ${formatCurrency(offer.min_cart_total)}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-[11px] text-slate-400 line-through block">
                          {formatCurrency(offer.original_price)}
                        </span>
                        <span className="text-sm font-black text-emerald-700 block">
                          {offer.promotional_price !== null
                            ? formatCurrency(offer.promotional_price)
                            : '-'}
                        </span>
                        <span className="text-[10px] font-black text-brand-pink">
                          -{offer.discount_percentage}% (
                          {offer.discount_type === 'percentage'
                            ? `${offer.discount_value}%`
                            : formatCurrency(offer.discount_value)}
                          )
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="px-5 py-2.5 rounded-2xl bg-brand-navy text-white text-xs font-black hover:bg-brand-navy-800 cursor-pointer"
            >
              Editar Campanha
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
