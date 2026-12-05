import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { kitService } from '../../services/kit.service';
import { productService } from '../../services/product.service';
import {
  AdminProductKit,
  AdminProductKitProduct,
  Product,
} from '../../types';
import { formatCurrency, formatDate, getStatusBadge } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage, getProductImageUrl } from '../../services/api';
import { StoreKitCover } from '../../components/storefront/StoreKitCover';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Edit,
  Eye,
  FileCheck2,
  FileWarning,
  Filter,
  Layers,
  Loader2,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

function isProductEligibleForKit(product: Product): boolean {
  return product.status === 'active' && Boolean(product.file);
}

export const AdminKitsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('products.create');
  const canUpdate = hasPermission('products.update');
  const canDelete = hasPermission('products.delete');

  const [kits, setKits] = useState<AdminProductKit[]>([]);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editKit, setEditKit] = useState<AdminProductKit | null>(null);
  const [detailKit, setDetailKit] = useState<AdminProductKit | null>(null);
  const [detailProducts, setDetailProducts] = useState<AdminProductKitProduct[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [confirmDeleteKit, setConfirmDeleteKit] = useState<AdminProductKit | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchKits = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { kits: list } = await kitService.listAdmin({
        search: searchTerm.trim() || undefined,
        status: (selectedStatus as 'active' | 'inactive' | 'archived') || undefined,
        limit: 50,
      });
      setKits(list);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedStatus]);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const { products } = await productService.list({ limit: 100 });
      setAvailableProducts(products);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    fetchKits();
  }, [selectedStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchKits();
  };

  const handleOpenCreate = async () => {
    setSuccessMsg(null);
    setErrorMsg(null);
    await fetchProducts();
    setCreateModalOpen(true);
  };

  const handleOpenEdit = async (kit: AdminProductKit) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const [fullKit] = await Promise.all([
        kitService.getAdminById(kit.id),
        fetchProducts(),
      ]);
      setEditKit(fullKit);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    }
  };

  const handleOpenDetail = async (kit: AdminProductKit) => {
    setDetailKit(kit);
    setDetailProducts(kit.products || []);
    setLoadingDetail(true);
    setErrorMsg(null);
    try {
      const [fullKit, kitProducts] = await Promise.all([
        kitService.getAdminById(kit.id),
        kitService.listProducts(kit.id),
      ]);
      setDetailKit(fullKit);
      setDetailProducts(kitProducts);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteKit) return;
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { result, message } = await kitService.deleteOrArchive(confirmDeleteKit.id);
      setConfirmDeleteKit(null);

      if (result?.archived) {
        setSuccessMsg(
          message ||
            'Este kit já possui pedidos vinculados e foi arquivado para preservar o histórico.'
        );
      } else {
        setSuccessMsg(message || 'Kit excluído com sucesso.');
      }

      await fetchKits();
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
      setConfirmDeleteKit(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-brand-navy tracking-tight">
            Kits de Produtos
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
            Agrupe produtos digitais existentes em pacotes promocionais sem duplicar arquivos.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="candy-button bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-xs sm:text-sm px-6 py-3 rounded-full flex items-center gap-2 shadow-candy cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Criar Kit</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="p-1 hover:bg-emerald-100 rounded-lg"
            aria-label="Fechar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-soft flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar kit por nome ou descrição..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-pink/50 text-xs font-semibold"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-brand-navy text-white text-xs font-bold hover:bg-brand-navy-800 transition-colors cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            aria-label="Filtrar por status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50 text-slate-700 bg-white"
          >
            <option value="">Todos os Status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
            <option value="archived">Arquivados</option>
          </select>
        </div>
      </div>

      {/* Kits Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-brand-navy mb-2" />
            <p className="text-xs font-bold">Carregando kits...</p>
          </div>
        ) : kits.length === 0 ? (
          <div className="py-20 text-center text-slate-400 px-4">
            <Layers className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">Nenhum kit encontrado</p>
            <p className="text-xs mt-1">
              Crie um kit combinando produtos digitais já cadastrados.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-4 px-6">Kit</th>
                  <th className="py-4 px-4">Produtos</th>
                  <th className="py-4 px-4">Preço do Kit</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Criado em</th>
                  <th className="py-4 px-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                {kits.map((kit) => {
                  const badge = getStatusBadge(kit.status);
                  const products = kit.products || [];
                  const hasMissingPdf = products.some((p) => p.has_digital_file === false);

                  return (
                    <tr key={kit.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            <StoreKitCover
                              kitName={kit.name}
                              products={products}
                              aspectRatio="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-extrabold text-brand-navy block leading-snug">
                              {kit.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              /{kit.slug}
                            </span>
                            {hasMissingPdf && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 mt-0.5">
                                <FileWarning className="w-3 h-3" />
                                <span>Produto sem PDF</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-slate-700">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-brand-navy font-extrabold text-[11px]">
                          <Package className="w-3.5 h-3.5" />
                          <span>
                            {products.length}{' '}
                            {products.length === 1 ? 'produto' : 'produtos'}
                          </span>
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-black text-brand-navy block">
                          {formatCurrency(kit.price)}
                        </span>
                        {kit.individual_total_price > 0 && (
                          <span className="text-[10px] text-slate-400 block">
                            Soma avulsa: {formatCurrency(kit.individual_total_price)}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-500">
                        {formatDate(kit.created_at)}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(kit)}
                            title="Visualizar Kit"
                            aria-label={`Visualizar ${kit.name}`}
                            className="p-2 rounded-xl text-slate-500 hover:text-brand-purple hover:bg-purple-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(kit)}
                              title="Editar Kit"
                              aria-label={`Editar ${kit.name}`}
                              className="p-2 rounded-xl text-slate-500 hover:text-brand-navy hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKit(kit)}
                              title="Excluir ou Arquivar Kit"
                              aria-label={`Excluir ${kit.name}`}
                              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Kit Modal */}
      {createModalOpen && (
        <KitFormModal
          mode="create"
          availableProducts={availableProducts}
          loadingProducts={loadingProducts}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={async (msg) => {
            setCreateModalOpen(false);
            setSuccessMsg(msg);
            await fetchKits();
          }}
        />
      )}

      {/* Edit Kit Modal */}
      {editKit && (
        <KitFormModal
          mode="edit"
          kit={editKit}
          availableProducts={availableProducts}
          loadingProducts={loadingProducts}
          onClose={() => setEditKit(null)}
          onSuccess={async (msg) => {
            setEditKit(null);
            setSuccessMsg(msg);
            await fetchKits();
          }}
        />
      )}

      {/* Detail & Composition Modal */}
      {detailKit && (
        <KitDetailModal
          kit={detailKit}
          products={detailProducts}
          loading={loadingDetail}
          canUpdate={canUpdate}
          availableProducts={availableProducts}
          onClose={() => setDetailKit(null)}
          onKitUpdated={async (updatedKit, msg) => {
            setDetailKit(updatedKit);
            setDetailProducts(updatedKit.products || []);
            setSuccessMsg(msg);
            await fetchKits();
          }}
        />
      )}

      {/* Delete / Archive Confirmation Modal */}
      {confirmDeleteKit && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar exclusão do kit"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Archive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-brand-navy text-base">
                    Excluir ou Arquivar Kit?
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {confirmDeleteKit.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteKit(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Se este kit ainda não possuir pedidos vinculados, ele será excluído permanentemente. Caso já tenha sido comprado, o sistema irá <strong>arquivá-lo</strong> automaticamente para preservar o histórico de vendas. Os produtos individuais não serão apagados.
            </p>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteKit(null)}
                disabled={deleting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Processando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface KitFormModalProps {
  mode: 'create' | 'edit';
  kit?: AdminProductKit;
  availableProducts: Product[];
  loadingProducts: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const KitFormModal: React.FC<KitFormModalProps> = ({
  mode,
  kit,
  availableProducts,
  loadingProducts,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState(kit?.name || '');
  const [slug, setSlug] = useState(kit?.slug || '');
  const [description, setDescription] = useState(kit?.description || '');
  const [price, setPrice] = useState(kit ? String(kit.price) : '49.90');
  const [status, setStatus] = useState<'active' | 'inactive' | 'archived'>(
    kit?.status || 'active'
  );
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>(() =>
    kit?.products ? kit.products.map((p) => p.id) : []
  );
  const [productSearch, setProductSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productsById = useMemo(() => {
    const map = new Map<number, Product>();
    for (const p of availableProducts) {
      map.set(p.id, p);
    }
    return map;
  }, [availableProducts]);

  // Fallback metadata from kit.products if a linked product isn't in the first 100 list
  const kitProductsById = useMemo(() => {
    const map = new Map<number, AdminProductKitProduct>();
    for (const p of kit?.products || []) {
      map.set(p.id, p);
    }
    return map;
  }, [kit]);

  const selectedProducts = useMemo(() => {
    return selectedProductIds
      .map((id) => {
        const fromCatalog = productsById.get(id);
        if (fromCatalog) {
          return {
            id: fromCatalog.id,
            name: fromCatalog.name,
            price: Number(fromCatalog.price),
            thumbnail_url: fromCatalog.thumbnail_url,
            status: fromCatalog.status,
            hasFile: Boolean(fromCatalog.file),
          };
        }
        const fromKit = kitProductsById.get(id);
        if (fromKit) {
          return {
            id: fromKit.id,
            name: fromKit.name,
            price: Number(fromKit.price),
            thumbnail_url: fromKit.thumbnail_url,
            status: fromKit.status,
            hasFile: fromKit.has_digital_file,
          };
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [selectedProductIds, productsById, kitProductsById]);

  const individualSum = useMemo(
    () => selectedProducts.reduce((sum, item) => sum + item.price, 0),
    [selectedProducts]
  );

  const filteredCatalogProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return availableProducts;
    return availableProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term) ||
        (p.category_name || '').toLowerCase().includes(term)
    );
  }, [availableProducts, productSearch]);

  const handleAddProduct = (product: Product) => {
    setError(null);
    if (selectedProductIds.includes(product.id)) {
      setError(`O produto "${product.name}" já foi adicionado a este kit.`);
      return;
    }
    if (product.status !== 'active') {
      setError(`O produto "${product.name}" não está ativo e não pode ser adicionado ao kit.`);
      return;
    }
    if (!product.file) {
      setError(
        `O produto "${product.name}" ainda não possui arquivo digital cadastrado.`
      );
      return;
    }
    setSelectedProductIds((prev) => [...prev, product.id]);
  };

  const handleRemoveSelected = (productId: number) => {
    setError(null);
    setSelectedProductIds((prev) => prev.filter((id) => id !== productId));
  };

  const numericPrice = Number(price);
  const isPriceValid = price.trim() !== '' && Number.isFinite(numericPrice) && numericPrice > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Informe o nome do kit.');
      return;
    }
    if (!description.trim()) {
      setError('Informe a descrição do kit.');
      return;
    }
    if (!isPriceValid) {
      setError('Informe um preço válido maior que zero para o kit.');
      return;
    }
    if (selectedProductIds.length === 0) {
      setError('Selecione pelo menos 1 produto existente para compor o kit.');
      return;
    }

    const uniqueIds = Array.from(new Set(selectedProductIds));
    if (uniqueIds.length !== selectedProductIds.length) {
      setError('Não é permitido incluir o mesmo produto mais de uma vez no kit.');
      return;
    }

    setSaving(true);
    try {
      const normalizedSlug = slug.trim();
      if (mode === 'create') {
        await kitService.create({
          name: name.trim(),
          ...(normalizedSlug ? { slug: normalizedSlug } : {}),
          description: description.trim(),
          price: numericPrice,
          status: status === 'archived' ? 'inactive' : status,
          product_ids: uniqueIds,
        });
        onSuccess('Kit criado com sucesso!');
      } else if (kit) {
        await kitService.update(kit.id, {
          name: name.trim(),
          ...(normalizedSlug ? { slug: normalizedSlug } : {}),
          description: description.trim(),
          price: numericPrice,
          status,
          product_ids: uniqueIds,
        });
        onSuccess('Kit atualizado com sucesso!');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Criar Kit de Produtos' : 'Editar Kit de Produtos'}
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-8 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-black text-brand-navy text-lg sm:text-xl">
              {mode === 'create' ? 'Criar Novo Kit de Produtos' : `Editar Kit #${kit?.id}`}
            </h3>
            <p className="text-xs text-slate-500 font-semibold">
              Selecione produtos já cadastrados sem duplicar arquivos PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Fechar formulário"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 text-xs font-bold text-slate-700">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Kit Metadata + Visual Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="block mb-1" htmlFor="kit-name">
                  Nome do Kit *
                </label>
                <input
                  id="kit-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Kit Alfabetização Completo"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1" htmlFor="kit-price">
                    Preço do Kit (R$) *
                  </label>
                  <input
                    id="kit-price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                <div>
                  <label className="block mb-1" htmlFor="kit-status">
                    Status
                  </label>
                  <select
                    id="kit-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'active' | 'inactive' | 'archived')
                    }
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50 bg-white"
                  >
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                    {mode === 'edit' && <option value="archived">Arquivado</option>}
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1" htmlFor="kit-slug">
                  Slug (opcional)
                </label>
                <input
                  id="kit-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="gerado-automaticamente-se-vazio"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50 font-mono"
                />
              </div>

              <div>
                <label className="block mb-1" htmlFor="kit-description">
                  Descrição do Kit *
                </label>
                <textarea
                  id="kit-description"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva os benefícios e os materiais reunidos neste kit..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                />
              </div>

              {/* Kit Image Preview derived from selected products */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-black text-brand-navy block">
                  Imagem de Apresentação (das capas dos produtos)
                </span>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                  <StoreKitCover
                    kitName={name || 'Novo Kit'}
                    products={selectedProducts}
                    aspectRatio="aspect-[16/9]"
                  />
                </div>
                <p className="text-[10px] text-slate-500 font-medium">
                  A vitrine exibe automaticamente a composição visual das capas dos produtos incluídos.
                </p>
              </div>
            </div>

            {/* Right column: Product Picker & Summary */}
            <div className="lg:col-span-7 space-y-4">
              {/* Selected Summary Box */}
              <div className="p-4 rounded-2xl bg-brand-ice-50 border border-brand-ice-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-brand-navy text-xs uppercase tracking-wider">
                    Produtos Incluídos ({selectedProducts.length})
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">
                    Soma individual: {formatCurrency(individualSum)}
                  </span>
                </div>

                {selectedProducts.length === 0 ? (
                  <p className="text-xs text-slate-500 font-medium py-2">
                    Nenhum produto selecionado. Escolha abaixo os produtos existentes que farão parte deste kit.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                            {item.thumbnail_url ? (
                              <img
                                src={getProductImageUrl(item.thumbnail_url)}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                                PDF
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-extrabold text-brand-navy block truncate">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {formatCurrency(item.price)}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveSelected(item.id)}
                          aria-label={`Remover ${item.name} do kit`}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-black shrink-0 cursor-pointer"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-brand-ice-200 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-semibold">
                    Preço individual somado: <strong>{formatCurrency(individualSum)}</strong>
                  </span>
                  <span className="text-brand-navy font-black">
                    Preço do kit: {isPriceValid ? formatCurrency(numericPrice) : '-'}
                  </span>
                </div>
              </div>

              {/* Existing Products Search & Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-black text-brand-navy uppercase tracking-wider">
                    Selecionar Produtos Existentes
                  </label>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Somente ativos com PDF disponível
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Buscar produto existente pelo nome..."
                    className="w-full pl-10 pr-4 py-2 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-pink/50"
                  />
                </div>

                {loadingProducts ? (
                  <div className="py-8 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-1.5 text-brand-navy" />
                    <span className="text-xs">Buscando produtos cadastrados...</span>
                  </div>
                ) : filteredCatalogProducts.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-xs font-bold">Nenhum produto encontrado para "{productSearch}".</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {filteredCatalogProducts.map((prod) => {
                      const isSelected = selectedProductIds.includes(prod.id);
                      const eligible = isProductEligibleForKit(prod);

                      return (
                        <div
                          key={prod.id}
                          className={`p-2.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                            isSelected
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : eligible
                              ? 'bg-white border-slate-200 hover:border-slate-300'
                              : 'bg-slate-50 border-slate-200 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                              {prod.thumbnail_url ? (
                                <img
                                  src={getProductImageUrl(prod.thumbnail_url)}
                                  alt={prod.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                                  SEM FOTO
                                </div>
                              )}
                            </div>

                            <div className="min-w-0">
                              <span className="font-extrabold text-brand-navy block truncate">
                                {prod.name}
                              </span>
                              {prod.description && (
                                <span className="text-[10px] text-slate-500 block truncate max-w-xs">
                                  {prod.description}
                                </span>
                              )}
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="text-[11px] font-black text-brand-navy">
                                  {formatCurrency(prod.price)}
                                </span>
                                {prod.status !== 'active' && (
                                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                    Inativo
                                  </span>
                                )}
                                {prod.file ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                    <FileCheck2 className="w-3 h-3" />
                                    PDF OK
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                    <FileWarning className="w-3 h-3" />
                                    Sem PDF
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {isSelected ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black shrink-0">
                              <Check className="w-3.5 h-3.5" />
                              <span>Selecionado</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddProduct(prod)}
                              disabled={!eligible}
                              aria-label={`Adicionar ${prod.name}`}
                              className="px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black hover:bg-brand-navy-800 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
                            >
                              Adicionar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="candy-button px-6 py-2.5 rounded-xl bg-brand-yellow text-brand-navy font-black disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'Salvando...'
                : mode === 'create'
                ? 'Salvar Kit'
                : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface KitDetailModalProps {
  kit: AdminProductKit;
  products: AdminProductKitProduct[];
  loading: boolean;
  canUpdate: boolean;
  availableProducts: Product[];
  onClose: () => void;
  onKitUpdated: (kit: AdminProductKit, message: string) => void;
}

const KitDetailModal: React.FC<KitDetailModalProps> = ({
  kit,
  products,
  loading,
  canUpdate,
  availableProducts,
  onClose,
  onKitUpdated,
}) => {
  const [selectedAddId, setSelectedAddId] = useState<string>('');
  const [busyAction, setBusyAction] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const badge = getStatusBadge(kit.status);

  const addableProducts = useMemo(() => {
    const existingIds = new Set(products.map((p) => p.id));
    return availableProducts.filter(
      (p) => !existingIds.has(p.id) && isProductEligibleForKit(p)
    );
  }, [availableProducts, products]);

  const handleQuickAdd = async () => {
    const productId = Number(selectedAddId);
    if (!productId) return;
    setBusyAction(true);
    setModalError(null);
    try {
      const updated = await kitService.addProducts(kit.id, { product_id: productId });
      setSelectedAddId('');
      onKitUpdated(updated, 'Produto adicionado ao kit com sucesso.');
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleQuickRemove = async (productId: number) => {
    if (products.length <= 1) {
      setModalError('Todo kit deve possuir pelo menos 1 produto.');
      return;
    }
    setBusyAction(true);
    setModalError(null);
    try {
      const updated = await kitService.removeProduct(kit.id, productId);
      onKitUpdated(updated, 'Produto removido do kit com sucesso.');
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes do kit ${kit.name}`}
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-3 border-b border-slate-100 gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-brand-pink block">
              Detalhes do Kit #{kit.id}
            </span>
            <h3 className="font-black text-brand-navy text-lg sm:text-xl">{kit.name}</h3>
            <span className="text-[11px] font-mono text-slate-400">/{kit.slug}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Fechar detalhes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {modalError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{modalError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 font-bold block">PREÇO DO KIT</span>
            <strong className="text-lg font-black text-brand-navy">
              {formatCurrency(kit.price)}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 font-bold block">SOMA INDIVIDUAL</span>
            <strong className="text-sm font-black text-slate-700">
              {formatCurrency(kit.individual_total_price)}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 font-bold block mb-1">STATUS</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
              {badge.label}
            </span>
          </div>
        </div>

        {kit.description && (
          <div className="text-xs text-slate-600 leading-relaxed font-medium">
            {kit.description}
          </div>
        )}

        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Composição do Kit ({products.length})
          </h4>

          {loading ? (
            <div className="py-6 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-1 text-brand-navy" />
              <span className="text-xs font-bold">Carregando produtos do kit...</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                      {p.thumbnail_url ? (
                        <img
                          src={getProductImageUrl(p.thumbnail_url)}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                          PDF
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-extrabold text-brand-navy block truncate">
                        {p.name}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          {formatCurrency(p.price)}
                        </span>
                        {p.has_digital_file ? (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                            PDF disponível
                          </span>
                        ) : (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Sem PDF
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {canUpdate && (
                    <button
                      type="button"
                      onClick={() => handleQuickRemove(p.id)}
                      disabled={busyAction || products.length <= 1}
                      title={
                        products.length <= 1
                          ? 'Todo kit precisa ter pelo menos 1 produto'
                          : 'Remover produto do kit'
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-black disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
                    >
                      Remover
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {canUpdate && addableProducts.length > 0 && (
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                value={selectedAddId}
                onChange={(e) => setSelectedAddId(e.target.value)}
                aria-label="Selecionar produto para adicionar ao kit"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="">Adicionar produto existente ao kit...</option>
                {addableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCurrency(p.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={!selectedAddId || busyAction}
                className="px-4 py-2 rounded-xl bg-brand-navy text-white text-xs font-black disabled:opacity-50 cursor-pointer"
              >
                Adicionar ao Kit
              </button>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
