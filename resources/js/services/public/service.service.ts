import { fetchJson, fetchList } from '@/lib/api';
import { buildUrl } from '@/lib/url';
import type { ApiResponse } from '@/types';
import type { ListResult, Service, ServiceCategory } from '@/types/public';

export type ServiceListParams = {
    search?: string;
    category_id?: string;
    is_featured?: boolean;
    per_page?: number;
    page?: number;
};

export const serviceService = {
    list(params: ServiceListParams = {}): Promise<ListResult<Service>> {
        return fetchList<Service>(buildUrl('/api/services', params));
    },

    async show(slug: string): Promise<Service> {
        const response = await fetchJson<ApiResponse<Service>>(`/api/services/${encodeURIComponent(slug)}`);

        return response.data;
    },

    async listCategories(): Promise<ServiceCategory[]> {
        const response = await fetchJson<ApiResponse<ServiceCategory[]>>('/api/service-categories');

        return response.data;
    },
};
