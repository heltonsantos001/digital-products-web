import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { StorePage } from '../pages/storefront/StorePage';
import { KitDetailsPage } from '../pages/storefront/KitDetailsPage';
import { CartProvider } from '../contexts/CartContext';
import { productService } from '../services/product.service';
import { kitService } from '../services/kit.service';
import { Product, ProductKit } from '../types';

vi.mock('../services/product.service', () => ({
  productService: {
    listPublicSplit: vi.fn(),
    getBySlug: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../services/kit.service', () => ({
  kitService: {
    listPublic: vi.fn(),
    getPublicById: vi.fn(),
  },
}));

const regularProducts: Product[] = [
  {
    id: 1,
    uuid: 'p-1',
    category_id: 1,
    category_name: 'Recortar e colar',
    name: 'Meus Recortes Volume 1',
    slug: 'meus-recortes-1',
    description: 'Material individual em PDF',
    price: 19.9,
    status: 'active',
    thumbnail_url: '/uploads/product-images/v1.jpg',
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 2,
    uuid: 'p-2',
    category_id: 1,
    category_name: 'Recortar e colar',
    name: 'Meus Recortes Volume 2',
    slug: 'meus-recortes-2',
    description: 'Segundo volume em PDF',
    price: 24.9,
    status: 'active',
    thumbnail_url: '/uploads/product-images/v2.jpg',
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
  },
];

const activeKit: ProductKit = {
  id: 5,
  uuid: 'kit-5',
  name: 'Super Kit Recortes 1 + 2',
  slug: 'super-kit-recortes',
  description: 'Leve os dois volumes com desconto especial.',
  price: 34.9,
  individual_total_price: 44.8,
  status: 'active',
  created_at: '2026-12-02T10:00:00.000Z',
  updated_at: '2026-12-02T10:00:00.000Z',
  products: regularProducts,
};

describe('Vitrine Pública e Detalhes do Kit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(productService.listPublicSplit).mockResolvedValue({
      regularProducts,
      englishProducts: [],
    });
    vi.mocked(kitService.listPublic).mockResolvedValue({
      kits: [activeKit],
      meta: null,
    });
    vi.mocked(kitService.getPublicById).mockResolvedValue(activeKit);
  });

  it('exibe produtos individuais e kits diferenciados visualmente na loja pública', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <CartProvider>
          <StorePage />
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Super Kit Recortes 1 + 2')).toBeInTheDocument();
    expect(screen.getByText(/KIT COMPLETO · 2 ITENS/i)).toBeInTheDocument();
    expect(screen.getByText(/34,90/)).toBeInTheDocument();
    expect(screen.getAllByText('Meus Recortes Volume 1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Meus Recortes Volume 2').length).toBeGreaterThanOrEqual(1);
  });

  it('exibe todos os produtos incluídos e valores vindos da API na página de detalhes do kit', async () => {
    render(
      <MemoryRouter initialEntries={['/kit/5']}>
        <CartProvider>
          <Routes>
            <Route path="/kit/:id" element={<KitDetailsPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Super Kit Recortes 1 + 2' })).toBeInTheDocument();
    expect(screen.getByText(/Produtos incluídos \(2\)/i)).toBeInTheDocument();
    expect(screen.getByText('Meus Recortes Volume 1')).toBeInTheDocument();
    expect(screen.getByText('Meus Recortes Volume 2')).toBeInTheDocument();
    expect(screen.getAllByText(/34,90/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/44,80/).length).toBeGreaterThanOrEqual(1);
  });
});
