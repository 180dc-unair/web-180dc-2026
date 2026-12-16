import { ApiError } from '@/lib/api-error';
import { clearAuth } from '@/lib/auth-storage';
import { store } from '@/store';
import { clearCredentials } from '@/store/authSlice';
import type { ApiResponse } from '@/types';

export type ApiEnvelope<T, M = unknown> = ApiResponse<T> & { meta?: M };

type RequestOptions = {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
    headers?: Record<string, string>;
};

type ErrorPayload = {
    message?: string;
    errors?: Record<string, string[]>;
} | null;

const NETWORK_ERROR_MESSAGE = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';

function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

function currentPath(): string {
    return `${window.location.pathname}${window.location.search}`;
}

/**
 * Sesi tidak berlaku lagi di server: bersihkan state lokal dan arahkan ke login
 * dengan membawa halaman asal supaya pengguna bisa melanjutkan.
 */
function handleExpiredSession(): void {
    clearAuth();
    store.dispatch(clearCredentials());

    if (!window.location.pathname.startsWith('/login')) {
        window.location.assign(`/login?redirect=${encodeURIComponent(currentPath())}`);
    }
}

function flattenErrors(errors: Record<string, string[]> | undefined): string | null {
    const messages = errors ? Object.values(errors).flat() : [];

    return messages.length > 0 ? messages.join(' ') : null;
}

/**
 * Request ke API yang membutuhkan identitas pelanggan (Bearer token Sanctum).
 * Aplikasi berjalan dalam mode `statefulApi`, sehingga mutasi dari origin yang
 * sama juga wajib membawa CSRF token.
 */
export async function apiRequest<T, M = unknown>(url: string, options: RequestOptions = {}): Promise<ApiEnvelope<T, M>> {
    const { method = 'GET', body, signal } = options;
    const headers = new Headers({ Accept: 'application/json', ...options.headers });
    const token = store.getState().auth.token;

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    if (method !== 'GET') {
        headers.set('X-CSRF-TOKEN', csrfToken());
    }

    let payload: BodyInit | undefined;

    if (body instanceof FormData) {
        payload = body;
    } else if (body !== undefined) {
        headers.set('Content-Type', 'application/json');
        payload = JSON.stringify(body);
    }

    let response: Response;

    try {
        response = await fetch(url, { method, headers, body: payload, signal, credentials: 'same-origin' });
    } catch (error) {
        if (signal?.aborted) {
            throw error;
        }

        throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
    }

    const data = (await response.json().catch(() => null)) as (ApiEnvelope<T, M> & ErrorPayload) | null;

    if (!response.ok) {
        if (response.status === 401 && token) {
            handleExpiredSession();
        }

        const message =
            response.status === 419
                ? 'Sesi halaman telah berakhir. Muat ulang halaman lalu coba lagi.'
                : response.status === 429
                  ? 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
                  : (flattenErrors(data?.errors) ?? data?.message ?? 'Permintaan tidak dapat diproses.');

        throw new ApiError(message, response.status, data?.errors);
    }

    if (data === null) {
        throw new ApiError('Respons server tidak dapat dibaca.', response.status);
    }

    return data;
}
