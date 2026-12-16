import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { OrderBumpCarousel } from '../components/checkout/OrderBumpCarousel';
import { PublicOrderBumpOffer } from '../types';

const makeOffer = (id: number, name: string): PublicOrderBumpOffer => ({
  offer_id: id,
  offer_uuid: `offer-uuid-${id}`,
  campaign_id: 1,
  campaign_uuid: 'camp-1',
  campaign_name: 'Campanha Checkout',
  rotation_interval_seconds: 5,
  display_order: id - 1,
  max_quantity: 1,
  allow_if_in_cart: false,
  product: {
    id: id + 100,
    uuid: `prod-${id}`,
    name,
    slug: `prod-${id}`,
    description: `Descrição especial de ${name}`,
    thumbnail_url: null,
    preview_image_1: null,
    preview_image_2: null,
    product_type: 'pdf',
  },
  original_price: 20,
  original_price_cents: 2000,
  promotional_price: 15,
  promotional_price_cents: 1500,
  discount_type: 'percentage',
  discount_value: 25,
  discount_percentage: 25,
  savings_amount: 5,
  savings_amount_cents: 500,
});

describe('OrderBumpCarousel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('oculta completamente o componente quando não há ofertas e exibe skeleton durante carregamento', () => {
    const { rerender, container } = render(
      <OrderBumpCarousel offers={[]} loading={true} onAcceptOffer={vi.fn()} />
    );

    expect(screen.getByLabelText('Carregando ofertas especiais')).toBeInTheDocument();

    rerender(<OrderBumpCarousel offers={[]} loading={false} onAcceptOffer={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('oculta controles de navegação quando há apenas uma oferta', () => {
    const offer1 = makeOffer(1, 'Recortes Bichinhos');
    render(<OrderBumpCarousel offers={[offer1]} onAcceptOffer={vi.fn()} />);

    expect(screen.getByText('Recortes Bichinhos')).toBeInTheDocument();
    expect(screen.getByText('25% OFF')).toBeInTheDocument();
    expect(screen.getByText(/Você economiza R\$\s*5,00/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Próxima oferta' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Oferta anterior' })).not.toBeInTheDocument();
  });

  it('alterna ofertas automaticamente a cada 5 segundos, permite navegação manual e pausa na interação', () => {
    const offers = [makeOffer(1, 'Oferta Um'), makeOffer(2, 'Oferta Dois')];
    const onAcceptOffer = vi.fn();

    render(
      <OrderBumpCarousel
        offers={offers}
        rotationIntervalSeconds={5}
        onAcceptOffer={onAcceptOffer}
      />
    );

    expect(screen.getByText('Oferta Um')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    // Após 5 segundos, avança automaticamente para Oferta Dois
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Oferta Dois')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    // Pausa durante hover do usuário
    const region = screen.getByRole('region', {
      name: /ofertas especiais exclusivas para o seu pedido/i,
    });
    fireEvent.mouseEnter(region);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText('Oferta Dois')).toBeInTheDocument();

    // Retoma após sair do hover
    fireEvent.mouseLeave(region);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Oferta Um')).toBeInTheDocument();

    // Navegação manual
    fireEvent.click(screen.getByRole('button', { name: 'Próxima oferta' }));
    expect(screen.getByText('Oferta Dois')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar ao Pedido' }));
    expect(onAcceptOffer).toHaveBeenCalledWith(2);
  });
});
