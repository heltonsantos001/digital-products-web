import React, { useEffect, useMemo, useState } from 'react';
import {
  AdminOrderBumpCampaign,
  OrderBumpDiscountType,
  OrderBumpOfferInput,
  OrderBumpStatus,
  OrderBumpTriggerMode,
  Product,
  ProductKit,
  SaveOrderBumpCampaignInput,
} from '../../types';
import { productService } from '../../services/product.service';
import { kitService } from '../../services/kit.service';
import { orderBumpService } from '../../services/orderBump.service';
import { getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';
import { StoreProductImage } from '../storefront/StoreProductImage';
import { StoreKitCover } from '../storefront/StoreKitCover';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  Loader2,
  Package,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface OrderBumpCampaignFormModalProps {
  mode: 'create' | 'edit';
  campaign?: AdminOrderBumpCampaign;
  onClose: () => void;
  onSuccess: (message: string, savedCampaign: AdminOrderBumpCampaign) => void;
}

interface TriggerDraft {
  key: string;
  trigger_type: 'product' | 'kit';
  product_id?: number;
  kit_id?: number;
  name: string;
  price: number | null;
  status: string | null;
  thumbnail_url?: string | null;
  includedProducts?: Array<{ id: number; name: string; thumbnail_url: string | null }>;
}

interface OfferDraft {
  key: string;
  id?: number;
  offered_product_id: number;
  product_name: string;
  product_thumbnail_url: string | null;
  original_price: number;
  product_status: string;
  has_digital_file: boolean;
  discount_type: OrderBumpDiscountType;
  discount_value: string;
  display_order: number;
  status: OrderBumpStatus;
  max_quantity: string;
  allow_if_in_cart: boolean;
  min_cart_total: string;
  required_product_ids: number[];
  required_kit_ids: number[];
  required_trigger_mode: 'any' | 'all';
  excluded_product_ids: number[];
  showAdvancedRules: boolean;
}

type FormStep = 1 | 2 | 3;

function toDateTimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

function fromDateTimeLocalValue(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function computeInformativePromo(
  originalPrice: number,
  discountType: OrderBumpDiscountType,
  discountValueRaw: string
): { promo: number | null; savings: number | null } {
  const val = Number(discountValueRaw);
  if (!Number.isFinite(val) || val < 0 || discountValueRaw.trim() === '') {
    return { promo: null, savings: null };
  }
  if (discountType === 'percentage') {
    const clampedPct = Math.min(100, Math.max(0, val));
    const savings = Number(((originalPrice * clampedPct) / 100).toFixed(2));
    return {
      promo: Math.max(0, Number((originalPrice - savings).toFixed(2))),
      savings,
    };
  }
  const savings = Math.min(originalPrice, Math.max(0, val));
  return {
    promo: Math.max(0, Number((originalPrice - savings).toFixed(2))),
    savings: Number(savings.toFixed(2)),
  };
}

export const OrderBumpCampaignFormModal: React.FC<OrderBumpCampaignFormModalProps> = ({
  mode,
  campaign,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<FormStep>(1);

  // Section 1 — General info
  const [name, setName] = useState(campaign?.name || '');
  const [internalDescription, setInternalDescription] = useState(
    campaign?.internal_description || ''
  );
  const [status, setStatus] = useState<OrderBumpStatus>(campaign?.status || 'active');
  const [startsAt, setStartsAt] = useState(() => toDateTimeLocalValue(campaign?.starts_at));
  const [endsAt, setEndsAt] = useState(() => toDateTimeLocalValue(campaign?.ends_at));
  const [rotationIntervalSeconds, setRotationIntervalSeconds] = useState(
    campaign ? String(campaign.rotation_interval_seconds) : '5'
  );
  const [maxOffersPerOrder, setMaxOffersPerOrder] = useState(
    campaign?.max_offers_per_order ? String(campaign.max_offers_per_order) : ''
  );

  // Section 2 — Triggers
  const [triggerMode, setTriggerMode] = useState<OrderBumpTriggerMode>(
    campaign?.trigger_mode || 'any'
  );
  const [triggers, setTriggers] = useState<TriggerDraft[]>(() =>
    (campaign?.triggers || []).map((t) => ({
      key: t.trigger_type === 'kit' ? `kit:${t.kit_id}` : `product:${t.product_id}`,
      trigger_type: t.trigger_type,
      product_id: t.product_id ?? undefined,
      kit_id: t.kit_id ?? undefined,
      name:
        t.trigger_type === 'kit'
          ? t.kit_name || `Kit #${t.kit_id}`
          : t.product_name || `Produto #${t.product_id}`,
      price: t.trigger_type === 'kit' ? (t.kit_price ?? null) : (t.product_price ?? null),
      status: t.trigger_type === 'kit' ? (t.kit_status ?? null) : (t.product_status ?? null),
    }))
  );

  // Section 3 — Offers
  const [offers, setOffers] = useState<OfferDraft[]>(() =>
    (campaign?.offers || []).map((o, idx) => ({
      key: `offer-${o.id}-${idx}`,
      id: o.id,
      offered_product_id: o.offered_product_id,
      product_name: o.product_name,
      product_thumbnail_url: o.product_thumbnail_url,
      original_price: Number(o.original_price),
      product_status: o.product_status,
      has_digital_file: o.has_digital_file,
      discount_type: o.discount_type,
      discount_value: String(o.discount_value ?? 0),
      display_order: o.display_order ?? idx,
      status: o.status,
      max_quantity: String(o.max_quantity || 1),
      allow_if_in_cart: Boolean(o.allow_if_in_cart),
      min_cart_total:
        o.min_cart_total !== null && o.min_cart_total !== undefined
          ? String(o.min_cart_total)
          : '',
      required_product_ids: o.eligibility_rules?.required_product_ids || [],
      required_kit_ids: o.eligibility_rules?.required_kit_ids || [],
      required_trigger_mode: o.eligibility_rules?.required_trigger_mode || 'any',
      excluded_product_ids: o.eligibility_rules?.excluded_product_ids || [],
      showAdvancedRules: false,
    }))
  );

  // Catalog search state (uses real backend API endpoints)
  const [triggerSearch, setTriggerSearch] = useState('');
  const [offerSearch, setOfferSearch] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [catalogKits, setCatalogKits] = useState<ProductKit[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = async (searchQuery?: string) => {
    setLoadingCatalog(true);
    try {
      const [productsRes, kitsRes] = await Promise.all([
        productService.list({
          search: searchQuery?.trim() || undefined,
          limit: 50,
        }),
        kitService.listAdmin({
          search: searchQuery?.trim() || undefined,
          limit: 50,
        }),
      ]);
      setCatalogProducts(productsRes.products || []);
      setCatalogKits(kitsRes.kits || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const handleApiSearch = (term: string) => {
    loadCatalog(term);
  };

  const filteredTriggerProducts = useMemo(() => {
    const term = triggerSearch.trim().toLowerCase();
    return catalogProducts
      .filter((p) => p.status !== 'archived')
      .filter(
        (p) =>
          !term ||
          p.name.toLowerCase().includes(term) ||
          (p.category_name || '').toLowerCase().includes(term)
      );
  }, [catalogProducts, triggerSearch]);

  const filteredTriggerKits = useMemo(() => {
    const term = triggerSearch.trim().toLowerCase();
    return catalogKits
      .filter((k) => k.status !== 'archived')
      .filter((k) => !term || k.name.toLowerCase().includes(term));
  }, [catalogKits, triggerSearch]);

  const filteredOfferProducts = useMemo(() => {
    const term = offerSearch.trim().toLowerCase();
    return catalogProducts
      .filter((p) => p.status !== 'archived')
      .filter(
        (p) =>
          !term ||
          p.name.toLowerCase().includes(term) ||
          (p.category_name || '').toLowerCase().includes(term)
      );
  }, [catalogProducts, offerSearch]);

  const addProductTrigger = (product: Product) => {
    setError(null);
    const key = `product:${product.id}`;
    if (triggers.some((t) => t.key === key)) return;
    setTriggers((prev) => [
      ...prev,
      {
        key,
        trigger_type: 'product',
        product_id: product.id,
        name: product.name,
        price: Number(product.price),
        status: product.status,
        thumbnail_url: product.thumbnail_url,
      },
    ]);
  };

  const addKitTrigger = (kit: ProductKit) => {
    setError(null);
    const key = `kit:${kit.id}`;
    if (triggers.some((t) => t.key === key)) return;
    setTriggers((prev) => [
      ...prev,
      {
        key,
        trigger_type: 'kit',
        kit_id: kit.id,
        name: kit.name,
        price: Number(kit.price),
        status: kit.status,
        includedProducts: (kit.products || []).map((p) => ({
          id: p.id,
          name: p.name,
          thumbnail_url: p.thumbnail_url,
        })),
      },
    ]);
  };

  const removeTrigger = (key: string) => {
    setTriggers((prev) => prev.filter((t) => t.key !== key));
  };

  const addOfferProduct = (product: Product) => {
    setError(null);
    if (product.status !== 'active') {
      setError(`O produto "${product.name}" não está ativo e não pode ser adicionado como oferta.`);
      return;
    }
    if (offers.some((o) => o.offered_product_id === product.id)) {
      setError(`O produto "${product.name}" já está na lista de ofertas desta campanha.`);
      return;
    }

    setOffers((prev) => [
      ...prev,
      {
        key: `offer-new-${product.id}-${Date.now()}`,
        offered_product_id: product.id,
        product_name: product.name,
        product_thumbnail_url: product.thumbnail_url,
        original_price: Number(product.price),
        product_status: product.status,
        has_digital_file: Boolean(product.file),
        discount_type: 'percentage',
        discount_value: '20',
        display_order: prev.length,
        status: 'active',
        max_quantity: '1',
        allow_if_in_cart: false,
        min_cart_total: '',
        required_product_ids: [],
        required_kit_ids: [],
        required_trigger_mode: 'any',
        excluded_product_ids: [],
        showAdvancedRules: false,
      },
    ]);
  };

  const updateOffer = (key: string, patch: Partial<OfferDraft>) => {
    setOffers((prev) => prev.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  };

  const removeOffer = (key: string) => {
    setOffers((prev) =>
      prev
        .filter((o) => o.key !== key)
        .map((o, idx) => ({ ...o, display_order: idx }))
    );
  };

  const moveOffer = (index: number, direction: -1 | 1) => {
    setOffers((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy.map((o, idx) => ({ ...o, display_order: idx }));
    });
  };

  const toggleRuleId = (
    offerKey: string,
    field: 'required_product_ids' | 'required_kit_ids' | 'excluded_product_ids',
    id: number
  ) => {
    setOffers((prev) =>
      prev.map((o) => {
        if (o.key !== offerKey) return o;
        const current = o[field];
        const next = current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id];
        return { ...o, [field]: next };
      })
    );
  };

  const validateStep = (targetStep: FormStep): string | null => {
    if (targetStep === 1) {
      if (name.trim().length < 2) {
        return 'Informe o nome da campanha (mínimo de 2 caracteres).';
      }
      const interval = Number(rotationIntervalSeconds);
      if (!Number.isInteger(interval) || interval < 1 || interval > 300) {
        return 'O intervalo de rotação deve ser um número inteiro entre 1 e 300 segundos.';
      }
      if (maxOffersPerOrder.trim() !== '') {
        const maxOffers = Number(maxOffersPerOrder);
        if (!Number.isInteger(maxOffers) || maxOffers <= 0) {
          return 'O limite de ofertas por pedido deve ser um inteiro maior que zero.';
        }
      }
      const startIso = fromDateTimeLocalValue(startsAt);
      const endIso = fromDateTimeLocalValue(endsAt);
      if (startIso && endIso && new Date(endIso) < new Date(startIso)) {
        return 'A data final não pode ser anterior à data inicial.';
      }
    }

    if (targetStep === 2 && triggers.length === 0) {
      return 'Selecione pelo menos 1 produto ou kit gatilho para a campanha.';
    }

    if (targetStep === 3) {
      if (offers.length === 0) {
        return 'Adicione pelo menos 1 produto como oferta na campanha.';
      }
      for (const offer of offers) {
        const discountVal = Number(offer.discount_value);
        if (
          offer.discount_value.trim() === '' ||
          !Number.isFinite(discountVal) ||
          discountVal < 0
        ) {
          return `Informe um desconto válido para "${offer.product_name}".`;
        }
        if (offer.discount_type === 'percentage' && discountVal > 100) {
          return `O desconto percentual de "${offer.product_name}" deve estar entre 0% e 100%.`;
        }
        const maxQty = Number(offer.max_quantity);
        if (!Number.isInteger(maxQty) || maxQty <= 0) {
          return `A quantidade máxima de "${offer.product_name}" deve ser maior que zero.`;
        }
        if (offer.min_cart_total.trim() !== '') {
          const minTotal = Number(offer.min_cart_total);
          if (!Number.isFinite(minTotal) || minTotal < 0) {
            return `O valor mínimo do carrinho de "${offer.product_name}" não pode ser negativo.`;
          }
        }
      }
    }

    return null;
  };

  const handleGoToStep = (nextStep: FormStep) => {
    setError(null);
    if (nextStep > step) {
      for (let s = step; s < nextStep; s++) {
        const err = validateStep(s as FormStep);
        if (err) {
          setError(err);
          return;
        }
      }
    }
    setStep(nextStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const s of [1, 2, 3] as FormStep[]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }

    const payload: SaveOrderBumpCampaignInput = {
      name: name.trim(),
      internal_description: internalDescription.trim() ? internalDescription.trim() : null,
      status,
      trigger_mode: triggerMode,
      starts_at: fromDateTimeLocalValue(startsAt),
      ends_at: fromDateTimeLocalValue(endsAt),
      rotation_interval_seconds: Number(rotationIntervalSeconds),
      max_offers_per_order: maxOffersPerOrder.trim() ? Number(maxOffersPerOrder) : null,
      triggers: triggers.map((t) =>
        t.trigger_type === 'kit'
          ? { trigger_type: 'kit', kit_id: t.kit_id }
          : { trigger_type: 'product', product_id: t.product_id }
      ),
      offers: offers.map((o, idx): OrderBumpOfferInput => {
        const minCartTotal =
          o.min_cart_total.trim() !== '' ? Number(o.min_cart_total) : null;
        const eligibilityRules: OrderBumpOfferInput['eligibility_rules'] = {
          allow_if_in_cart: o.allow_if_in_cart,
          min_cart_total: minCartTotal,
        };
        if (o.required_product_ids.length > 0) {
          eligibilityRules.required_product_ids = o.required_product_ids;
        }
        if (o.required_kit_ids.length > 0) {
          eligibilityRules.required_kit_ids = o.required_kit_ids;
        }
        if (o.required_product_ids.length > 0 || o.required_kit_ids.length > 0) {
          eligibilityRules.required_trigger_mode = o.required_trigger_mode;
        }
        if (o.excluded_product_ids.length > 0) {
          eligibilityRules.excluded_product_ids = o.excluded_product_ids;
        }

        return {
          ...(o.id ? { id: o.id } : {}),
          offered_product_id: o.offered_product_id,
          discount_type: o.discount_type,
          discount_value: Number(o.discount_value),
          promotional_price: null,
          display_order: Number.isInteger(Number(o.display_order))
            ? Number(o.display_order)
            : idx,
          status: o.status,
          max_quantity: Number(o.max_quantity),
          allow_if_in_cart: o.allow_if_in_cart,
          min_cart_total: minCartTotal,
          eligibility_rules: eligibilityRules,
        };
      }),
    };

    setSaving(true);
    try {
      const saved =
        mode === 'create'
          ? await orderBumpService.create(payload)
          : await orderBumpService.update(campaign!.id, payload);
      onSuccess(
        mode === 'create'
          ? 'Campanha de Order Bump criada com sucesso!'
          : 'Campanha de Order Bump atualizada com sucesso!',
        saved
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const stepsMeta: Array<{ id: FormStep; label: string; desc: string }> = [
    { id: 1, label: '1. Informações Gerais', desc: 'Nome, validade e rotação' },
    { id: 2, label: '2. Produtos Gatilho', desc: 'Produtos ou kits que ativam' },
    { id: 3, label: '3. Ofertas', desc: 'Produtos, descontos e regras' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'create'
          ? 'Criar Campanha de Order Bump'
          : `Editar Campanha ${campaign?.name || ''}`
      }
    >
      <div className="bg-white rounded-3xl max-w-5xl w-full p-5 sm:p-8 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-brand-pink mb-0.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Order Bump</span>
            </span>
            <h3 className="font-black text-brand-navy text-lg sm:text-xl">
              {mode === 'create'
                ? 'Nova Campanha de Order Bump'
                : `Editar Campanha #${campaign?.id}`}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Fechar formulário"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {stepsMeta.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleGoToStep(s.id)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-brand-pink bg-rose-50/60 shadow-xs'
                    : completed
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-black ${
                      active
                        ? 'text-brand-pink'
                        : completed
                        ? 'text-emerald-700'
                        : 'text-brand-navy'
                    }`}
                  >
                    {s.label}
                  </span>
                  {completed && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">
                  {s.desc}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs font-bold text-slate-700">
          {/* SECTION 1: General Info */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block mb-1" htmlFor="ob-name">
                    Nome da campanha *
                  </label>
                  <input
                    id="ob-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Oferta Complementar Recortes"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                <div>
                  <label className="block mb-1" htmlFor="ob-status">
                    Status da campanha
                  </label>
                  <select
                    id="ob-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as OrderBumpStatus)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50 bg-white"
                  >
                    <option value="active">Ativa</option>
                    <option value="inactive">Inativa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1" htmlFor="ob-desc">
                  Descrição interna (visível apenas para administradores)
                </label>
                <textarea
                  id="ob-desc"
                  rows={3}
                  value={internalDescription}
                  onChange={(e) => setInternalDescription(e.target.value)}
                  placeholder="Observações sobre objetivo, público ou regras desta campanha..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block mb-1" htmlFor="ob-starts-at">
                    Data inicial (opcional)
                  </label>
                  <input
                    id="ob-starts-at"
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                <div>
                  <label className="block mb-1" htmlFor="ob-ends-at">
                    Data final (opcional)
                  </label>
                  <input
                    id="ob-ends-at"
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                <div>
                  <label className="block mb-1" htmlFor="ob-rotation">
                    Intervalo de rotação (seg) *
                  </label>
                  <input
                    id="ob-rotation"
                    type="number"
                    min={1}
                    max={300}
                    required
                    value={rotationIntervalSeconds}
                    onChange={(e) => setRotationIntervalSeconds(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                <div>
                  <label className="block mb-1" htmlFor="ob-max-offers">
                    Limite de ofertas por pedido
                  </label>
                  <input
                    id="ob-max-offers"
                    type="number"
                    min={1}
                    value={maxOffersPerOrder}
                    onChange={(e) => setMaxOffersPerOrder(e.target.value)}
                    placeholder="Sem limite"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: Trigger Products & Kits */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Trigger Mode Selector */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="text-xs font-black text-brand-navy block">
                  Regra de ativação dos gatilhos
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-2xl border-2 cursor-pointer flex items-start gap-2.5 transition-all ${
                      triggerMode === 'any'
                        ? 'border-brand-pink bg-white shadow-xs'
                        : 'border-slate-200 bg-white/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="trigger_mode"
                      value="any"
                      checked={triggerMode === 'any'}
                      onChange={() => setTriggerMode('any')}
                      className="mt-0.5"
                    />
                    <div>
                      <span className="block font-black text-brand-navy">
                        Qualquer produto selecionado (ANY)
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        Basta 1 dos produtos/kits selecionados estar no carrinho para ativar a campanha.
                      </span>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-2xl border-2 cursor-pointer flex items-start gap-2.5 transition-all ${
                      triggerMode === 'all'
                        ? 'border-brand-pink bg-white shadow-xs'
                        : 'border-slate-200 bg-white/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="trigger_mode"
                      value="all"
                      checked={triggerMode === 'all'}
                      onChange={() => setTriggerMode('all')}
                      className="mt-0.5"
                    />
                    <div>
                      <span className="block font-black text-brand-navy">
                        Todos os selecionados (ALL)
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        Todos os produtos e kits selecionados precisam estar presentes no carrinho.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Catalog Search */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={triggerSearch}
                        onChange={(e) => setTriggerSearch(e.target.value)}
                        placeholder="Pesquisar produtos ou kits gatilho..."
                        className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                      />
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApiSearch(triggerSearch)}
                      className="px-3.5 py-2.5 rounded-2xl bg-brand-navy text-white text-xs font-bold hover:bg-brand-navy-800 cursor-pointer"
                    >
                      Buscar API
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-2xl max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {loadingCatalog ? (
                      <div className="py-10 flex items-center justify-center text-slate-400 gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Carregando catálogo...</span>
                      </div>
                    ) : (
                      <>
                        {filteredTriggerProducts.map((p) => {
                          const selected = triggers.some(
                            (t) => t.trigger_type === 'product' && t.product_id === p.id
                          );
                          return (
                            <div
                              key={`p-${p.id}`}
                              className="p-2.5 flex items-center justify-between gap-2 hover:bg-slate-50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                                  <StoreProductImage
                                    src={p.thumbnail_url}
                                    alt={p.name}
                                    aspectRatio="w-full h-full"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-[10px] font-black uppercase text-brand-purple">
                                    Produto
                                  </span>
                                  <p className="text-xs font-extrabold text-brand-navy truncate">
                                    {p.name}
                                  </p>
                                  <p className="text-[11px] font-semibold text-slate-500">
                                    {formatCurrency(p.price)}
                                  </p>
                                </div>
                              </div>
                              {selected ? (
                                <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                                  Selecionado
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => addProductTrigger(p)}
                                  aria-label={`Selecionar gatilho produto ${p.name}`}
                                  className="px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[11px] font-bold hover:bg-brand-navy-800 cursor-pointer shrink-0"
                                >
                                  Adicionar
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {filteredTriggerKits.map((k) => {
                          const selected = triggers.some(
                            (t) => t.trigger_type === 'kit' && t.kit_id === k.id
                          );
                          return (
                            <div
                              key={`k-${k.id}`}
                              className="p-2.5 flex items-center justify-between gap-2 hover:bg-slate-50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                                  <StoreKitCover
                                    kitName={k.name}
                                    products={k.products || []}
                                    aspectRatio="w-full h-full"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-amber-700">
                                    <Layers className="w-3 h-3" />
                                    Kit
                                  </span>
                                  <p className="text-xs font-extrabold text-brand-navy truncate">
                                    {k.name}
                                  </p>
                                  <p className="text-[11px] font-semibold text-slate-500">
                                    {formatCurrency(k.price)}
                                  </p>
                                </div>
                              </div>
                              {selected ? (
                                <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[10px] font-black shrink-0">
                                  Selecionado
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => addKitTrigger(k)}
                                  aria-label={`Selecionar gatilho kit ${k.name}`}
                                  className="px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[11px] font-bold hover:bg-brand-navy-800 cursor-pointer shrink-0"
                                >
                                  Adicionar
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {filteredTriggerProducts.length === 0 &&
                          filteredTriggerKits.length === 0 && (
                            <div className="p-6 text-center text-slate-400 text-xs">
                              Nenhum produto ou kit encontrado.
                            </div>
                          )}
                      </>
                    )}
                  </div>
                </div>

                {/* Selected Triggers */}
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-brand-navy">
                      Gatilhos Selecionados ({triggers.length})
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Modo: {triggerMode.toUpperCase()}
                    </span>
                  </div>

                  {triggers.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-slate-300 text-center text-slate-400 text-xs">
                      Selecione ao menos um produto ou kit à esquerda.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {triggers.map((t) => (
                        <div
                          key={t.key}
                          className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase text-brand-pink">
                              {t.trigger_type === 'kit' ? 'Kit' : 'Produto'}
                            </span>
                            <p className="text-xs font-extrabold text-brand-navy truncate">
                              {t.name}
                            </p>
                            {t.price !== null && (
                              <span className="text-[11px] font-semibold text-slate-500">
                                {formatCurrency(t.price)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeTrigger(t.key)}
                            aria-label={`Remover gatilho ${t.name}`}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Offers */}
          {step === 3 && (
            <div className="space-y-5">
              {/* Informative pricing disclaimer */}
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px] sm:text-xs font-semibold flex items-start gap-2.5">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  Os valores promocionais exibidos abaixo são apenas <strong>informativos</strong> para auxiliar na configuração. O backend recalcula e valida todos os preços e descontos no momento do checkout.
                </span>
              </div>

              {/* Add Offer Search */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-black text-brand-navy flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-brand-pink" />
                    <span>Adicionar Produto às Ofertas</span>
                  </span>
                  <div className="flex items-center gap-2 flex-1 sm:max-w-md">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={offerSearch}
                        onChange={(e) => setOfferSearch(e.target.value)}
                        placeholder="Pesquisar produto para ofertar..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                      />
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApiSearch(offerSearch)}
                      className="px-3 py-2 rounded-xl bg-brand-navy text-white text-[11px] font-bold hover:bg-brand-navy-800 cursor-pointer shrink-0"
                    >
                      Buscar API
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
                  {filteredOfferProducts.map((p) => {
                    const alreadyAdded = offers.some((o) => o.offered_product_id === p.id);
                    const disabled = alreadyAdded || p.status !== 'active';
                    return (
                      <div
                        key={`offer-pick-${p.id}`}
                        className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <StoreProductImage
                              src={p.thumbnail_url}
                              alt={p.name}
                              aspectRatio="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold text-brand-navy truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] font-semibold text-slate-500">
                              {formatCurrency(p.price)}
                              {p.status !== 'active' ? ` • ${p.status}` : ''}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => addOfferProduct(p)}
                          aria-label={`Adicionar oferta ${p.name}`}
                          className="p-1.5 rounded-lg bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          {alreadyAdded ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Configured Offers List */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-brand-navy">
                  Ofertas Configuradas ({offers.length})
                </h4>

                {offers.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-slate-400 text-xs">
                    Nenhuma oferta adicionada ainda. Selecione um produto acima.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {offers.map((offer, idx) => {
                      const info = computeInformativePromo(
                        offer.original_price,
                        offer.discount_type,
                        offer.discount_value
                      );

                      return (
                        <div
                          key={offer.key}
                          className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-xs"
                        >
                          {/* Offer Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                <StoreProductImage
                                  src={offer.product_thumbnail_url}
                                  alt={offer.product_name}
                                  aspectRatio="w-full h-full"
                                />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[10px] font-black uppercase text-brand-pink">
                                  Oferta #{idx + 1}
                                </span>
                                <h5 className="text-xs sm:text-sm font-black text-brand-navy truncate">
                                  {offer.product_name}
                                </h5>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500 mt-0.5">
                                  <span>
                                    Original: <strong>{formatCurrency(offer.original_price)}</strong>
                                  </span>
                                  {info.promo !== null && (
                                    <span className="text-emerald-700 font-extrabold">
                                      • Prévia promocional (informativo):{' '}
                                      {formatCurrency(info.promo)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 self-end sm:self-center">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveOffer(idx, -1)}
                                title="Mover para cima"
                                aria-label={`Mover ${offer.product_name} para cima`}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === offers.length - 1}
                                onClick={() => moveOffer(idx, 1)}
                                title="Mover para baixo"
                                aria-label={`Mover ${offer.product_name} para baixo`}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeOffer(offer.key)}
                                title="Remover oferta"
                                aria-label={`Remover oferta ${offer.product_name}`}
                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Offer Core Fields */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                            <div>
                              <label className="block text-[11px] mb-1">Tipo de desconto</label>
                              <select
                                aria-label={`Tipo de desconto ${offer.product_name}`}
                                value={offer.discount_type}
                                onChange={(e) =>
                                  updateOffer(offer.key, {
                                    discount_type: e.target.value as OrderBumpDiscountType,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                              >
                                <option value="percentage">Percentual (%)</option>
                                <option value="fixed">Valor fixo (R$)</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] mb-1">
                                {offer.discount_type === 'percentage'
                                  ? 'Desconto (%)'
                                  : 'Desconto (R$)'}
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                max={offer.discount_type === 'percentage' ? 100 : undefined}
                                aria-label={`Valor do desconto ${offer.product_name}`}
                                value={offer.discount_value}
                                onChange={(e) =>
                                  updateOffer(offer.key, { discount_value: e.target.value })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] mb-1">Ordem de exibição</label>
                              <input
                                type="number"
                                min={0}
                                aria-label={`Ordem de exibição ${offer.product_name}`}
                                value={offer.display_order}
                                onChange={(e) =>
                                  updateOffer(offer.key, {
                                    display_order: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] mb-1">Qtd. máxima</label>
                              <input
                                type="number"
                                min={1}
                                aria-label={`Quantidade máxima ${offer.product_name}`}
                                value={offer.max_quantity}
                                onChange={(e) =>
                                  updateOffer(offer.key, { max_quantity: e.target.value })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] mb-1">Status da oferta</label>
                              <select
                                aria-label={`Status oferta ${offer.product_name}`}
                                value={offer.status}
                                onChange={(e) =>
                                  updateOffer(offer.key, {
                                    status: e.target.value as OrderBumpStatus,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                              >
                                <option value="active">Ativa</option>
                                <option value="inactive">Inativa</option>
                              </select>
                            </div>
                          </div>

                          {/* Min cart total + Allow if in cart + Advanced rules toggle */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
                            <div>
                              <label className="block text-[11px] mb-1">
                                Valor mínimo do carrinho (R$)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Opcional"
                                aria-label={`Valor mínimo do carrinho ${offer.product_name}`}
                                value={offer.min_cart_total}
                                onChange={(e) =>
                                  updateOffer(offer.key, { min_cart_total: e.target.value })
                                }
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                              />
                            </div>

                            <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={offer.allow_if_in_cart}
                                onChange={(e) =>
                                  updateOffer(offer.key, { allow_if_in_cart: e.target.checked })
                                }
                              />
                              <span className="text-[11px] font-bold text-brand-navy">
                                Permitir mesmo se já estiver no carrinho
                              </span>
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                updateOffer(offer.key, {
                                  showAdvancedRules: !offer.showAdvancedRules,
                                })
                              }
                              className="px-3 py-2.5 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Settings2 className="w-3.5 h-3.5 text-brand-purple" />
                              <span>
                                {offer.showAdvancedRules
                                  ? 'Ocultar Regras Adicionais'
                                  : 'Regras de Elegibilidade'}
                              </span>
                            </button>
                          </div>

                          {offer.showAdvancedRules && (
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <span className="block text-[11px] font-black text-brand-navy mb-1.5">
                                    Produtos obrigatórios no carrinho
                                  </span>
                                  <div className="max-h-28 overflow-y-auto space-y-1 bg-white p-2 rounded-xl border border-slate-200">
                                    {catalogProducts.map((p) => (
                                      <label
                                        key={`req-p-${p.id}`}
                                        className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={offer.required_product_ids.includes(p.id)}
                                          onChange={() =>
                                            toggleRuleId(offer.key, 'required_product_ids', p.id)
                                          }
                                        />
                                        <span className="truncate">{p.name}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <span className="block text-[11px] font-black text-brand-navy mb-1.5">
                                    Produtos que excluem esta oferta
                                  </span>
                                  <div className="max-h-28 overflow-y-auto space-y-1 bg-white p-2 rounded-xl border border-slate-200">
                                    {catalogProducts.map((p) => (
                                      <label
                                        key={`exc-p-${p.id}`}
                                        className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={offer.excluded_product_ids.includes(p.id)}
                                          onChange={() =>
                                            toggleRuleId(offer.key, 'excluded_product_ids', p.id)
                                          }
                                        />
                                        <span className="truncate">{p.name}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <span className="block text-[11px] font-black text-brand-navy mb-1.5">
                                    Kits obrigatórios no carrinho
                                  </span>
                                  <div className="max-h-24 overflow-y-auto space-y-1 bg-white p-2 rounded-xl border border-slate-200">
                                    {catalogKits.map((k) => (
                                      <label
                                        key={`req-k-${k.id}`}
                                        className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={offer.required_kit_ids.includes(k.id)}
                                          onChange={() =>
                                            toggleRuleId(offer.key, 'required_kit_ids', k.id)
                                          }
                                        />
                                        <span className="truncate">{k.name}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <span className="block text-[11px] font-black text-brand-navy mb-1.5">
                                    Modo dos itens obrigatórios
                                  </span>
                                  <select
                                    value={offer.required_trigger_mode}
                                    onChange={(e) =>
                                      updateOffer(offer.key, {
                                        required_trigger_mode: e.target.value as 'any' | 'all',
                                      })
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                                  >
                                    <option value="any">Qualquer um selecionado (ANY)</option>
                                    <option value="all">Todos os selecionados (ALL)</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Navigation & Submit */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => handleGoToStep((step - 1) as FormStep)}
                  className="px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => handleGoToStep((step + 1) as FormStep)}
                  className="px-5 py-2.5 rounded-2xl bg-brand-navy hover:bg-brand-navy-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Próxima Etapa</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="candy-button bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-xs px-6 py-2.5 rounded-2xl shadow-candy disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {saving
                      ? 'Salvando...'
                      : mode === 'create'
                      ? 'Salvar Campanha'
                      : 'Salvar Alterações'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
