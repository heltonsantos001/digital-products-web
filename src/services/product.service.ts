import { api } from './api';
import { categoryService } from './category.service';
import { ApiResponse, Product, ProductFile } from '../types';
import { getEnglishCategoryIds, isEnglishProduct } from '../utils/formatters';

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: number;
  status?: 'active' | 'inactive' | 'archived';
  product_type?: string;
  sort_by?: 'created_at' | 'price' | 'name';
  sort_order?: 'asc' | 'desc';
}

export const productService = {
  async list(params?: ProductQueryParams): Promise<{ products: Product[]; meta: ApiResponse['meta'] }> {
    const response = await api.get<ApiResponse<Product[]>>('/products', { params });
    return {
      products: response.data.data,
      meta: response.data.meta,
    };
  },

  async getById(id: number): Promise<Product> {
    const response = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return response.data.data;
  },

  async getBySlug(slug: string): Promise<Product> {
    const response = await api.get<ApiResponse<Product>>(`/products/slug/${slug}`);
    return response.data.data;
  },

  async create(formData: FormData): Promise<Product> {
    const response = await api.post<ApiResponse<Product>>('/products', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  async update(id: number, data: Partial<Product>): Promise<Product> {
    const response = await api.put<ApiResponse<Product>>(`/products/${id}`, data);
    return response.data.data;
  },

  async uploadImage(id: number, file: File): Promise<Product> {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post<ApiResponse<Product>>(`/products/${id}/image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.data;
  },
  async uploadFile(id: number, file: File): Promise<ProductFile> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<ApiResponse<ProductFile>>(`/products/${id}/file`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete<ApiResponse<null>>(`/products/${id}`);
  },

  async getFiles(id: number): Promise<ProductFile[]> {
    const response = await api.get<ApiResponse<ProductFile[]>>(`/products/${id}/files`);
    return response.data.data;
  },

  /**
   * Fetches active storefront products and separates exclusive English-category
   * items from regular catalog items so each route displays only its own products.
   */
  async listPublicSplit(): Promise<{ regularProducts: Product[]; englishProducts: Product[] }> {
    const [productsResult, categoriesResult] = await Promise.allSettled([
      productService.list({ status: 'active', limit: 100 }),
      categoryService.list(),
    ]);

    if (productsResult.status === 'rejected') {
      throw productsResult.reason;
    }

    const products = productsResult.value.products || [];
    const categories =
      categoriesResult.status === 'fulfilled' && Array.isArray(categoriesResult.value)
        ? categoriesResult.value
        : [];

    const englishCategoryIds = getEnglishCategoryIds(categories);
    const regularProducts: Product[] = [];
    const englishProducts: Product[] = [];

    for (const product of products) {
      if (isEnglishProduct(product, englishCategoryIds)) {
        englishProducts.push(product);
      } else {
        regularProducts.push(product);
      }
    }

    return { regularProducts, englishProducts };
  },
};
