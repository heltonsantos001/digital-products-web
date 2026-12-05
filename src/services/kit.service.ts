import { api } from './api';
import {
  AdminProductKit,
  AdminProductKitProduct,
  ApiResponse,
  CreateProductKitInput,
  DeleteProductKitResult,
  ProductKit,
  UpdateProductKitInput,
} from '../types';

export interface ProductKitQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive' | 'archived';
  sort_by?: 'created_at' | 'price' | 'name';
  sort_order?: 'asc' | 'desc';
}

export type AddKitProductsInput =
  | { product_id: number }
  | { product_ids: number[] };

/**
 * Service layer for public and administrative product kit endpoints.
 */
export const kitService = {
  // Public Storefront Endpoints
  async listPublic(
    params?: Omit<ProductKitQueryParams, 'status'>
  ): Promise<{ kits: ProductKit[]; meta: ApiResponse['meta'] }> {
    const response = await api.get<ApiResponse<ProductKit[]>>('/product-kits', { params });
    return {
      kits: response.data.data || [],
      meta: response.data.meta,
    };
  },

  async getPublicById(id: number): Promise<ProductKit> {
    const response = await api.get<ApiResponse<ProductKit>>(`/product-kits/${id}`);
    return response.data.data;
  },

  // Administrative Endpoints
  async listAdmin(
    params?: ProductKitQueryParams
  ): Promise<{ kits: AdminProductKit[]; meta: ApiResponse['meta'] }> {
    const response = await api.get<ApiResponse<AdminProductKit[]>>('/admin/product-kits', {
      params,
    });
    return {
      kits: response.data.data || [],
      meta: response.data.meta,
    };
  },

  async getAdminById(id: number): Promise<AdminProductKit> {
    const response = await api.get<ApiResponse<AdminProductKit>>(`/admin/product-kits/${id}`);
    return response.data.data;
  },

  async create(input: CreateProductKitInput): Promise<AdminProductKit> {
    const response = await api.post<ApiResponse<AdminProductKit>>('/admin/product-kits', input);
    return response.data.data;
  },

  async update(id: number, input: UpdateProductKitInput): Promise<AdminProductKit> {
    const response = await api.put<ApiResponse<AdminProductKit>>(
      `/admin/product-kits/${id}`,
      input
    );
    return response.data.data;
  },

  async patch(id: number, input: UpdateProductKitInput): Promise<AdminProductKit> {
    const response = await api.patch<ApiResponse<AdminProductKit>>(
      `/admin/product-kits/${id}`,
      input
    );
    return response.data.data;
  },

  async deleteOrArchive(id: number): Promise<{
    result: DeleteProductKitResult;
    message: string;
  }> {
    const response = await api.delete<ApiResponse<DeleteProductKitResult>>(
      `/admin/product-kits/${id}`
    );
    return {
      result: response.data.data,
      message: response.data.message,
    };
  },

  async listProducts(kitId: number): Promise<AdminProductKitProduct[]> {
    const response = await api.get<ApiResponse<AdminProductKitProduct[]>>(
      `/admin/product-kits/${kitId}/products`
    );
    return response.data.data || [];
  },

  async addProducts(kitId: number, input: AddKitProductsInput): Promise<AdminProductKit> {
    const response = await api.post<ApiResponse<AdminProductKit>>(
      `/admin/product-kits/${kitId}/products`,
      input
    );
    return response.data.data;
  },

  async removeProduct(kitId: number, productId: number): Promise<AdminProductKit> {
    const response = await api.delete<ApiResponse<AdminProductKit>>(
      `/admin/product-kits/${kitId}/products/${productId}`
    );
    return response.data.data;
  },
};
