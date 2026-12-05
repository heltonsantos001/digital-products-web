import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Languages, Printer, Search, Sparkles, X } from 'lucide-react';
import { productService } from '../../services/product.service';
import { Product } from '../../types';
import { StoreHeader } from '../../components/storefront/StoreHeader';
import { StoreFooter } from '../../components/storefront/StoreFooter';
import { StoreProductCard } from '../../components/storefront/StoreProductCard';
import { StoreProductModal } from '../../components/storefront/StoreProductModal';
import { useCart } from '../../contexts/CartContext';

export const EnglishPage: React.FC = () => {
  const navigate = useNavigate();
  const { addProduct, openDrawer } = useCart();

  const [englishProducts, setEnglishProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchEnglishProducts = async () => {
      setLoading(true);
      try {
        const { englishProducts: items } = await productService.listPublicSplit();
        if (isMounted) {
          setEnglishProducts(items);
        }
      } catch (err) {
        console.warn('Carregamento de materiais em inglês:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchEnglishProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return englishProducts;
    return englishProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term) ||
        (p.category_name || '').toLowerCase().includes(term)
    );
  }, [englishProducts, searchTerm]);

  const openProductModal = (product: Product) => {
    setSelectedProductModal(product);
    setProductModalOpen(true);
  };

  const handleBuy = (product: Product) => {
    navigate(`/checkout?product_id=${product.id}`);
  };

  const handleAddToCart = (product: Product) => {
    addProduct(product, 1);
    setProductModalOpen(false);
    openDrawer();
  };

  return (
    <div className="min-h-screen bg-[#DECBB0] text-[#241c14] storefront-theme selection:bg-[#CDB79A]">
      <StoreHeader />

      <main className="overflow-x-hidden">
        {/* Cabeçalho exclusivo da rota /ingles */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#f0f7ff] via-[#f8fbff] to-[#EFE5D8] border-b border-[#cebfa8] py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#1e192c] bg-white px-3.5 py-1.5 rounded-full border border-slate-200 shadow-xs mb-3">
                  <Languages className="w-3.5 h-3.5 text-[#5c4f74]" />
                  <span>CATEGORIA EXCLUSIVA · INGLÊS</span>
                </div>

                <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#1e192c] tracking-tight leading-tight break-words">
                  Materiais em <span className="highlight-yellow">Inglês</span>
                </h1>

                <p className="mt-3 text-xs sm:text-sm text-[#352d43] leading-relaxed font-medium max-w-xl">
                  Explore a coleção exclusiva de atividades digitais em inglês para baixar, imprimir em casa e aprender com diversão.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] sm:text-xs text-[#352d43] font-bold">
                  <span className="inline-flex items-center gap-1.5 bg-white/90 px-3 py-1 rounded-full border border-slate-200/80">
                    <Download className="w-3.5 h-3.5 text-[#5c4f74]" /> PDF digital
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-white/90 px-3 py-1 rounded-full border border-slate-200/80">
                    <Printer className="w-3.5 h-3.5 text-[#5c4f74]" /> Pronto para imprimir
                  </span>
                </div>
              </div>

              {/* Busca exclusiva dentro da categoria Inglês */}
              <div className="relative w-full md:max-w-xs shrink-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#756553]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar material em inglês..."
                  className="w-full rounded-2xl border border-[#cebfa8] bg-white py-2.5 sm:py-3 pl-10 pr-9 text-xs sm:text-sm outline-none focus:border-[#8C6D46] focus:ring-1 focus:ring-[#8C6D46] text-[#1e192c] placeholder-[#8c7b69] shadow-xs"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-1"
                    aria-label="Limpar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Catálogo exclusivo da categoria Inglês */}
        <section id="todos-os-produtos" className="py-10 sm:py-16 bg-[#E5D6C4]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#644f38]">
                  <Sparkles className="w-3.5 h-3.5 text-[#644f38]" />
                  <span>CATÁLOGO INGLÊS</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-black text-[#1e192c] tracking-tight mt-1">
                  Todos os materiais de Inglês
                </h2>
              </div>

              {!loading && (
                <span className="text-xs font-bold text-[#4d4033]">
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'material encontrado' : 'materiais encontrados'}
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-16 text-center text-stone-600">
                <p className="text-sm font-bold">Carregando materiais em inglês...</p>
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredProducts.map((prod) => (
                  <StoreProductCard
                    key={prod.id}
                    product={prod}
                    onSelect={openProductModal}
                    onAddToCart={handleAddToCart}
                    fallbackCategoryLabel="Inglês"
                  />
                ))}
              </div>
            ) : (
              <div className="py-12 px-5 rounded-3xl bg-white border border-[#cebfa8] text-center max-w-md mx-auto shadow-xs space-y-3">
                <Languages className="w-9 h-9 text-[#8C6D46] mx-auto" />
                <h3 className="font-black text-base text-[#1e192c]">
                  {searchTerm.trim()
                    ? 'Nenhum material em inglês encontrado'
                    : 'Em breve novos materiais em inglês'}
                </h3>
                <p className="text-xs text-[#6C5B4E] leading-relaxed">
                  {searchTerm.trim()
                    ? `Não encontramos resultados para "${searchTerm}". Tente outro termo ou limpe a busca.`
                    : 'Os produtos cadastrados na categoria Inglês aparecerão aqui exclusivamente.'}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                  {searchTerm.trim() ? (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b1d33] text-white font-bold text-xs cursor-pointer"
                    >
                      Limpar busca
                    </button>
                  ) : (
                    <Link
                      to="/"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b1d33] text-white font-bold text-xs"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Voltar para a Home</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <StoreProductModal
        product={selectedProductModal}
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        onBuy={handleBuy}
        onAddToCart={handleAddToCart}
      />

      <StoreFooter />
    </div>
  );
};
