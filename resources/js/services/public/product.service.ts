import { fetchJson, fetchList } from '@/lib/api';
import { buildUrl } from '@/lib/url';
import type { ApiResponse } from '@/types';
import type { ListResult, Product, ProductCategory } from '@/types/public';

export const productService = {
    async list(): Promise<Product[]> {
        const response = await fetchJson<ApiResponse<Product[]>>('/api/products');

        return response.data;
    },

    /** Satu halaman dari backend (`per_page`/`page`), lengkap dengan `meta.total`. */
    listPage(perPage: number, page = 1): Promise<ListResult<Product>> {
        return fetchList<Product>(buildUrl('/api/products', { per_page: perPage, page }));
    },

    async show(slug: string): Promise<Product> {
        const response = await fetchJson<ApiResponse<Product>>(`/api/products/${encodeURIComponent(slug)}`);

        return response.data;
    },

    async listCategories(): Promise<ProductCategory[]> {
        const response = await fetchJson<ApiResponse<ProductCategory[]>>('/api/product-categories');

        return response.data;
    },
};
