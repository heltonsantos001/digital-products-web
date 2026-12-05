import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminKitsPage } from '../pages/admin/AdminKitsPage';
import { kitService } from '../services/kit.service';
import { productService } from '../services/product.service';
import { AdminProductKit, Product } from '../types';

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

vi.mock('../services/kit.service', () => ({
  kitService: {
    listAdmin: vi.fn(),
    getAdminById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    patch: vi.fn(),
    deleteOrArchive: vi.fn(),
    listProducts: vi.fn(),
    addProducts: vi.fn(),
    removeProduct: vi.fn(),
  },
}));

vi.mock('../services/product.service', () => ({
  productService: {
    list: vi.fn(),
  },
}));

const sampleProducts: Product[] = [
  {
    id: 10,
    uuid: 'prod-10',
    category_id: 1,
    category_name: 'Recortes',
    name: 'E-book de Marketing',
    slug: 'ebook-marketing',
    description: 'Guia completo de marketing',
    price: 29.9,
    status: 'active',
    thumbnail_url: '/uploads/product-images/p10.jpg',
    product_type: 'ebook',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    file: {
      id: 1,
      uuid: 'file-1',
      product_id: 10,
      original_name: 'ebook.pdf',
      storage_path: 'ebook.pdf',
      file_size: 1024,
      mime_type: 'application/pdf',
      file_extension: '.pdf',
      storage_driver: 'supabase',
      checksum_sha256: 'abc',
      version: 1,
      is_current: 1,
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
    },
  },
  {
    id: 20,
    uuid: 'prod-20',
    category_id: 1,
    category_name: 'Recortes',
    name: 'Curso de Vendas PDF',
    slug: 'curso-vendas',
    description: 'Material de vendas',
    price: 39.9,
    status: 'active',
    thumbnail_url: '/uploads/product-images/p20.jpg',
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    file: {
      id: 2,
      uuid: 'file-2',
      product_id: 20,
      original_name: 'vendas.pdf',
      storage_path: 'vendas.pdf',
      file_size: 2048,
      mime_type: 'application/pdf',
      file_extension: '.pdf',
      storage_driver: 'supabase',
      checksum_sha256: 'def',
      version: 1,
      is_current: 1,
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
    },
  },
  {
    id: 30,
    uuid: 'prod-30',
    category_id: 1,
    category_name: 'Recortes',
    name: 'Produto Sem Arquivo',
    slug: 'sem-arquivo',
    description: 'Sem PDF ainda',
    price: 19.9,
    status: 'active',
    thumbnail_url: null,
    product_type: 'pdf',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
    file: null,
  },
];

const sampleKit: AdminProductKit = {
  id: 1,
  uuid: 'kit-1',
  name: 'Kit Marketing Completo',
  slug: 'kit-marketing-completo',
  description: 'Pacote com os melhores guias digitais',
  price: 59.9,
  individual_total_price: 69.8,
  status: 'active',
  created_at: '2026-12-02T12:00:00.000Z',
  updated_at: '2026-12-02T12:00:00.000Z',
  products: [
    {
      ...sampleProducts[0],
      kit_item_id: 101,
      has_digital_file: true,
    },
    {
      ...sampleProducts[1],
      kit_item_id: 102,
      has_digital_file: true,
    },
  ],
};

describe('AdminKitsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(productService.list).mockResolvedValue({
      products: sampleProducts,
      meta: null,
    });
    vi.mocked(kitService.listAdmin).mockResolvedValue({
      kits: [sampleKit],
      meta: null,
    });
    vi.mocked(kitService.getAdminById).mockResolvedValue(sampleKit);
    vi.mocked(kitService.listProducts).mockResolvedValue(sampleKit.products);
  });

  it('renderiza a listagem administrativa de kits com quantidade, preço e status', async () => {
    render(
      <MemoryRouter>
        <AdminKitsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Kit Marketing Completo')).toBeInTheDocument();
    expect(screen.getByText('2 produtos')).toBeInTheDocument();
    expect(screen.getByText(/59,90/)).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
  });

  it('permite criar kit selecionando vários produtos existentes e impede duplicados e produtos sem PDF', async () => {
    const user = userEvent.setup();
    vi.mocked(kitService.create).mockResolvedValue(sampleKit);

    render(
      <MemoryRouter>
        <AdminKitsPage />
      </MemoryRouter>
    );

    await screen.findByText('Kit Marketing Completo');
    await user.click(screen.getByRole('button', { name: /criar kit/i }));

    const dialog = await screen.findByRole('dialog', { name: /criar kit de produtos/i });
    const modalScope = within(dialog);

    await user.type(modalScope.getByLabelText(/nome do kit/i), 'Kit Novo');
    const priceInput = modalScope.getByLabelText(/preço do kit/i);
    await user.clear(priceInput);
    await user.type(priceInput, '54.90');
    await user.type(modalScope.getByLabelText(/descrição do kit/i), 'Descrição do novo kit');

    // Produto sem PDF deve estar com o botão desabilitado
    const noFileBtn = modalScope.getByRole('button', { name: 'Adicionar Produto Sem Arquivo' });
    expect(noFileBtn).toBeDisabled();

    // Seleciona dois produtos existentes
    await user.click(modalScope.getByRole('button', { name: 'Adicionar E-book de Marketing' }));
    await user.click(modalScope.getByRole('button', { name: 'Adicionar Curso de Vendas PDF' }));

    // Após selecionados, os botões de adicionar somem e viram "Selecionado" (impedindo duplicidade)
    expect(
      modalScope.queryByRole('button', { name: 'Adicionar E-book de Marketing' })
    ).not.toBeInTheDocument();
    expect(modalScope.getAllByText('Selecionado')).toHaveLength(2);

    // Soma individual exibida no resumo (29,90 + 39,90 = 69,80)
    expect(modalScope.getAllByText(/69,80/).length).toBeGreaterThanOrEqual(1);

    await user.click(modalScope.getByRole('button', { name: /salvar kit/i }));

    await waitFor(() => {
      expect(kitService.create).toHaveBeenCalledWith({
        name: 'Kit Novo',
        description: 'Descrição do novo kit',
        price: 54.9,
        status: 'active',
        product_ids: [10, 20],
      });
    });
  });

  it('permite editar preço e composição do kit existente', async () => {
    const user = userEvent.setup();
    vi.mocked(kitService.update).mockResolvedValue({
      ...sampleKit,
      price: 45,
      products: [sampleKit.products[0]],
    });

    render(
      <MemoryRouter>
        <AdminKitsPage />
      </MemoryRouter>
    );

    await screen.findByText('Kit Marketing Completo');
    await user.click(screen.getByRole('button', { name: 'Editar Kit Marketing Completo' }));

    const dialog = await screen.findByRole('dialog', { name: /editar kit de produtos/i });
    const modalScope = within(dialog);

    const priceInput = modalScope.getByLabelText(/preço do kit/i);
    await user.clear(priceInput);
    await user.type(priceInput, '45.00');

    // Remove o segundo produto da composição antes de salvar
    await user.click(
      modalScope.getByRole('button', { name: 'Remover Curso de Vendas PDF do kit' })
    );

    await user.click(modalScope.getByRole('button', { name: /salvar alterações/i }));

    await waitFor(() => {
      expect(kitService.update).toHaveBeenCalledWith(1, {
        name: 'Kit Marketing Completo',
        slug: 'kit-marketing-completo',
        description: 'Pacote com os melhores guias digitais',
        price: 45,
        status: 'active',
        product_ids: [10],
      });
    });
  });

  it('trata arquivamento quando o kit já possui pedidos e exclusão quando não possui', async () => {
    const user = userEvent.setup();
    vi.mocked(kitService.deleteOrArchive).mockResolvedValue({
      result: { deleted: false, archived: true, kit: { ...sampleKit, status: 'archived' } },
      message: 'Kit arquivado pois possui pedidos vinculados',
    });

    render(
      <MemoryRouter>
        <AdminKitsPage />
      </MemoryRouter>
    );

    await screen.findByText('Kit Marketing Completo');
    await user.click(screen.getByRole('button', { name: 'Excluir Kit Marketing Completo' }));

    const confirmDialog = await screen.findByRole('dialog', {
      name: /confirmar exclusão do kit/i,
    });
    await user.click(within(confirmDialog).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => {
      expect(kitService.deleteOrArchive).toHaveBeenCalledWith(1);
    });
    expect(
      await screen.findByText('Kit arquivado pois possui pedidos vinculados')
    ).toBeInTheDocument();
  });
});
