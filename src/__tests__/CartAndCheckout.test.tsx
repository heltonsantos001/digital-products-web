import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider, useCart } from '../contexts/CartContext';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { PaymentPage } from '../pages/payment/PaymentPage';
import { productService } from '../services/product.service';
import { kitService } from '../services/kit.service';
import { orderService } from '../services/order.service';
import { orderBumpService } from '../services/orderBump.service';
import { Product, ProductKit } from '../types';

vi.mock('../services/product.service', () => ({
  productService: {
    getById: vi.fn(),
    list: vi.fn(),
  },
}));

vi.mock('../services/kit.service', () => ({
  kitService: {
    getPublicById: vi.fn(),
    listPublic: vi.fn(),
  },
}));

vi.mock('../services/order.service', () => ({
  orderService: {
    checkout: vi.fn(),
    getPublicOrder: vi.fn(),
  },
}));

vi.mock('../services/orderBump.service', () => ({
  orderBumpService: {
    getCheckoutOffers: vi.fn(),
    validateCheckoutOffers: vi.fn(),
  },
}));

const prod10: Product = {
  id: 10,
  uuid: 'prod-10',
  category_id: 1,
  category_name: 'E-books',
  name: 'PDF Individual',
  slug: 'pdf-individual',
  description: 'Material individual',
  price: 29.9,
  status: 'active',
  thumbnail_url: null,
  product_type: 'pdf',
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
};

const kit1: ProductKit = {
  id: 1,
  uuid: 'kit-1',
  name: 'Kit Estudos Completo',
  slug: 'kit-estudos-completo',
  description: 'Pacote completo',
  price: 49.9,
  individual_total_price: 79.8,
  status: 'active',
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
  products: [
    prod10,
    {
      ...prod10,
      id: 11,
      uuid: 'prod-11',
      name: 'PDF Bônus do Kit',
      slug: 'pdf-bonus',
    },
  ],
};

const CartHarness: React.FC = () => {
  const { addProduct, addKit, openDrawer } = useCart();
  return (
    <div>
      <button type="button" onClick={() => addProduct(prod10, 1)}>
        Add Produto
      </button>
      <button type="button" onClick={() => addKit(kit1, 1)}>
        Add Kit
      </button>
      <button type="button" onClick={openDrawer}>
        Abrir Carrinho
      </button>
      <CartDrawer />
    </div>
  );
};

// Valid test CPF generator/constant
const VALID_CPF = '52998224725';

describe('Carrinho Misto e Checkout (Produtos Individuais + Kits)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(productService.getById).mockResolvedValue(prod10);
    vi.mocked(kitService.getPublicById).mockResolvedValue(kit1);
    vi.mocked(orderBumpService.getCheckoutOffers).mockResolvedValue({
      rotation_interval_seconds: 5,
      offers: [],
      cart_summary: {
        items_subtotal: 0,
        items_subtotal_cents: 0,
        currency: 'BRL',
      },
    });
    vi.mocked(orderService.checkout).mockResolvedValue({
      order: {
        id: 500,
        uuid: 'order-uuid-500',
        customer_id: 1,
        total_amount: 109.7,
        currency: 'BRL',
        status: 'pending',
        payment_status: 'pending',
        gateway_used: 'asaas',
        external_transaction_id: 'tx-1',
        paid_at: null,
        created_at: '2026-12-05T02:00:00.000Z',
        updated_at: '2026-12-05T02:00:00.000Z',
      },
      payment: {
        gatewayName: 'asaas',
        transactionId: 'tx-1',
        paymentUrl: null,
        qrCodePix: '000201PIXTESTE',
        status: 'pending',
      },
    });
    vi.mocked(orderService.getPublicOrder).mockResolvedValue({
      uuid: 'order-uuid-500',
      status: 'paid',
      payment_status: 'confirmed',
      total_amount: 109.7,
      currency: 'BRL',
      paid_at: '2026-12-05T02:05:00.000Z',
      created_at: '2026-12-05T02:00:00.000Z',
      customer: { name: 'Maria Silva', email: 'maria@teste.com' },
      items: [
        {
          item_type: 'kit',
          product_name: 'Kit Estudos Completo',
          quantity: 1,
          subtotal: 49.9,
          kit_products: [
            { product_name: 'PDF Individual', product_type: 'pdf' },
            { product_name: 'PDF Bônus do Kit', product_type: 'pdf' },
          ],
        },
      ],
    });
  });

  it('suporta produto individual, kit e carrinho misto, persistindo apenas ids/tipos/quantidades sem preços', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CartProvider>
          <CartHarness />
        </CartProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Add Produto' }));
    await user.click(screen.getByRole('button', { name: 'Abrir Carrinho' }));

    expect(await screen.findByText('PDF Individual')).toBeInTheDocument();
    expect(screen.getAllByText(/29,90/).length).toBeGreaterThanOrEqual(1);

    // Adiciona um kit no mesmo carrinho (carrinho misto)
    await user.click(screen.getByRole('button', { name: 'Add Kit' }));

    expect(await screen.findByText('Kit Estudos Completo')).toBeInTheDocument();
    // 29,90 + 49,90 = 79,80
    expect(screen.getAllByText(/79,80/).length).toBeGreaterThanOrEqual(1);

    // Aumenta quantidade do produto individual (2 * 29,90 + 49,90 = 109,70)
    await user.click(screen.getByRole('button', { name: 'Aumentar quantidade de PDF Individual' }));
    await waitFor(() => {
      expect(screen.getAllByText(/109,70/).length).toBeGreaterThanOrEqual(1);
    });

    // Verifica que localStorage não armazena preços como fonte de verdade
    const persistedRaw = localStorage.getItem('dpa_cart_items');
    expect(persistedRaw).toBeTruthy();
    const persisted = JSON.parse(persistedRaw!);
    expect(persisted).toEqual([
      { item_type: 'product', id: 10, quantity: 2 },
      { item_type: 'kit', id: 1, quantity: 1 },
    ]);

    // Remove o produto e verifica que fica apenas o kit
    await user.click(screen.getByRole('button', { name: 'Remover PDF Individual' }));
    expect(screen.queryByText('PDF Individual')).not.toBeInTheDocument();
    expect(screen.getAllByText(/49,90/).length).toBeGreaterThanOrEqual(1);
  });

  it('atualiza preços pela API e envia carrinho misto no contrato exato de POST /checkout', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'dpa_cart_items',
      JSON.stringify([
        { item_type: 'product', id: 10, quantity: 1 },
        { item_type: 'kit', id: 1, quantity: 2 },
      ])
    );

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pagamento/:uuid" element={<PaymentPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('PDF Individual')).toBeInTheDocument();
    expect(screen.getByText('Kit Estudos Completo')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Ex: Maria Clara Souza'), 'Maria Silva');
    await user.type(screen.getByPlaceholderText('Digite seu CPF ou CNPJ'), VALID_CPF);
    await user.type(screen.getByPlaceholderText('seuemail@exemplo.com'), 'maria@teste.com');

    await user.click(screen.getByRole('button', { name: /CONFIRMAR E GERAR PAGAMENTO/i }));

    await waitFor(() => {
      expect(orderService.checkout).toHaveBeenCalledWith(
        {
          customer: {
            name: 'Maria Silva',
            email: 'maria@teste.com',
            cpfCnpj: VALID_CPF,
          },
          items: [
            { item_type: 'product', product_id: 10, quantity: 1 },
            { item_type: 'kit', kit_id: 1, quantity: 2 },
          ],
          payment_method: 'pix',
        },
        { idempotencyKey: expect.any(String) }
      );
    });

    // Após navegação para /pagamento/:uuid com status pago, exibe entrega por anexo de e-mail sem links
    expect(await screen.findByText(/Obrigado pela sua compra!/i)).toBeInTheDocument();
    expect(screen.getByText(/anexos por e-mail/i)).toBeInTheDocument();
    expect(screen.getByText(/PDF Bônus do Kit/)).toBeInTheDocument();
  });

  it('preserva o checkout direto legado de produto individual (?product_id=10)', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/checkout?product_id=10']}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pagamento/:uuid" element={<PaymentPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('PDF Individual')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Ex: Maria Clara Souza'), 'João Silva');
    await user.type(screen.getByPlaceholderText('Digite seu CPF ou CNPJ'), VALID_CPF);
    await user.type(screen.getByPlaceholderText('seuemail@exemplo.com'), 'joao@teste.com');

    await user.click(screen.getByRole('button', { name: /CONFIRMAR E GERAR PAGAMENTO/i }));

    await waitFor(() => {
      expect(orderService.checkout).toHaveBeenCalledWith(
        {
          customer: {
            name: 'João Silva',
            email: 'joao@teste.com',
            cpfCnpj: VALID_CPF,
          },
          items: [{ item_type: 'product', product_id: 10, quantity: 1 }],
          payment_method: 'pix',
        },
        { idempotencyKey: expect.any(String) }
      );
    });
  });

  it('suporta checkout direto de kit (?kit_id=1)', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/checkout?kit_id=1']}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/pagamento/:uuid" element={<PaymentPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Kit Estudos Completo')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Ex: Maria Clara Souza'), 'Ana Souza');
    await user.type(screen.getByPlaceholderText('Digite seu CPF ou CNPJ'), VALID_CPF);
    await user.type(screen.getByPlaceholderText('seuemail@exemplo.com'), 'ana@teste.com');

    await user.click(screen.getByRole('button', { name: /CONFIRMAR E GERAR PAGAMENTO/i }));

    await waitFor(() => {
      expect(orderService.checkout).toHaveBeenCalledWith(
        {
          customer: {
            name: 'Ana Souza',
            email: 'ana@teste.com',
            cpfCnpj: VALID_CPF,
          },
          items: [{ item_type: 'kit', kit_id: 1, quantity: 1 }],
          payment_method: 'pix',
        },
        { idempotencyKey: expect.any(String) }
      );
    });
  });
});
