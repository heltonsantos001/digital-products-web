import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Layers,
  Loader2,
  Mail,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { kitService } from '../../services/kit.service';
import { useCart } from '../../contexts/CartContext';
import { ProductKit } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { getErrorMessage } from '../../services/api';
import { StoreHeader } from '../../components/storefront/StoreHeader';
import { StoreFooter } from '../../components/storefront/StoreFooter';
import { StoreKitCover } from '../../components/storefront/StoreKitCover';
import { StoreProductImage } from '../../components/storefront/StoreProductImage';

export const KitDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addKit, openDrawer } = useCart();

  const [kit, setKit] = useState<ProductKit | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadKit = async () => {
      const numericId = Number(id);
      if (!numericId || Number.isNaN(numericId)) {
        setErrorMsg('Kit não encontrado.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const data = await kitService.getPublicById(numericId);
        if (isMounted) {
          setKit(data);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(getErrorMessage(err));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadKit();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleAddToCart = () => {
    if (!kit) return;
    addKit(kit, 1);
    openDrawer();
  };

  const handleBuyNow = () => {
    if (!kit) return;
    navigate(`/checkout?kit_id=${kit.id}`);
  };

  const products = kit?.products || [];
  const savings = kit
    ? Math.max(0, Number(kit.individual_total_price || 0) - Number(kit.price || 0))
    : 0;

  return (
    <div className="min-h-screen bg-[#DECBB0] text-[#241c14] storefront-theme selection:bg-[#CDB79A]">
      <StoreHeader />

      <main className="py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="mb-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[#1e192c] hover:text-[#8C6D46] transition-colors bg-white/80 px-4 py-2 rounded-full border border-[#cebfa8]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para a loja</span>
            </Link>
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl border border-[#cebfa8] p-16 text-center shadow-xs">
              <Loader2 className="w-9 h-9 animate-spin text-[#1b1d33] mx-auto mb-3" />
              <p className="text-sm font-bold text-[#4d4033]">Carregando detalhes do kit...</p>
            </div>
          ) : errorMsg || !kit ? (
            <div className="bg-white rounded-3xl border border-[#cebfa8] p-10 text-center max-w-md mx-auto shadow-xs space-y-4">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <h1 className="font-black text-xl text-[#1e192c]">Kit indisponível</h1>
              <p className="text-xs sm:text-sm text-[#5f5670]">
                {errorMsg || 'O kit solicitado não foi encontrado ou não está ativo.'}
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1b1d33] text-white font-black text-xs"
              >
                Ver catálogo da loja
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Hero card of the Kit */}
              <div className="bg-white rounded-3xl border border-[#cebfa8] p-5 sm:p-8 shadow-soft grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                <div className="lg:col-span-6">
                  <div className="relative rounded-2xl overflow-hidden border border-[#ede5f8] bg-[#f5effa]">
                    <StoreKitCover
                      kitName={kit.name}
                      products={products}
                      aspectRatio="aspect-[4/3]"
                    />
                    <div className="absolute top-3 left-3 bg-[#1b1d33] text-white rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 z-10">
                      <Layers className="w-3.5 h-3.5 text-[#fbc737]" />
                      <span>Kit Completo · {products.length} materiais</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#8C6D46] bg-[#FAF8F5] px-3 py-1 rounded-full border border-[#E8DFD3]">
                      <Sparkles className="w-3.5 h-3.5 text-[#e29e24]" />
                      <span>Pacote de Produtos Digitais</span>
                    </div>

                    <h1 className="font-black text-2xl sm:text-3xl text-[#1e192c] tracking-tight mt-3 break-words">
                      {kit.name}
                    </h1>

                    {kit.description && (
                      <p className="text-xs sm:text-sm text-[#5d546f] leading-relaxed mt-3 whitespace-pre-line">
                        {kit.description}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#FAF8F5] border border-[#E8DFD3] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#6f6481]">
                      <span>Soma dos produtos individuais:</span>
                      <span className={kit.individual_total_price > kit.price ? 'line-through' : ''}>
                        {formatCurrency(kit.individual_total_price)}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-black uppercase text-[#1e192c]">
                        Preço do Kit:
                      </span>
                      <strong className="font-black text-3xl text-[#1e182b]">
                        {formatCurrency(kit.price)}
                      </strong>
                    </div>

                    {savings > 0 && (
                      <div className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Você economiza {formatCurrency(savings)} comprando o kit completo!</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 text-xs font-semibold text-[#4d4033] bg-[#f5effa] border border-[#decfe8] rounded-2xl p-3.5">
                    <Mail className="w-4 h-4 text-[#7859a8] shrink-0 mt-0.5" />
                    <span>
                      Todos os arquivos PDF incluídos neste kit são enviados diretamente como anexos no seu e-mail após a confirmação do pagamento.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="rounded-2xl border-2 border-[#1b1d33] bg-white hover:bg-[#FAF8F5] text-[#1b1d33] font-black text-sm py-3.5 px-5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Adicionar ao Carrinho</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="rounded-2xl bg-[#fbc737] hover:bg-[#f2be2c] text-[#29200f] font-black text-sm py-3.5 px-5 shadow-[0_4px_0_#caa125] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Comprar Kit Agora</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Included Products List */}
              <section className="bg-white rounded-3xl border border-[#cebfa8] p-5 sm:p-8 shadow-soft space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#8C6D46] block">
                      COMPOSIÇÃO DO KIT
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-[#1e192c] tracking-tight">
                      Produtos incluídos ({products.length})
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-[#6f6481]">
                    Valor individual somado: {formatCurrency(kit.individual_total_price)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-2xl border border-[#E8DFD3] bg-[#FAF8F5] p-4 flex gap-3.5 items-start"
                    >
                      <div className="w-20 h-24 rounded-xl overflow-hidden bg-white border border-[#ede5f8] shrink-0">
                        <StoreProductImage
                          src={product.thumbnail_url}
                          alt={product.name}
                          aspectRatio="aspect-[3/4]"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#7859a8] block">
                          {product.category_name || product.product_type.toUpperCase()}
                        </span>
                        <h3 className="font-black text-sm sm:text-base text-[#1e192c] mt-0.5 break-words">
                          {product.name}
                        </h3>
                        {product.description && (
                          <p className="text-xs text-[#5d546f] mt-1 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        )}
                        <div className="mt-2 text-xs font-black text-[#4d4033]">
                          Valor avulso: {formatCurrency(product.price)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      <StoreFooter />
    </div>
  );
};
