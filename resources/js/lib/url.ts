type QueryValue = string | number | boolean | null | undefined;

export function buildUrl(path: string, params: Record<string, QueryValue> = {}): string {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
        }
    });

    const queryString = query.toString();

    return queryString ? `${path}?${queryString}` : path;
}

/**
 * Hanya mengizinkan path relatif di situs ini. Menolak URL absolut, `//host`, dan
 * `/\host` agar parameter `redirect` tidak bisa dipakai sebagai open redirect.
 */
export function safeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
    if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
        return fallback;
    }

    return raw;
}
