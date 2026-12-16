import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider } from '../contexts/CartContext';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { PaymentPage } from '../pages/payment/PaymentPage';
import { productService } from '../services/product.service';
import { kitService } from '../services/kit.service';
import { orderService } from '../services/order.service';
import { orderBumpService } from '../services/orderBump.service';
import { Product, ProductKit, PublicOrderBumpOffer, ValidatedAcceptedOrderBump } from '../types';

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

const VALID_CPF = '52998224725';

const mainProduct: Product = {
  id: 1,
  uuid: 'prod-1',
  category_id: 1,
  category_name: 'Recortes',
  name: 'Recortes Vol 1',
  slug: 'recortes-vol-1',
  description: 'Material principal',
  price: 20,
  status: 'active',
  thumbnail_url: null,
  product_type: 'pdf',
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
};

const sampleKit: ProductKit = {
  id: 2,
  uuid: 'kit-2',
  name: 'Kit Escola',
  slug: 'kit-escola',
  description: 'Kit completo',
  price: 50,
  individual_total_price: 70,
  status: 'active',
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-01T10:00:00.000Z',
  products: [mainProduct],
};

const bumpOffer10: PublicOrderBumpOffer = {
  offer_id: 10,
  offer_uuid: 'ob-10',
  campaign_id: 1,
  campaign_uuid: 'camp-1',
  campaign_name: 'Campanha Checkout',
  rotation_interval_seconds: 5,
  display_order: 0,
  max_quantity: 1,
  allow_if_in_cart: false,
  product: {
    id: 20,
    uuid: 'prod-20',
    name: 'Recortes Vol 2 (Oferta)',
    slug: 'recortes-vol-2',
    description: 'Oferta complementar imperdível',
    thumbnail_url: null,
    preview_image_1: null,
    preview_image_2: null,
    product_type: 'pdf',
  },
  original_price: 30,
  original_price_cents: 3000,
  promotional_price: 15,
  promotional_price_cents: 1500,
  discount_type: 'percentage',
  discount_value: 50,
  discount_percentage: 50,
  savings_amount: 15,
  savings_amount_cents: 1500,
};

const bumpOffer11: PublicOrderBumpOffer = {
  ...bumpOffer10,
  offer_id: 11,
  offer_uuid: 'ob-11',
  display_order: 1,
  product: {
    ...bumpOffer10.product,
    id: 21,
    uuid: 'prod-21',
    name: 'Atividades Extras',
    slug: 'atividades-extras',
  },
  original_price: 20,
  original_price_cents: 2000,
  promotional_price: 10,
  promotional_price_cents: 1000,
  savings_amount: 10,
  savings_amount_cents: 1000,
};

const accepted10: ValidatedAcceptedOrderBump = {
  offer_id: 10,
  offer_uuid: 'ob-10',
  campaign_id: 1,
  campaign_uuid: 'camp-1',
  campaign_name: 'Campanha Checkout',
  product_id: 20,
  product_name: 'Recortes Vol 2 (Oferta)',
  product_type: 'pdf',
  thumbnail_url: null,
  original_price: 30,
  original_price_cents: 3000,
  promotional_price: 15,
  promotional_price_cents: 1500,
  discount_type: 'percentage',
  discount_value: 50,
  discount_percentage: 50,
  discount_amount: 15,
  discount_amount_cents: 1500,
  savings_amount: 15,
  savings_amount_cents: 1500,
  quantity: 1,
  subtotal: 15,
  subtotal_cents: 1500,
};

describe('Integração Order Bump no Checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(productService.getById).mockResolvedValue(mainProduct);
    vi.mocked(kitService.getPublicById).mockResolvedValue(sampleKit);
  });

  it('carrega ofertas elegíveis, aceita oferta via backend, remove oferta e finaliza checkout com order_bumps e chave de idempotência', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'dpa_cart_items',
      JSON.stringify([
        { item_type: 'product', id: 1, quantity: 1 },
        { item_type: 'kit', id: 2, quantity: 1 },
      ])
    );

    vi.mocked(orderBumpService.getCheckoutOffers).mockResolvedValue({
      rotation_interval_seconds: 5,
      offers: [bumpOffer10, bumpOffer11],
      cart_summary: {
        items_subtotal: 70,
        items_subtotal_cents: 7000,
        currency: 'BRL',
      },
    });

    vi.mocked(orderBumpService.validateCheckoutOffers)
      // 1a chamada: aceita oferta 10
      .mockResolvedValueOnce({
        valid: true,
        rotation_interval_seconds: 5,
        accepted_offers: [accepted10],
        eligible_offers: [bumpOffer11],
        pricing: {
          items_subtotal: 70,
          items_subtotal_cents: 7000,
          order_bumps_original_subtotal: 30,
          order_bumps_original_subtotal_cents: 3000,
          order_bumps_subtotal: 15,
          order_bumps_subtotal_cents: 1500,
          order_bumps_savings: 15,
          order_bumps_savings_cents: 1500,
          total_amount: 85,
          total_amount_cents: 8500,
          currency: 'BRL',
        },
      })
      // 2a chamada: remove oferta 10
      .mockResolvedValueOnce({
        valid: true,
        rotation_interval_seconds: 5,
        accepted_offers: [],
        eligible_offers: [bumpOffer10, bumpOffer11],
        pricing: {
          items_subtotal: 70,
          items_subtotal_cents: 7000,
          order_bumps_original_subtotal: 0,
          order_bumps_original_subtotal_cents: 0,
          order_bumps_subtotal: 0,
          order_bumps_subtotal_cents: 0,
          order_bumps_savings: 0,
          order_bumps_savings_cents: 0,
          total_amount: 70,
          total_amount_cents: 7000,
          currency: 'BRL',
        },
      })
      // 3a chamada: aceita novamente oferta 10 antes de finalizar
      .mockResolvedValueOnce({
        valid: true,
        rotation_interval_seconds: 5,
        accepted_offers: [accepted10],
        eligible_offers: [bumpOffer11],
        pricing: {
          items_subtotal: 70,
          items_subtotal_cents: 7000,
          order_bumps_original_subtotal: 30,
          order_bumps_original_subtotal_cents: 3000,
          order_bumps_subtotal: 15,
          order_bumps_subtotal_cents: 1500,
          order_bumps_savings: 15,
          order_bumps_savings_cents: 1500,
          total_amount: 85,
          total_amount_cents: 8500,
          currency: 'BRL',
        },
      });

    vi.mocked(orderService.checkout).mockResolvedValue({
      order: {
        id: 777,
        uuid: 'order-777',
        customer_id: 1,
        total_amount: 85,
        currency: 'BRL',
        status: 'pending',
        payment_status: 'pending',
        gateway_used: 'asaas',
        external_transaction_id: 'tx-777',
        paid_at: null,
        created_at: '2026-12-16T02:00:00.000Z',
        updated_at: '2026-12-16T02:00:00.000Z',
      },
      payment: {
        gatewayName: 'asaas',
        transactionId: 'tx-777',
        paymentUrl: null,
        qrCodePix: '000201PIX777',
        status: 'pending',
      },
    });

    vi.mocked(orderService.getPublicOrder).mockResolvedValue({
      uuid: 'order-777',
      status: 'pending',
      payment_status: 'pending',
      total_amount: 85,
      currency: 'BRL',
      paid_at: null,
      created_at: '2026-12-16T02:00:00.000Z',
      customer: { name: 'Maria Teste', email: 'maria@teste.com' },
      items: [],
    });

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

    // Carrossel exibe a primeira oferta elegível
    expect(await screen.findByText('Recortes Vol 2 (Oferta)')).toBeInTheDocument();
    expect(screen.getAllByText(/70,00/).length).toBeGreaterThanOrEqual(1);

    // Aceita oferta 10
    await user.click(screen.getByRole('button', { name: 'Adicionar ao Pedido' }));

    await waitFor(() => {
      expect(orderBumpService.validateCheckoutOffers).toHaveBeenCalledWith({
        items: [
          { item_type: 'product', product_id: 1, quantity: 1 },
          { item_type: 'kit', kit_id: 2, quantity: 1 },
        ],
        accepted_offers: [{ offer_id: 10, quantity: 1 }],
      });
    });

    // Total atualizado pelos valores retornados pelo backend (R$ 85,00) e carrossel mostra próxima oferta
    expect(await screen.findByText(/Oferta especial adicionada ao seu pedido!/i)).toBeInTheDocument();
    expect(screen.getAllByText(/85,00/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Atividades Extras')).toBeInTheDocument();

    // Remove oferta 10 aceita
    await user.click(screen.getByRole('button', { name: 'Remover oferta Recortes Vol 2 (Oferta)' }));
    expect(await screen.findByText(/Oferta removida do seu pedido\./i)).toBeInTheDocument();
    expect(screen.getAllByText(/70,00/).length).toBeGreaterThanOrEqual(1);

    // Aceita novamente oferta 10 e finaliza a compra
    await user.click(screen.getByRole('button', { name: 'Adicionar ao Pedido' }));
    await screen.findByText(/Oferta especial adicionada ao seu pedido!/i);

    await user.type(screen.getByPlaceholderText('Ex: Maria Clara Souza'), 'Maria Teste');
    await user.type(screen.getByPlaceholderText('Digite seu CPF ou CNPJ'), VALID_CPF);
    await user.type(screen.getByPlaceholderText('seuemail@exemplo.com'), 'maria@teste.com');

    await user.click(screen.getByRole('button', { name: /CONFIRMAR E GERAR PAGAMENTO/i }));

    await waitFor(() => {
      expect(orderService.checkout).toHaveBeenCalledWith(
        {
          customer: {
            name: 'Maria Teste',
            email: 'maria@teste.com',
            cpfCnpj: VALID_CPF,
          },
          items: [
            { item_type: 'product', product_id: 1, quantity: 1 },
            { item_type: 'kit', kit_id: 2, quantity: 1 },
          ],
          order_bumps: [{ offer_id: 10, quantity: 1 }],
          payment_method: 'pix',
        },
        { idempotencyKey: expect.any(String) }
      );
    });

    expect(await screen.findByText(/Pague para Liberar o Material/i)).toBeInTheDocument();
  });

  it('revalida ofertas ao alterar itens do carrinho e informa cliente quando uma oferta aceita perde elegibilidade', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'dpa_cart_items',
      JSON.stringify([
        { item_type: 'product', id: 1, quantity: 1 },
        { item_type: 'kit', id: 2, quantity: 1 },
      ])
    );

    vi.mocked(orderBumpService.getCheckoutOffers)
      .mockResolvedValueOnce({
        rotation_interval_seconds: 5,
        offers: [bumpOffer10],
        cart_summary: {
          items_subtotal: 70,
          items_subtotal_cents: 7000,
          currency: 'BRL',
        },
      })
      .mockResolvedValueOnce({
        rotation_interval_seconds: 5,
        offers: [],
        cart_summary: {
          items_subtotal: 50,
          items_subtotal_cents: 5000,
          currency: 'BRL',
        },
      });

    vi.mocked(orderBumpService.validateCheckoutOffers)
      .mockResolvedValueOnce({
        valid: true,
        rotation_interval_seconds: 5,
        accepted_offers: [accepted10],
        eligible_offers: [],
        pricing: {
          items_subtotal: 70,
          items_subtotal_cents: 7000,
          order_bumps_original_subtotal: 30,
          order_bumps_original_subtotal_cents: 3000,
          order_bumps_subtotal: 15,
          order_bumps_subtotal_cents: 1500,
          order_bumps_savings: 15,
          order_bumps_savings_cents: 1500,
          total_amount: 85,
          total_amount_cents: 8500,
          currency: 'BRL',
        },
      })
      .mockRejectedValueOnce(new Error('O item gatilho não está mais presente no carrinho'));

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Recortes Vol 2 (Oferta)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Adicionar ao Pedido' }));
    await screen.findByText(/Oferta especial adicionada ao seu pedido!/i);

    // Remove produto principal gatilho do carrinho
    await user.click(screen.getByRole('button', { name: 'Remover Recortes Vol 1' }));

    expect(
      await screen.findByText(/Alteramos suas ofertas adicionais após atualização no carrinho/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/50,00/).length).toBeGreaterThanOrEqual(1);
  });

  it('exibe erro claro e atualiza ofertas quando o backend rejeita a oferta no checkout', async () => {
    const user = userEvent.setup();

    vi.mocked(orderBumpService.getCheckoutOffers).mockResolvedValue({
      rotation_interval_seconds: 5,
      offers: [bumpOffer10],
      cart_summary: {
        items_subtotal: 20,
        items_subtotal_cents: 2000,
        currency: 'BRL',
      },
    });

    vi.mocked(orderBumpService.validateCheckoutOffers)
      .mockResolvedValueOnce({
        valid: true,
        rotation_interval_seconds: 5,
        accepted_offers: [accepted10],
        eligible_offers: [],
        pricing: {
          items_subtotal: 20,
          items_subtotal_cents: 2000,
          order_bumps_original_subtotal: 30,
          order_bumps_original_subtotal_cents: 3000,
          order_bumps_subtotal: 15,
          order_bumps_subtotal_cents: 1500,
          order_bumps_savings: 15,
          order_bumps_savings_cents: 1500,
          total_amount: 35,
          total_amount_cents: 3500,
          currency: 'BRL',
        },
      })
      .mockRejectedValueOnce(new Error('Oferta expirada ou alterada'));

    vi.mocked(orderService.checkout).mockRejectedValueOnce(
      new Error('O preço da oferta foi atualizado no servidor.')
    );

    render(
      <MemoryRouter initialEntries={['/checkout?product_id=1']}>
        <CartProvider>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Recortes Vol 2 (Oferta)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Adicionar ao Pedido' }));
    await screen.findByText(/Oferta especial adicionada ao seu pedido!/i);

    await user.type(screen.getByPlaceholderText('Ex: Maria Clara Souza'), 'Maria Teste');
    await user.type(screen.getByPlaceholderText('Digite seu CPF ou CNPJ'), VALID_CPF);
    await user.type(screen.getByPlaceholderText('seuemail@exemplo.com'), 'maria@teste.com');

    await user.click(screen.getByRole('button', { name: /CONFIRMAR E GERAR PAGAMENTO/i }));

    expect(
      await screen.findByText(/O preço da oferta foi atualizado no servidor\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Revise os itens e ofertas do pedido/i)).toBeInTheDocument();
  });
});
