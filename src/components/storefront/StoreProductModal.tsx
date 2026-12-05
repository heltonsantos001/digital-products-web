import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, ShoppingBag, X } from 'lucide-react';
import { Product } from '../../types';
import {
  formatCurrency,
  getProductPreviewSlides,
  hasProductInsidePreviews,
} from '../../utils/formatters';
import { StoreProductImage } from './StoreProductImage';

interface StoreProductModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onBuy: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
}

/**
 * Product details modal with direct checkout CTA and optional inside-preview gallery.
 */
export const StoreProductModal: React.FC<StoreProductModalProps> = ({
  product,
  isOpen,
  onClose,
  onBuy,
  onAddToCart,
}) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [product?.id, isOpen]);

  const showInsidePreview = hasProductInsidePreviews(product);
  const slides = useMemo(() => getProductPreviewSlides(product), [product]);

  if (!isOpen || !product) return null;

  const safeSlideIndex = slides.length > 0 ? activeSlideIndex % slides.length : 0;
  const activeSlide = slides[safeSlideIndex];
  const displayImageSrc = activeSlide?.src ?? product.thumbnail_url;

  const handlePrev = () => {
    if (slides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    if (slides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev + 1) % slides.length);
  };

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

        <div className="relative rounded-2xl overflow-hidden bg-[#f5effa] border border-[#ede5f8] aspect-[3/4] max-h-[380px] mx-auto flex items-center justify-center">
          <StoreProductImage
            key={displayImageSrc || product.id}
            src={displayImageSrc}
            alt={activeSlide ? `${product.name} - ${activeSlide.label}` : product.name}
            aspectRatio="aspect-[3/4]"
            className="w-full h-full object-contain"
          />

          {showInsidePreview && activeSlide && (
            <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-xs rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#352d43] shadow-xs border border-[#eee7f4] z-10">
              {activeSlide.label}
            </div>
          )}

          {showInsidePreview && slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#1e192c] shadow-sm flex items-center justify-center transition-all z-10 cursor-pointer"
                aria-label="Imagem anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#1e192c] shadow-sm flex items-center justify-center transition-all z-10 cursor-pointer"
                aria-label="Próxima imagem"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {showInsidePreview && slides.length > 1 && (
          <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#8264ad]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Espiar por dentro</span>
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {slides.map((slide, idx) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => setActiveSlideIndex(idx)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                    safeSlideIndex === idx
                      ? 'bg-[#1b1d33] text-white'
                      : 'bg-[#f5effa] text-[#554c67] hover:bg-[#ecdeff]'
                  }`}
                >
                  {slide.label}
                </button>
              ))}
            </div>
          </div>
        )}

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

          <div className="mt-5 pt-4 border-t border-[#f0ebf5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="block text-[10px] text-[#9a91a6] font-medium">
                Valor único
              </span>
              <strong className="font-black text-2xl text-[#1e182b]">
                {formatCurrency(product.price)}
              </strong>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onAddToCart && (
                <button
                  type="button"
                  onClick={() => onAddToCart(product)}
                  className="rounded-xl border border-[#1b1d33] bg-white hover:bg-[#FAF8F5] text-[#1b1d33] font-black text-xs px-3.5 py-3.5 transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Carrinho</span>
                </button>
              )}

              <button
                onClick={() => onBuy(product)}
                className="flex-1 sm:flex-initial rounded-xl bg-[#1b1d33] hover:bg-[#111322] text-white font-black text-xs sm:text-sm px-5 py-3.5 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <span>Comprar agora</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
