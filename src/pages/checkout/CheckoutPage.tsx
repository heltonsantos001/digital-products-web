import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { productService } from '../../services/product.service';
import { kitService } from '../../services/kit.service';
import { orderService } from '../../services/order.service';
import { HydratedCartItem, useCart } from '../../contexts/CartContext';
import { CheckoutInput, CheckoutOrderItemInput, Product, ProductKit } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { getErrorMessage } from '../../services/api';
import { StoreProductImage } from '../../components/storefront/StoreProductImage';
import { StoreKitCover } from '../../components/storefront/StoreKitCover';
import { OrderBumpCarousel } from '../../components/checkout/OrderBumpCarousel';
import { useOrderBumps } from '../../hooks/useOrderBumps';
import {
  ShoppingBag,
  ShieldCheck,
  Lock,
  ArrowLeft,
  Mail,
  User,
  CreditCard,
  QrCode,
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Layers,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function isValidCpfCnpj(value: string): boolean {
  const digits = value.replace(/\D/g, '');

  if (/^(\d)\1+$/.test(digits)) return false;

  if (digits.length === 11) {
    const calculate = (length: number) => {
      let sum = 0;
      for (let i = 0; i < length; i++) {
        sum += Number(digits[i]) * (length + 1 - i);
      }
      const remainder = (sum * 10) % 11;
      return remainder === 10 ? 0 : remainder;
    };

    return (
      calculate(9) === Number(digits[9]) &&
      calculate(10) === Number(digits[10])
    );
  }

  if (digits.length === 14) {
    const calculate = (length: number) => {
      const weights =
        length === 12
          ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
          : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

      const sum = weights.reduce(
        (total, weight, index) => total + Number(digits[index]) * weight,
        0
      );

      const remainder = sum % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };

    return (
      calculate(12) === Number(digits[12]) &&
      calculate(13) === Number(digits[13])
    );
  }

  return false;
}

const checkoutFormSchema = z.object({
  name: z.string().min(2, 'Informe seu nome completo'),
  email: z.string().email('Informe um e-mail válido para entrega do arquivo'),
  cpfCnpj: z.string().refine(isValidCpfCnpj, 'Informe um CPF ou CNPJ válido'),
  payment_method: z.literal('pix'),
});

type CheckoutFormData = z.infer<typeof checkoutFormSchema>;

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const productId = searchParams.get('product_id');
  const kitId = searchParams.get('kit_id');

  const isDirectMode = Boolean(productId || kitId);

  const {
    items: cartItems,
    syncCartWithApi,
    updateQuantity: updateCartQuantity,
    removeItem: removeCartItem,
    clearCart,
    toCheckoutItems,
  } = useCart();

  const [directProduct, setDirectProduct] = useState<Product | null>(null);
  const [directKit, setDirectKit] = useState<ProductKit | null>(null);
  const [directQuantity, setDirectQuantity] = useState<number>(1);
  const [loadingItems, setLoadingItems] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      name: '',
      email: '',
      cpfCnpj: '',
      payment_method: 'pix',
    },
  });

  const selectedPaymentMethod = watch('payment_method');

  useEffect(() => {
    let isMounted = true;
    const loadCheckoutTarget = async () => {
      setLoadingItems(true);
      setApiError(null);
      setDirectProduct(null);
      setDirectKit(null);
      setDirectQuantity(1);

      try {
        if (kitId) {
          const kit = await kitService.getPublicById(Number(kitId));
          if (isMounted) setDirectKit(kit);
        } else if (productId) {
          const prod = await productService.getById(Number(productId));
          if (isMounted) setDirectProduct(prod);
        } else if (cartItems.length > 0) {
          await syncCartWithApi();
        } else {
          // Legacy fallback when navigated to /checkout with empty cart and no params
          const { products } = await productService.list({ status: 'active', limit: 1 });
          if (isMounted) {
            if (products && products.length > 0) {
              setDirectProduct(products[0]);
            } else {
              setApiError('Nenhum produto ou kit disponível para compra.');
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          setApiError(getErrorMessage(err));
        }
      } finally {
        if (isMounted) {
          setLoadingItems(false);
        }
      }
    };

    loadCheckoutTarget();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, kitId]);

  const isCartCheckout = !isDirectMode && cartItems.length > 0;

  const summaryItems: HydratedCartItem[] = useMemo(() => {
    if (isCartCheckout) {
      return cartItems;
    }
    if (directKit) {
      const products = Array.isArray(directKit.products) ? directKit.products : [];
      return [
        {
          key: `kit:${directKit.id}`,
          item_type: 'kit',
          id: directKit.id,
          quantity: directQuantity,
          name: directKit.name,
          thumbnail_url: products.find((p) => p.thumbnail_url)?.thumbnail_url || null,
          unitPrice: Number(directKit.price),
          categoryLabel: `Kit com ${products.length} ${products.length === 1 ? 'material' : 'materiais'}`,
          includedProducts: products.map((p) => ({
            id: p.id,
            name: p.name,
            thumbnail_url: p.thumbnail_url,
          })),
          available: directKit.status === 'active' && products.length > 0,
        },
      ];
    }
    if (directProduct) {
      return [
        {
          key: `product:${directProduct.id}`,
          item_type: 'product',
          id: directProduct.id,
          quantity: directQuantity,
          name: directProduct.name,
          thumbnail_url: directProduct.thumbnail_url,
          unitPrice: Number(directProduct.price),
          categoryLabel: directProduct.category_name || 'Material Pedagógico',
          available: directProduct.status === 'active',
        },
      ];
    }
    return [];
  }, [isCartCheckout, cartItems, directKit, directProduct, directQuantity]);

  const estimatedTotal = useMemo(
    () =>
      summaryItems.reduce((sum, item) => {
        if (!item.available || item.unitPrice === null) return sum;
        return sum + item.unitPrice * item.quantity;
      }, 0),
    [summaryItems]
  );

  const hasUnavailableItems = summaryItems.some((i) => !i.available);

  const checkoutOrderItems = useMemo<CheckoutOrderItemInput[]>(
    () =>
      summaryItems
        .filter((item) => item.available && item.quantity > 0)
        .map((item) =>
          item.item_type === 'kit'
            ? { item_type: 'kit', kit_id: item.id, quantity: item.quantity }
            : { item_type: 'product', product_id: item.id, quantity: item.quantity }
        ),
    [summaryItems]
  );

  const {
    eligibleOffers,
    acceptedOffers,
    pricing,
    rotationIntervalSeconds,
    loadingOffers,
    mutatingOfferId,
    feedback: orderBumpFeedback,
    clearFeedback: clearOrderBumpFeedback,
    acceptOffer,
    removeOffer,
    refreshOffers,
    acceptedSelections,
  } = useOrderBumps(
    checkoutOrderItems,
    !loadingItems && checkoutOrderItems.length > 0
  );

  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const attemptSignature = useMemo(
    () => JSON.stringify({ items: checkoutOrderItems, order_bumps: acceptedSelections }),
    [checkoutOrderItems, acceptedSelections]
  );

  useEffect(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, [attemptSignature]);

  const onSubmit = async (data: CheckoutFormData) => {
    setSubmitting(true);
    setApiError(null);

    try {
      let checkoutItems: CheckoutOrderItemInput[] = [];

      if (isCartCheckout) {
        // Refresh prices and availability from API right before checkout
        const refreshed = await syncCartWithApi();
        const invalid = refreshed.find((item) => !item.available);
        if (invalid) {
          setApiError(
            `O item "${invalid.name}" está indisponível (${invalid.unavailableReason || 'indisponível'}). Remova-o para continuar.`
          );
          setSubmitting(false);
          return;
        }
        checkoutItems = toCheckoutItems(refreshed);
      } else if (directKit) {
        const freshKit = await kitService.getPublicById(directKit.id);
        setDirectKit(freshKit);
        checkoutItems = [
          {
            item_type: 'kit',
            kit_id: freshKit.id,
            quantity: directQuantity,
          },
        ];
      } else if (directProduct) {
        const freshProduct = await productService.getById(directProduct.id);
        setDirectProduct(freshProduct);
        checkoutItems = [
          {
            item_type: 'product',
            product_id: freshProduct.id,
            quantity: directQuantity,
          },
        ];
      }

      if (checkoutItems.length === 0) {
        setApiError('Adicione pelo menos um produto ou kit válido para finalizar a compra.');
        setSubmitting(false);
        return;
      }

      const checkoutPayload: CheckoutInput = {
        customer: {
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          cpfCnpj: data.cpfCnpj.replace(/\D/g, ''),
        },
        items: checkoutItems,
        ...(acceptedSelections.length > 0 ? { order_bumps: acceptedSelections } : {}),
        payment_method: data.payment_method,
      };

      const result = await orderService.checkout(checkoutPayload, {
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (isCartCheckout) {
        clearCart();
      }

      // Navigate to payment page with order UUID
      navigate(`/pagamento/${result.order.uuid}`, {
        state: {
          order: result.order,
          payment: result.payment,
          product: directProduct || undefined,
          kit: directKit || undefined,
        },
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      if (acceptedSelections.length > 0) {
        setApiError(`${msg} Revise os itens e ofertas do pedido antes de tentar novamente.`);
        await refreshOffers();
      } else {
        setApiError(msg);
      }
      idempotencyKeyRef.current = generateIdempotencyKey();
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingItems) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 animate-spin text-brand-navy mb-4" />
        <p className="font-extrabold text-brand-navy">Preparando ambiente seguro de checkout...</p>
      </div>
    );
  }

  if (summaryItems.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl max-w-md w-full text-center shadow-soft border border-slate-100">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-brand-navy mb-2">
            {isDirectMode ? 'Item Indisponível' : 'Carrinho Vazio'}
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            {apiError || 'Não encontramos produtos ou kits selecionados para este checkout.'}
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 rounded-full bg-brand-navy text-white font-bold text-sm"
          >
            Voltar para a Loja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EBF8FF] via-slate-50 to-white text-brand-navy py-6 sm:py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-8 pb-4 border-b border-brand-ice-300/40">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-brand-navy hover:text-brand-pink transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Voltar para a loja</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200 self-start sm:self-auto">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Checkout Seguro & Criptografado</span>
          </div>
        </div>

        {apiError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>{apiError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Order Summary Column */}
          <div className="order-1 lg:order-2 lg:col-span-5 bg-white rounded-3xl p-5 sm:p-8 border border-slate-100 shadow-soft space-y-5 sm:space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-black text-brand-navy tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-brand-yellow shrink-0" />
                <span>Resumo do Pedido</span>
              </h3>
              <span className="text-[11px] font-bold text-slate-500">
                {summaryItems.length} {summaryItems.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

            <div className="space-y-3">
              {summaryItems.map((item) => (
                <div
                  key={item.key}
                  className={`p-3.5 sm:p-4 rounded-2xl border ${
                    item.available
                      ? 'bg-brand-ice-50 border-brand-ice-200'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <div className="flex gap-3.5">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-200 shrink-0 border border-white shadow-xs">
                      {item.item_type === 'kit' && item.includedProducts ? (
                        <StoreKitCover
                          kitName={item.name}
                          products={item.includedProducts}
                          aspectRatio="w-full h-full"
                        />
                      ) : (
                        <StoreProductImage
                          src={item.thumbnail_url}
                          alt={item.name}
                          aspectRatio="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase text-brand-pink tracking-wider">
                            {item.item_type === 'kit' && <Layers className="w-3 h-3" />}
                            <span>
                              {item.item_type === 'kit'
                                ? item.categoryLabel || 'Kit de Produtos'
                                : item.categoryLabel || 'Material Pedagógico'}
                            </span>
                          </span>
                          <h4 className="text-xs sm:text-sm font-black text-brand-navy leading-snug line-clamp-2 break-words mt-0.5">
                            {item.name}
                          </h4>
                        </div>

                        {isCartCheckout && (
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.item_type, item.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                            aria-label={`Remover ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {item.item_type === 'kit' &&
                        item.includedProducts &&
                        item.includedProducts.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 text-[10px] font-semibold text-slate-600">
                            {item.includedProducts.map((inc) => (
                              <li key={inc.id} className="truncate">
                                • {inc.name}
                              </li>
                            ))}
                          </ul>
                        )}

                      {!item.available && item.unavailableReason && (
                        <p className="text-[10px] font-bold text-rose-700 mt-1">
                          {item.unavailableReason}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-2.5 gap-2">
                        {isCartCheckout ? (
                          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.item_type, item.id, item.quantity - 1)
                              }
                              className="p-1 text-brand-navy hover:bg-slate-50 rounded-l-xl cursor-pointer"
                              aria-label={`Diminuir quantidade de ${item.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-black text-brand-navy">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.item_type, item.id, item.quantity + 1)
                              }
                              className="p-1 text-brand-navy hover:bg-slate-50 rounded-r-xl cursor-pointer"
                              aria-label={`Aumentar quantidade de ${item.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                            {item.quantity}x unidade
                          </span>
                        )}

                        <span className="text-xs sm:text-sm font-black text-brand-navy">
                          {item.unitPrice !== null
                            ? formatCurrency(item.unitPrice * item.quantity)
                            : '-'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Accepted Order Bump Offers */}
            {acceptedOffers.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-brand-pink flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ofertas Especiais Adicionadas</span>
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {acceptedOffers.length}{' '}
                    {acceptedOffers.length === 1 ? 'oferta' : 'ofertas'}
                  </span>
                </div>

                {acceptedOffers.map((bump) => {
                  const isRemoving = mutatingOfferId === bump.offer_id;
                  return (
                    <div
                      key={bump.offer_id}
                      className="p-3 rounded-2xl border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-14 rounded-xl overflow-hidden bg-white border border-amber-100 shrink-0">
                          <StoreProductImage
                            src={bump.thumbnail_url}
                            alt={bump.product_name}
                            aspectRatio="w-full h-full"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-pink text-white">
                            Oferta Especial
                          </span>
                          <h4 className="text-xs font-black text-brand-navy truncate mt-0.5">
                            {bump.product_name}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {bump.original_price > bump.promotional_price && (
                              <span className="text-[10px] font-bold text-slate-400 line-through">
                                {formatCurrency(bump.original_price * bump.quantity)}
                              </span>
                            )}
                            <span className="text-xs font-black text-emerald-700">
                              {formatCurrency(bump.subtotal)}
                            </span>
                            {bump.savings_amount > 0 && (
                              <span className="text-[10px] font-extrabold text-emerald-700">
                                (-{formatCurrency(bump.savings_amount)})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={mutatingOfferId !== null}
                        onClick={() => removeOffer(bump.offer_id)}
                        aria-label={`Remover oferta ${bump.product_name}`}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isRemoving ? (
                          <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* What is included bullet points */}
            <div className="space-y-2 text-xs font-semibold text-slate-600 bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2 text-brand-navy font-bold">
                <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0" />
                <span>Arquivos digitais em PDF de alta definição</span>
              </div>
              <div className="flex items-center gap-2 text-brand-navy font-bold">
                <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0" />
                <span>Pronto para imprimir em impressora comum</span>
              </div>
              <div className="flex items-center gap-2 text-brand-navy font-bold">
                <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0" />
                <span>Entrega automática em anexo direto no seu e-mail</span>
              </div>
            </div>

            {/* Pricing Summary Breakdown */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600 font-semibold">
                <span>Subtotal dos itens (conferido na API)</span>
                <span>{formatCurrency(pricing ? pricing.items_subtotal : estimatedTotal)}</span>
              </div>
              {acceptedOffers.length > 0 && pricing && (
                <>
                  <div className="flex justify-between text-slate-600 font-semibold">
                    <span>
                      Ofertas adicionais ({acceptedOffers.length})
                    </span>
                    <span>{formatCurrency(pricing.order_bumps_subtotal)}</span>
                  </div>
                  {pricing.order_bumps_savings > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Economia nas ofertas</span>
                      <span>-{formatCurrency(pricing.order_bumps_savings)}</span>
                    </div>
                  )}
                </>
              )}
              <div className="flex justify-between text-slate-600 font-semibold">
                <span>Frete (Envio por E-mail)</span>
                <span className="text-brand-green font-bold">GRÁTIS</span>
              </div>
              <div className="flex justify-between text-base sm:text-lg font-black text-brand-navy pt-2 border-t border-slate-100">
                <span>Total a Pagar</span>
                <span className="text-brand-navy">
                  {formatCurrency(pricing ? pricing.total_amount : estimatedTotal)}
                </span>
              </div>
            </div>

            {/* Security Guarantee */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-start gap-2.5 sm:gap-3">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] sm:text-xs text-amber-900 leading-relaxed font-semibold">
                <strong>Entrega por E-mail:</strong> Todos os PDFs dos produtos e kits adquiridos são enviados como anexos no seu e-mail logo após a aprovação do pagamento.
              </div>
            </div>
          </div>

          {/* Form Column */}
          <div className="order-2 lg:order-1 lg:col-span-7 bg-white rounded-3xl p-5 sm:p-8 border border-slate-100 shadow-soft space-y-6">
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-brand-navy tracking-tight break-words">
                Finalizar Compra
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
                Não é necessário criar conta. Seu material será entregue no e-mail informado abaixo.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Customer Info Section */}
              <div className="space-y-4">
                <h3 className="text-xs sm:text-sm font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-brand-purple shrink-0" />
                  <span>1. Seus Dados para Entrega</span>
                </h3>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    {...register('name')}
                    placeholder="Ex: Maria Clara Souza"
                    className="w-full px-3.5 sm:px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 focus:border-brand-pink text-xs sm:text-sm font-semibold transition-all"
                  />
                  {errors.name && (
                    <p className="text-rose-600 text-xs font-bold mt-1.5">{errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    CPF ou CNPJ *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    {...register('cpfCnpj')}
                    placeholder="Digite seu CPF ou CNPJ"
                    maxLength={18}
                    className="w-full px-3.5 sm:px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 focus:border-brand-pink text-xs sm:text-sm font-semibold transition-all"
                  />
                  <p className="text-[11px] text-slate-500 font-medium mt-1">
                    Necessário para gerar seu pagamento Pix.
                  </p>
                  {errors.cpfCnpj && (
                    <p className="text-rose-600 text-xs font-bold mt-1.5">
                      {errors.cpfCnpj.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    E-mail para Recebimento do Arquivo *
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      {...register('email')}
                      placeholder="seuemail@exemplo.com"
                      className="w-full px-3.5 sm:px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 focus:border-brand-pink text-xs sm:text-sm font-semibold transition-all"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute right-4 top-3.5 pointer-events-none" />
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">
                    Certifique-se de digitar corretamente. Os arquivos PDF serão enviados como anexos para este e-mail após a confirmação do pagamento.
                  </p>
                  {errors.email && (
                    <p className="text-rose-600 text-xs font-bold mt-1.5">{errors.email.message}</p>
                  )}
                </div>
              </div>

              {/* Payment Method Section */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-xs sm:text-sm font-black text-brand-navy uppercase tracking-wider flex items-center gap-2">
                  <CreditCard className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-brand-green shrink-0" />
                  <span>2. Forma de Pagamento</span>
                </h3>

                <div className="space-y-3">
                  <label
                    className={`p-3.5 sm:p-4 rounded-2xl border-2 cursor-pointer flex items-center justify-between transition-all ${
                      selectedPaymentMethod === 'pix'
                        ? 'border-brand-green bg-emerald-50/40 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        value="pix"
                        {...register('payment_method')}
                        className="w-4 h-4 text-brand-green focus:ring-brand-green"
                      />
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xs shrink-0">
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-xs sm:text-sm text-brand-navy">
                              PIX
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full uppercase">
                              Imediato
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                            Aprovação instantânea e liberação em segundos
                          </p>
                        </div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Order Bump Feedback & Carousel */}
              {orderBumpFeedback && (
                <div
                  role={orderBumpFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                    orderBumpFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : orderBumpFeedback.type === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {orderBumpFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{orderBumpFeedback.message}</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearOrderBumpFeedback}
                    aria-label="Fechar mensagem da oferta"
                    className="p-1 rounded-lg hover:bg-black/5 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <OrderBumpCarousel
                offers={eligibleOffers}
                rotationIntervalSeconds={rotationIntervalSeconds}
                loading={loadingOffers}
                mutatingOfferId={mutatingOfferId}
                onAcceptOffer={(offerId) => acceptOffer(offerId, 1)}
              />

              {/* Submit CTA */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={submitting || hasUnavailableItems || mutatingOfferId !== null}
                  className="candy-button w-full bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-base sm:text-lg py-3.5 sm:py-4 rounded-full flex items-center justify-center gap-2 cursor-pointer shadow-float disabled:opacity-50 transition-all"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Gerando Cobrança Segura...</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5 stroke-[2.5]" />
                      <span>CONFIRMAR E GERAR PAGAMENTO</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
