import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminOrderBumpsPage } from '../pages/admin/AdminOrderBumpsPage';
import { orderBumpService } from '../services/orderBump.service';
import { productService } from '../services/product.service';
import { kitService } from '../services/kit.service';
import { AdminOrderBumpCampaign, AdminProductKit, Product } from '../types';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      uuid: 'admin-1',
      name: 'Admin Teste',
      email: 'admin@teste.com',
      is_super_admin: true,
      roles: ['super_admin'],
      permissions: ['products.view', 'products.create', 'products.update', 'products.delete'],
    },
    hasPermission: () => true,
  }),
}));

vi.mock('../services/orderBump.service', () => ({
  orderBumpService: {
    listAdmin: vi.fn(),
    getAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../services/product.service', () => ({
  productService: {
    list: vi.fn(),
  },
}));

vi.mock('../services/kit.service', () => ({
  kitService: {
    listAdmin: vi.fn(),
  },
}));

const sampleProducts: Product[] = [
  {
    id: 1,
    uuid: 'p-1',
    category_id: 1,
    category_name: 'Recortes',
    name: 'Meus Recortes Vol 1',
    slug: 'meus-recortes-vol-1',
    description: 'Volume 1 completo',
    price: 20,
    status: 'active',
    thumbnail_url: null,
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 2,
    uuid: 'p-2',
    category_id: 1,
    category_name: 'Recortes',
    name: 'Meus Recortes Vol 2',
    slug: 'meus-recortes-vol-2',
    description: 'Volume 2 completo',
    price: 30,
    status: 'active',
    thumbnail_url: null,
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
  },
];

const sampleKits: AdminProductKit[] = [
  {
    id: 5,
    uuid: 'kit-5',
    name: 'Kit Inicial',
    slug: 'kit-inicial',
    description: 'Kit com recortes',
    price: 49.9,
    individual_total_price: 60,
    status: 'active',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    products: [],
  },
];

const sampleCampaign: AdminOrderBumpCampaign = {
  id: 10,
  uuid: 'ob-10',
  name: 'Campanha Volta às Aulas',
  internal_description: 'Oferta complementar para compradores do Volume 1',
  status: 'active',
  trigger_mode: 'any',
  starts_at: null,
  ends_at: null,
  rotation_interval_seconds: 5,
  max_offers_per_order: 2,
  created_by_admin_id: 1,
  created_at: '2026-12-10T10:00:00.000Z',
  updated_at: '2026-12-10T10:00:00.000Z',
  triggers: [
    {
      id: 1,
      trigger_type: 'product',
      product_id: 1,
      kit_id: null,
      product_name: 'Meus Recortes Vol 1',
      product_price: 20,
      product_status: 'active',
    },
  ],
  offers: [
    {
      id: 100,
      uuid: 'offer-100',
      campaign_id: 10,
      offered_product_id: 2,
      product_name: 'Meus Recortes Vol 2',
      product_slug: 'meus-recortes-vol-2',
      product_description: 'Volume 2 completo',
      product_thumbnail_url: null,
      product_preview_image_1: null,
      product_preview_image_2: null,
      product_type: 'pdf',
      product_status: 'active',
      has_digital_file: true,
      original_price: 30,
      original_price_cents: 3000,
      discount_type: 'percentage',
      discount_value: 20,
      discount_value_cents: null,
      discount_percentage: 20,
      promotional_price: 24,
      promotional_price_cents: 2400,
      savings_amount: 6,
      savings_amount_cents: 600,
      display_order: 0,
      status: 'active',
      max_quantity: 1,
      allow_if_in_cart: false,
      min_cart_total: null,
      min_cart_total_cents: null,
      eligibility_rules: {},
      created_at: '2026-12-10T10:00:00.000Z',
      updated_at: '2026-12-10T10:00:00.000Z',
    },
  ],
};

describe('AdminOrderBumpsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(orderBumpService.listAdmin).mockResolvedValue({
      campaigns: [sampleCampaign],
      meta: null,
    });
    vi.mocked(orderBumpService.getAdminById).mockResolvedValue(sampleCampaign);
    vi.mocked(productService.list).mockResolvedValue({
      products: sampleProducts,
      meta: null,
    });
    vi.mocked(kitService.listAdmin).mockResolvedValue({
      kits: sampleKits,
      meta: null,
    });
  });

  it('lista campanhas com status, gatilhos, quantidade de ofertas e permite filtrar por status e nome', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AdminOrderBumpsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Campanha Volta às Aulas')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByText('1 oferta')).toBeInTheDocument();
    expect(screen.getByText('Meus Recortes Vol 1')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filtrar por status'), 'inactive');
    await waitFor(() => {
      expect(orderBumpService.listAdmin).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'inactive' })
      );
    });

    await user.type(screen.getByPlaceholderText('Buscar campanha por nome...'), 'Volta');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() => {
      expect(orderBumpService.listAdmin).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Volta' })
      );
    });
  });

  it('permite cadastrar nova campanha selecionando produto e kit gatilho e configurando oferta', async () => {
    const user = userEvent.setup();
    vi.mocked(orderBumpService.create).mockResolvedValue(sampleCampaign);

    render(
      <MemoryRouter>
        <AdminOrderBumpsPage />
      </MemoryRouter>
    );

    await screen.findByText('Campanha Volta às Aulas');
    await user.click(screen.getByRole('button', { name: /nova campanha/i }));

    const dialog = await screen.findByRole('dialog', { name: /criar campanha de order bump/i });
    const modal = within(dialog);

    // Etapa 1
    await user.type(modal.getByLabelText(/nome da campanha/i), 'Campanha Combo Criativo');
    await user.type(modal.getByLabelText(/descrição interna/i), 'Campanha de teste');
    await user.click(modal.getByRole('button', { name: /próxima etapa/i }));

    // Etapa 2: selecionar produto e kit gatilho + modo ALL
    await user.click(modal.getByText(/todos os selecionados \(all\)/i));
    await user.click(
      await modal.findByRole('button', { name: 'Selecionar gatilho produto Meus Recortes Vol 1' })
    );
    await user.click(
      await modal.findByRole('button', { name: 'Selecionar gatilho kit Kit Inicial' })
    );
    await user.click(modal.getByRole('button', { name: /próxima etapa/i }));

    // Etapa 3: adicionar produto como oferta
    await user.click(
      await modal.findByRole('button', { name: 'Adicionar oferta Meus Recortes Vol 2' })
    );

    expect(modal.getByText(/prévia promocional \(informativo\)/i)).toBeInTheDocument();

    await user.click(modal.getByRole('button', { name: /salvar campanha/i }));

    await waitFor(() => {
      expect(orderBumpService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Campanha Combo Criativo',
          internal_description: 'Campanha de teste',
          status: 'active',
          trigger_mode: 'all',
          rotation_interval_seconds: 5,
          triggers: [
            { trigger_type: 'product', product_id: 1 },
            { trigger_type: 'kit', kit_id: 5 },
          ],
          offers: [
            expect.objectContaining({
              offered_product_id: 2,
              discount_type: 'percentage',
              discount_value: 20,
              max_quantity: 1,
            }),
          ],
        })
      );
    });
  });

  it('permite editar, ativar/desativar e excluir campanha com confirmação', async () => {
    const user = userEvent.setup();
    vi.mocked(orderBumpService.update).mockResolvedValue({
      ...sampleCampaign,
      name: 'Campanha Editada',
    });
    vi.mocked(orderBumpService.updateStatus).mockResolvedValue({
      ...sampleCampaign,
      status: 'inactive',
    });
    vi.mocked(orderBumpService.remove).mockResolvedValue({
      message: 'Campanha de Order Bump excluída com sucesso',
    });

    render(
      <MemoryRouter>
        <AdminOrderBumpsPage />
      </MemoryRouter>
    );

    await screen.findByText('Campanha Volta às Aulas');

    // Desativar campanha
    await user.click(screen.getByRole('button', { name: 'Desativar Campanha Volta às Aulas' }));
    await waitFor(() => {
      expect(orderBumpService.updateStatus).toHaveBeenCalledWith(10, 'inactive');
    });

    // Editar campanha
    await user.click(screen.getByRole('button', { name: 'Editar Campanha Volta às Aulas' }));
    const editDialog = await screen.findByRole('dialog', {
      name: /editar campanha campanha volta às aulas/i,
    });
    const editModal = within(editDialog);
    const nameInput = editModal.getByLabelText(/nome da campanha/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Campanha Editada');
    await user.click(editModal.getByRole('button', { name: /3\. ofertas/i }));
    await user.click(editModal.getByRole('button', { name: /salvar alterações/i }));

    await waitFor(() => {
      expect(orderBumpService.update).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ name: 'Campanha Editada' })
      );
    });

    // Excluir com confirmação
    await user.click(screen.getByRole('button', { name: 'Excluir Campanha Volta às Aulas' }));
    const confirmDialog = await screen.findByRole('dialog', {
      name: /confirmar exclusão da campanha/i,
    });
    await user.click(within(confirmDialog).getByRole('button', { name: /confirmar exclusão/i }));

    await waitFor(() => {
      expect(orderBumpService.remove).toHaveBeenCalledWith(10);
    });
    expect(
      await screen.findByText('Campanha de Order Bump excluída com sucesso')
    ).toBeInTheDocument();
  });
});
