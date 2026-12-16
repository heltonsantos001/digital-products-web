import React, { useCallback, useEffect, useState } from 'react';
import { orderBumpService } from '../../services/orderBump.service';
import { AdminOrderBumpCampaign, OrderBumpStatus } from '../../types';
import { formatDate, getStatusBadge } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../services/api';
import { OrderBumpCampaignFormModal } from './OrderBumpCampaignFormModal';
import { OrderBumpDetailModal } from './OrderBumpDetailModal';
import {
  AlertCircle,
  CheckCircle2,
  Edit,
  Eye,
  Filter,
  Layers,
  Loader2,
  Package,
  Plus,
  Power,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

export const OrderBumpAdmin: React.FC = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('products.create');
  const canUpdate = hasPermission('products.update');
  const canDelete = hasPermission('products.delete');

  const [campaigns, setCampaigns] = useState<AdminOrderBumpCampaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editCampaign, setEditCampaign] = useState<AdminOrderBumpCampaign | null>(null);
  const [detailCampaign, setDetailCampaign] = useState<AdminOrderBumpCampaign | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [confirmDeleteCampaign, setConfirmDeleteCampaign] =
    useState<AdminOrderBumpCampaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { campaigns: list } = await orderBumpService.listAdmin({
        search: searchTerm.trim() || undefined,
        status: (selectedStatus as OrderBumpStatus) || undefined,
        limit: 50,
      });
      setCampaigns(list);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedStatus]);

  useEffect(() => {
    fetchCampaigns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCampaigns();
  };

  const handleOpenDetail = async (campaign: AdminOrderBumpCampaign) => {
    setDetailCampaign(campaign);
    setLoadingDetail(true);
    setErrorMsg(null);
    try {
      const full = await orderBumpService.getAdminById(campaign.id);
      setDetailCampaign(full);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleOpenEdit = async (campaign: AdminOrderBumpCampaign) => {
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const full = await orderBumpService.getAdminById(campaign.id);
      setEditCampaign(full);
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    }
  };

  const handleToggleStatus = async (campaign: AdminOrderBumpCampaign) => {
    if (togglingId !== null) return;
    const nextStatus: OrderBumpStatus = campaign.status === 'active' ? 'inactive' : 'active';
    setTogglingId(campaign.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await orderBumpService.updateStatus(campaign.id, nextStatus);
      setSuccessMsg(
        `Campanha "${campaign.name}" ${nextStatus === 'active' ? 'ativada' : 'desativada'} com sucesso.`
      );
      await fetchCampaigns();
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCampaign) return;
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const { message } = await orderBumpService.remove(confirmDeleteCampaign.id);
      setConfirmDeleteCampaign(null);
      setSuccessMsg(message);
      await fetchCampaigns();
    } catch (err) {
      setErrorMsg(getErrorMessage(err));
      setConfirmDeleteCampaign(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-brand-navy tracking-tight flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-brand-pink shrink-0" />
            <span>Order Bumps</span>
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
            Crie campanhas com ofertas complementares exibidas no checkout conforme os itens do carrinho.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setSuccessMsg(null);
              setErrorMsg(null);
              setCreateModalOpen(true);
            }}
            className="candy-button bg-brand-yellow hover:bg-brand-yellow-hover text-brand-navy font-black text-xs sm:text-sm px-6 py-3 rounded-full flex items-center gap-2 shadow-candy cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Nova Campanha</span>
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
            className="p-1 hover:bg-emerald-100 rounded-lg cursor-pointer"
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
              placeholder="Buscar campanha por nome..."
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
            <option value="active">Ativas</option>
            <option value="inactive">Inativas</option>
          </select>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-brand-navy mb-2" />
            <p className="text-xs font-bold">Carregando campanhas de Order Bump...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="py-20 text-center text-slate-400 px-4">
            <Sparkles className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-600">Nenhuma campanha encontrada</p>
            <p className="text-xs mt-1">
              Crie uma campanha para oferecer materiais complementares no checkout.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-4 px-6">Campanha</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Produtos Gatilho</th>
                  <th className="py-4 px-4">Ofertas</th>
                  <th className="py-4 px-4">Período de Validade</th>
                  <th className="py-4 px-4">Criada em</th>
                  <th className="py-4 px-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                {campaigns.map((campaign) => {
                  const badge = getStatusBadge(campaign.status);
                  const isToggling = togglingId === campaign.id;

                  return (
                    <tr key={campaign.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="min-w-0 max-w-xs">
                          <span className="font-extrabold text-brand-navy block leading-snug">
                            {campaign.name}
                          </span>
                          {campaign.internal_description && (
                            <span className="text-[11px] text-slate-500 font-medium line-clamp-1">
                              {campaign.internal_description}
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                            Rotação: {campaign.rotation_interval_seconds}s
                            {campaign.max_offers_per_order
                              ? ` • Limite: ${campaign.max_offers_per_order}/pedido`
                              : ''}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <div className="space-y-1 max-w-xs">
                          <div className="flex flex-wrap gap-1">
                            {campaign.triggers.slice(0, 2).map((t, idx) => (
                              <span
                                key={`${t.trigger_type}-${t.product_id || t.kit_id}-${idx}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-brand-navy text-[10px] font-bold"
                              >
                                {t.trigger_type === 'kit' ? (
                                  <Layers className="w-3 h-3 text-amber-600" />
                                ) : (
                                  <Package className="w-3 h-3 text-brand-purple" />
                                )}
                                <span className="truncate max-w-[120px]">
                                  {t.trigger_type === 'kit'
                                    ? t.kit_name || `Kit #${t.kit_id}`
                                    : t.product_name || `Produto #${t.product_id}`}
                                </span>
                              </span>
                            ))}
                            {campaign.triggers.length > 2 && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold">
                                +{campaign.triggers.length - 2}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 uppercase font-black block">
                            Regra: {campaign.trigger_mode === 'all' ? 'Todos (ALL)' : 'Qualquer (ANY)'}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 text-brand-pink font-extrabold text-[11px]">
                          {campaign.offers.length}{' '}
                          {campaign.offers.length === 1 ? 'oferta' : 'ofertas'}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-600 text-[11px]">
                        {campaign.starts_at || campaign.ends_at ? (
                          <div className="space-y-0.5">
                            <span className="block">
                              De: {campaign.starts_at ? formatDate(campaign.starts_at) : 'Imediato'}
                            </span>
                            <span className="block">
                              Até: {campaign.ends_at ? formatDate(campaign.ends_at) : 'Sem fim'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Contínua (sem expiração)</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-slate-500">
                        {formatDate(campaign.created_at)}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(campaign)}
                            title="Visualizar Campanha"
                            aria-label={`Visualizar ${campaign.name}`}
                            className="p-2 rounded-xl text-slate-500 hover:text-brand-purple hover:bg-purple-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(campaign)}
                              title="Editar Campanha"
                              aria-label={`Editar ${campaign.name}`}
                              className="p-2 rounded-xl text-slate-500 hover:text-brand-navy hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}

                          {canUpdate && (
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => handleToggleStatus(campaign)}
                              title={
                                campaign.status === 'active'
                                  ? 'Desativar Campanha'
                                  : 'Ativar Campanha'
                              }
                              aria-label={
                                campaign.status === 'active'
                                  ? `Desativar ${campaign.name}`
                                  : `Ativar ${campaign.name}`
                              }
                              className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-50 ${
                                campaign.status === 'active'
                                  ? 'text-emerald-600 hover:bg-emerald-50'
                                  : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              {isToggling ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCampaign(campaign)}
                              title="Excluir Campanha"
                              aria-label={`Excluir ${campaign.name}`}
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

      {/* Create Campaign Modal */}
      {createModalOpen && (
        <OrderBumpCampaignFormModal
          mode="create"
          onClose={() => setCreateModalOpen(false)}
          onSuccess={async (msg) => {
            setCreateModalOpen(false);
            setSuccessMsg(msg);
            await fetchCampaigns();
          }}
        />
      )}

      {/* Edit Campaign Modal */}
      {editCampaign && (
        <OrderBumpCampaignFormModal
          mode="edit"
          campaign={editCampaign}
          onClose={() => setEditCampaign(null)}
          onSuccess={async (msg) => {
            setEditCampaign(null);
            setSuccessMsg(msg);
            await fetchCampaigns();
          }}
        />
      )}

      {/* Detail Modal */}
      {detailCampaign && (
        <OrderBumpDetailModal
          campaign={detailCampaign}
          loading={loadingDetail}
          onClose={() => setDetailCampaign(null)}
          onEdit={
            canUpdate
              ? () => {
                  const target = detailCampaign;
                  setDetailCampaign(null);
                  setEditCampaign(target);
                }
              : undefined
          }
        />
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteCampaign && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar exclusão da campanha"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-brand-navy text-base">
                    Excluir Campanha de Order Bump?
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {confirmDeleteCampaign.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteCampaign(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Cancelar exclusão"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              A campanha e suas ofertas deixarão de ser exibidas no checkout. Todo o histórico financeiro de pedidos já realizados será preservado pela API.
            </p>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCampaign(null)}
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
                {deleting ? 'Excluindo...' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
