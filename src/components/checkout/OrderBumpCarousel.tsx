import React, { useCallback, useEffect, useState } from 'react';
import { PublicOrderBumpOffer } from '../../types';
import { OrderBumpCard } from './OrderBumpCard';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

interface OrderBumpCarouselProps {
  offers: PublicOrderBumpOffer[];
  rotationIntervalSeconds?: number;
  loading?: boolean;
  mutatingOfferId?: number | null;
  onAcceptOffer: (offerId: number) => void;
}

export const OrderBumpCarousel: React.FC<OrderBumpCarouselProps> = ({
  offers,
  rotationIntervalSeconds = 5,
  loading = false,
  mutatingOfferId = null,
  onAcceptOffer,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [interactionNonce, setInteractionNonce] = useState(0);

  // Clamp activeIndex whenever the eligible offers list changes
  useEffect(() => {
    if (offers.length === 0) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex((prev) => (prev >= offers.length ? 0 : prev));
  }, [offers.length]);

  const hasMultiple = offers.length > 1;
  const isPaused = isHovered || isFocused || mutatingOfferId !== null || !hasMultiple;
  const intervalMs = Math.max(1, rotationIntervalSeconds || 5) * 1000;

  useEffect(() => {
    if (isPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % offers.length);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPaused, intervalMs, offers.length, interactionNonce]);

  const goToIndex = useCallback(
    (index: number) => {
      if (offers.length === 0) return;
      const normalized = ((index % offers.length) + offers.length) % offers.length;
      setActiveIndex(normalized);
      setInteractionNonce((n) => n + 1);
    },
    [offers.length]
  );

  const handlePrev = useCallback(() => {
    goToIndex(activeIndex - 1);
  }, [activeIndex, goToIndex]);

  const handleNext = useCallback(() => {
    goToIndex(activeIndex + 1);
  }, [activeIndex, goToIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!hasMultiple) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  // Loading skeleton while fetching offers initially
  if (loading && offers.length === 0) {
    return (
      <div
        className="rounded-3xl border border-amber-200 bg-amber-50/40 p-5 animate-pulse space-y-3"
        aria-busy="true"
        aria-label="Carregando ofertas especiais"
      >
        <div className="flex items-center justify-between">
          <div className="h-5 w-44 rounded-full bg-amber-200/70" />
          <div className="h-5 w-20 rounded-full bg-emerald-200/70" />
        </div>
        <div className="flex gap-4 items-center">
          <div className="w-20 h-24 rounded-xl bg-amber-100 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-full rounded bg-slate-200" />
            <div className="h-8 w-40 rounded-full bg-amber-200/80 mt-2" />
          </div>
        </div>
      </div>
    );
  }

  // Hide completely when there are no eligible offers
  if (offers.length === 0) {
    return null;
  }

  const currentOffer = offers[activeIndex] || offers[0];

  return (
    <section
      role="region"
      aria-roledescription="carrossel"
      aria-label="Ofertas especiais exclusivas para o seu pedido"
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className="space-y-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink rounded-3xl"
    >
      {/* Header bar with manual controls when multiple offers exist */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5 text-xs font-black text-brand-navy">
          <Sparkles className="w-4 h-4 text-brand-pink shrink-0" />
          <span>Aproveite antes de finalizar</span>
        </div>

        {hasMultiple && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500">
              {activeIndex + 1} / {offers.length}
            </span>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Oferta anterior"
                className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-brand-navy flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Próxima oferta"
                className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-brand-navy flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active Offer Card */}
      <OrderBumpCard
        key={currentOffer.offer_id}
        offer={currentOffer}
        onAccept={onAcceptOffer}
        isAdding={mutatingOfferId === currentOffer.offer_id}
        disabled={mutatingOfferId !== null && mutatingOfferId !== currentOffer.offer_id}
      />

      {/* Position indicators when multiple offers exist */}
      {hasMultiple && (
        <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Navegação das ofertas">
          {offers.map((offer, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={offer.offer_id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Ir para oferta ${idx + 1}: ${offer.product.name}`}
                onClick={() => goToIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  isActive
                    ? 'w-6 bg-brand-pink'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
