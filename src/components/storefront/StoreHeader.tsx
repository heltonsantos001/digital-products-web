import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Scissors, Home, ShoppingBag } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { CartDrawer } from './CartDrawer';

interface StoreHeaderProps {
  onBuyClick?: () => void;
}

export const StoreHeader: React.FC<StoreHeaderProps> = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isEnglishRoute = location.pathname.startsWith('/ingles');
  const { totalQuantity, openDrawer } = useCart();

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* 1. Barra de anúncio superior - branca / limpa */}
      <div className="w-full bg-white text-[#4A3E33] font-semibold py-1.5 sm:py-2 px-3 text-center border-b border-[#E8DFD3] flex items-center justify-center gap-1.5 overflow-hidden">
        <Scissors className="w-3.5 h-3.5 text-[#8C6D46] shrink-0" />
        <p className="truncate text-[10px] sm:text-xs">
          Recortar, colar e descobrir. Um mundo de possibilidades!
        </p>
        <span className="text-[#8C6D46] shrink-0 text-xs">✦</span>
      </div>

      {/* 2. Header principal fixo - branco limpo */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E8DFD3] shadow-xs">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between">
          {/* Logo e nome da marca */}
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 group shrink-0"
            aria-label="Meu Mundo de Recortes - Início"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-[#E8DFD3] shadow-xs group-hover:scale-105 transition-transform flex items-center justify-center bg-[#5bbfe8] shrink-0">
              <img
                src="/logo.png"
                alt="Meu Mundo de Recortes"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xs sm:text-base leading-none text-[#1e192c] tracking-tight">
                Meu Mundo
              </span>
              <span className="font-black text-xs sm:text-base leading-tight text-[#1e192c] tracking-tight">
                de Recortes.
              </span>
            </div>
          </Link>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7">
            {isEnglishRoute ? (
              <>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-black text-[#1e192c] bg-[#f5effa] hover:bg-[#e9ddf7] border border-[#decfe8] px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap"
                >
                  <Home className="w-3.5 h-3.5 text-[#5c4f74]" />
                  <span>Home</span>
                </Link>
                <button
                  onClick={() => scrollTo('todos-os-produtos')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Materiais em Inglês
                </button>
                <button
                  onClick={() => scrollTo('contato-rodape')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Fale Conosco
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/ingles"
                  className="inline-flex items-center text-xs font-black text-[#1e192c] bg-[#f5effa] hover:bg-[#e9ddf7] border border-[#decfe8] px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap"
                >
                  <span>Categoria Inglês</span>
                </Link>
                <button
                  onClick={() => scrollTo('materiais')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Buscar descoberta
                </button>
                <button
                  onClick={() => scrollTo('todos-os-produtos')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Todos os materiais
                </button>
                <button
                  onClick={() => scrollTo('kits-de-produtos')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Kits
                </button>
                <button
                  onClick={() => scrollTo('por-dentro')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Por dentro do PDF
                </button>
                <button
                  onClick={() => scrollTo('como-funciona')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Como funciona
                </button>
                <button
                  onClick={() => scrollTo('contato-rodape')}
                  className="text-xs font-extrabold text-[#5c526f] hover:text-[#8C6D46] transition-colors cursor-pointer"
                >
                  Fale Conosco
                </button>
              </>
            )}

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-1.5 text-xs font-black text-white bg-[#1b1d33] hover:bg-[#111322] px-3.5 py-2 rounded-full transition-colors cursor-pointer shadow-xs"
              aria-label="Abrir carrinho"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#fbc737]" />
              <span>Carrinho</span>
              {totalQuantity > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#fbc737] text-[#29200f] text-[10px] font-black">
                  {totalQuantity}
                </span>
              )}
            </button>
          </nav>

          {/* Ação rápida + Botão de Menu Mobile */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              className="relative w-10 h-10 rounded-2xl bg-[#1b1d33] text-white flex items-center justify-center cursor-pointer"
              aria-label="Abrir carrinho"
            >
              <ShoppingBag className="w-4 h-4 text-[#fbc737]" />
              {totalQuantity > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#fbc737] text-[#29200f] text-[10px] font-black">
                  {totalQuantity}
                </span>
              )}
            </button>
            {isEnglishRoute ? (
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1 text-[11px] font-black text-[#1e192c] bg-[#f5effa] hover:bg-[#e9ddf7] border border-[#decfe8] px-3 py-2 rounded-2xl transition-colors whitespace-nowrap"
              >
                <Home className="w-3.5 h-3.5 text-[#5c4f74]" />
                <span>Home</span>
              </Link>
            ) : (
              <Link
                to="/ingles"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center text-[11px] font-black text-[#1e192c] bg-[#f5effa] hover:bg-[#e9ddf7] border border-[#decfe8] px-2.5 py-2 rounded-2xl transition-colors whitespace-nowrap"
              >
                <span>Categoria Inglês</span>
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-10 h-10 rounded-2xl bg-[#F6F2EC] text-[#4A3B2C] flex items-center justify-center hover:bg-[#EAE3D9] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu Dropdown Mobile */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#E8DFD3] px-5 py-4 shadow-xl animate-in slide-in-from-top-2 duration-150">
            <div className="flex flex-col space-y-3">
              {isEnglishRoute ? (
                <>
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Home</span>
                    <span className="text-xs text-[#8C6D46]">Página inicial</span>
                  </Link>
                  <button
                    onClick={() => scrollTo('todos-os-produtos')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Materiais em Inglês</span>
                    <span className="text-xs text-[#8C6D46]">Catálogo</span>
                  </button>
                  <button
                    onClick={() => scrollTo('contato-rodape')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Fale Conosco</span>
                    <span className="text-xs text-[#8C6D46]">Contato</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/ingles"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Categoria Inglês</span>
                    <span className="text-xs text-[#8C6D46]">Exclusivo</span>
                  </Link>
                  <button
                    onClick={() => scrollTo('materiais')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Buscar descoberta</span>
                    <span className="text-xs text-[#8C6D46]">Buscar</span>
                  </button>
                  <button
                    onClick={() => scrollTo('todos-os-produtos')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Todos os materiais</span>
                    <span className="text-xs text-[#8C6D46]">Catálogo</span>
                  </button>
                  <button
                    onClick={() => scrollTo('kits-de-produtos')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Kits de Produtos</span>
                    <span className="text-xs text-[#8C6D46]">Pacotes</span>
                  </button>
                  <button
                    onClick={() => scrollTo('por-dentro')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Por dentro do PDF</span>
                    <span className="text-xs text-[#8C6D46]">Espiar</span>
                  </button>
                  <button
                    onClick={() => scrollTo('como-funciona')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Como funciona</span>
                    <span className="text-xs text-[#8C6D46]">Passo a passo</span>
                  </button>
                  <button
                    onClick={() => scrollTo('contato-rodape')}
                    className="text-left font-bold text-sm text-[#382E25] hover:text-[#8C6D46] py-2 transition-colors flex items-center justify-between"
                  >
                    <span>Fale Conosco</span>
                    <span className="text-xs text-[#8C6D46]">Contato</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      <CartDrawer />
    </>
  );
};
