import { fetchJson, fetchList } from '@/lib/api';
import { buildUrl } from '@/lib/url';
import type { ApiResponse } from '@/types';
import type { Client, ListResult } from '@/types/public';

export const clientService = {
    async list(perPage: number): Promise<Client[]> {
        const response = await fetchJson<ApiResponse<Client[]>>(buildUrl('/api/clients', { per_page: perPage }));

        return response.data;
    },

    /** Daftar beserta total dari server, untuk penghitung statistik. */
    listWithMeta(perPage: number): Promise<ListResult<Client>> {
        return fetchList<Client>(buildUrl('/api/clients', { per_page: perPage }));
    },
};
