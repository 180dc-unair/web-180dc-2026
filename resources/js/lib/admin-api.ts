import { ApiError } from '@/lib/api-error';
import type { ApiEnvelope, MediaAsset, MediaPurpose } from '@/types/admin';

export { ApiError };

function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

type RawPayload<E> = (Partial<E> & { errors?: Record<string, string[]> }) | null;

/**
 * Menjalankan request admin dan mengembalikan payload JSON utuh (envelope), termasuk `meta`.
 * Mengembalikan `undefined` untuk 204.
 */
async function adminRequestRaw<E>(url: string, options: RequestInit = {}): Promise<RawPayload<E> | undefined> {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    if (options.method && options.method !== 'GET') {
        headers.set('X-CSRF-TOKEN', csrfToken());
    }

    const response = await fetch(url, {
        ...options,
        credentials: 'same-origin',
        headers,
    });

    if (response.status === 204) {
        return undefined;
    }

    const payload = (await response.json().catch(() => null)) as (RawPayload<E> & { message?: string }) | null;

    if (!response.ok) {
        throw new ApiError(
            payload?.message ?? 'Permintaan tidak dapat diproses.',
            response.status,
            payload?.errors,
        );
    }

    return payload;
}

export async function adminRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
    const payload = await adminRequestRaw<ApiEnvelope<T>>(url, options);

    if (payload === undefined) {
        return undefined as T;
    }

    return ((payload as Partial<ApiEnvelope<T>> | null)?.data ?? payload) as T;
}

export type AdminListMeta = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
};

export type AdminList<T> = {
    items: T[];
    meta: AdminListMeta;
};

/**
 * Endpoint daftar backend membalas `{ data: [...], meta: {...} }`. `adminRequest` hanya
 * mengembalikan `data`, sehingga `meta` (pagination) hilang; fungsi ini mempertahankannya.
 */
export async function getAdminList<T>(url: string): Promise<AdminList<T>> {
    const payload = await adminRequestRaw<{ data: T[]; meta: AdminListMeta }>(url);
    const items = Array.isArray(payload?.data) ? payload.data : [];

    return {
        items,
        meta: payload?.meta ?? { current_page: 1, last_page: 1, per_page: items.length, total: items.length },
    };
}

export function getAdminData<T>(url: string): Promise<T> {
    return adminRequest<T>(url);
}

export function sendAdminData<T>(
    url: string,
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    data?: unknown,
): Promise<T> {
    return adminRequest<T>(url, {
        method,
        body: data === undefined ? undefined : JSON.stringify(data),
    });
}

export function uploadAdminMedia(file: File, purpose: MediaPurpose): Promise<MediaAsset> {
    const data = new FormData();
    data.append('file', file);
    data.append('purpose', purpose);

    return adminRequest<MediaAsset>('/api/admin/media', {
        method: 'POST',
        body: data,
    });
}
