import { api } from './api';
import {
  AdminOrderBumpCampaign,
  ApiResponse,
  CheckoutOrderBumpsResponse,
  CheckoutOrderItemInput,
  OrderBumpStatus,
  SaveOrderBumpCampaignInput,
  ValidateOrderBumpsRequest,
  ValidateOrderBumpsResponse,
} from '../types';

export interface AdminOrderBumpQueryParams {
  page?: number;
  limit?: number;
  status?: OrderBumpStatus;
  search?: string;
  trigger_product_id?: number;
  offered_product_id?: number;
}

/**
 * Service layer for administrative and public checkout Order Bump endpoints.
 */
export const orderBumpService = {
  // Public Checkout Endpoints
  async getCheckoutOffers(params: {
    items: CheckoutOrderItemInput[];
    acceptedOfferIds?: number[];
    signal?: AbortSignal;
  }): Promise<CheckoutOrderBumpsResponse> {
    const query: Record<string, string> = {
      items: JSON.stringify(params.items),
    };

    if (params.acceptedOfferIds && params.acceptedOfferIds.length > 0) {
      query.accepted_offer_ids = params.acceptedOfferIds.join(',');
    }

    const response = await api.get<ApiResponse<CheckoutOrderBumpsResponse>>(
      '/checkout/order-bumps',
      {
        params: query,
        signal: params.signal,
      }
    );

    return response.data.data;
  },

  async validateCheckoutOffers(
    payload: ValidateOrderBumpsRequest,
    signal?: AbortSignal
  ): Promise<ValidateOrderBumpsResponse> {
    const response = await api.post<ApiResponse<ValidateOrderBumpsResponse>>(
      '/checkout/order-bumps/validate',
      payload,
      { signal }
    );
    return response.data.data;
  },

  // Administrative Endpoints
  async listAdmin(
    params?: AdminOrderBumpQueryParams
  ): Promise<{ campaigns: AdminOrderBumpCampaign[]; meta: ApiResponse['meta'] }> {
    const response = await api.get<ApiResponse<AdminOrderBumpCampaign[]>>('/admin/order-bumps', {
      params,
    });
    return {
      campaigns: response.data.data || [],
      meta: response.data.meta,
    };
  },

  async getAdminById(id: number): Promise<AdminOrderBumpCampaign> {
    const response = await api.get<ApiResponse<AdminOrderBumpCampaign>>(
      `/admin/order-bumps/${id}`
    );
    return response.data.data;
  },

  async create(input: SaveOrderBumpCampaignInput): Promise<AdminOrderBumpCampaign> {
    const response = await api.post<ApiResponse<AdminOrderBumpCampaign>>(
      '/admin/order-bumps',
      input
    );
    return response.data.data;
  },

  async update(
    id: number,
    input: Partial<SaveOrderBumpCampaignInput>,
    method: 'put' | 'patch' = 'put'
  ): Promise<AdminOrderBumpCampaign> {
    const response =
      method === 'patch'
        ? await api.patch<ApiResponse<AdminOrderBumpCampaign>>(`/admin/order-bumps/${id}`, input)
        : await api.put<ApiResponse<AdminOrderBumpCampaign>>(`/admin/order-bumps/${id}`, input);
    return response.data.data;
  },

  async updateStatus(id: number, status: OrderBumpStatus): Promise<AdminOrderBumpCampaign> {
    const response = await api.patch<ApiResponse<AdminOrderBumpCampaign>>(
      `/admin/order-bumps/${id}/status`,
      { status }
    );
    return response.data.data;
  },

  async remove(id: number): Promise<{ message: string }> {
    const response = await api.delete<ApiResponse<unknown>>(`/admin/order-bumps/${id}`);
    return {
      message: response.data.message || 'Campanha excluída com sucesso.',
    };
  },
};
