import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Layers,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { formatCurrency } from '../../utils/formatters';
import { StoreProductImage } from './StoreProductImage';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    totalQuantity,
    estimatedSubtotal,
    isDrawerOpen,
    syncing,
    syncError,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (!isDrawerOpen) return null;

  const hasUnavailableItems = items.some((i) => !i.available);
  const canProceed = items.some((i) => i.available && i.quantity > 0) && !syncing;

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras"
    >
      <div className="absolute inset-0" onClick={closeDrawer} />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1b1d33] text-white flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-black text-base text-[#1e192c] leading-tight">
                Seu Carrinho
              </h2>
              <span className="text-[11px] font-bold text-[#6f6481]">
                {totalQuantity} {totalQuantity === 1 ? 'item selecionado' : 'itens selecionados'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            className="w-9 h-9 rounded-full bg-white border border-[#E8DFD3] text-[#55466f] hover:bg-[#f4effa] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fechar carrinho"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {syncing && (
            <div className="p-3 rounded-2xl bg-[#f5effa] border border-[#decfe8] text-[#52347b] text-xs font-bold flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Atualizando disponibilidade e preços na API...</span>
            </div>
          )}

          {syncError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{syncError}</span>
            </div>
          )}

          {hasUnavailableItems && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Algum item do carrinho está indisponível. Remova-o antes de finalizar.</span>
            </div>
          )}

          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#f5effa] text-[#7859a8] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-black text-base text-[#1e192c]">Seu carrinho está vazio</h3>
              <p className="text-xs text-[#6f6481] max-w-xs mx-auto leading-relaxed">
                Adicione materiais individuais ou kits completos para finalizar tudo em um único pedido.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className={`p-3.5 rounded-2xl border transition-colors ${
                  item.available
                    ? 'bg-white border-[#E8DFD3]'
                    : 'bg-rose-50/50 border-rose-200'
                }`}
              >
                <div className="flex gap-3">
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-[#f5effa] shrink-0 border border-[#ede5f8]">
                    <StoreProductImage
                      src={item.thumbnail_url}
                      alt={item.name}
                      aspectRatio="aspect-[3/4]"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            item.item_type === 'kit'
                              ? 'bg-[#fbc737]/30 text-[#664800]'
                              : 'bg-[#f5effa] text-[#5c4f74]'
                          }`}
                        >
                          {item.item_type === 'kit' && <Layers className="w-2.5 h-2.5" />}
                          <span>{item.item_type === 'kit' ? 'Kit de Produtos' : 'Material Digital'}</span>
                        </span>
                        <h4 className="font-black text-xs sm:text-sm text-[#1e192c] mt-1 leading-snug break-words">
                          {item.name}
                        </h4>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.item_type, item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        aria-label={`Remover ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.item_type === 'kit' && item.includedProducts && item.includedProducts.length > 0 && (
                      <p className="text-[10px] text-[#6f6481] mt-1 line-clamp-2">
                        Inclui: {item.includedProducts.map((p) => p.name).join(', ')}
                      </p>
                    )}

                    {!item.available && item.unavailableReason && (
                      <p className="text-[10px] font-bold text-rose-700 mt-1">
                        {item.unavailableReason}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-[#E8DFD3] bg-[#FAF8F5]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.item_type, item.id, item.quantity - 1)}
                          className="p-1.5 text-[#1e192c] hover:bg-white rounded-l-xl transition-colors cursor-pointer"
                          aria-label={`Diminuir quantidade de ${item.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-black text-[#1e192c] min-w-[24px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.item_type, item.id, item.quantity + 1)}
                          className="p-1.5 text-[#1e192c] hover:bg-white rounded-r-xl transition-colors cursor-pointer"
                          aria-label={`Aumentar quantidade de ${item.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        {item.unitPrice !== null ? (
                          <strong className="text-sm font-black text-[#1e192c]">
                            {formatCurrency(item.unitPrice * item.quantity)}
                          </strong>
                        ) : (
                          <span className="text-xs font-bold text-slate-400">Calculando...</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[#E8DFD3] bg-[#FAF8F5] space-y-3">
            <div className="flex items-center justify-between text-xs text-[#6f6481] font-semibold">
              <span>Total estimado (confirmado no servidor)</span>
              <strong className="text-lg font-black text-[#1e192c]">
                {formatCurrency(estimatedSubtotal)}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="px-3.5 py-3 rounded-xl border border-[#d2c0a4] bg-white text-xs font-bold text-[#4A3E33] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Limpar
              </button>

              <button
                type="button"
                disabled={!canProceed}
                onClick={handleCheckout}
                className="flex-1 rounded-xl bg-[#fbc737] hover:bg-[#f2be2c] text-[#29200f] font-black text-xs sm:text-sm py-3 px-4 shadow-[0_3px_0_#caa125] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Ir para o Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
