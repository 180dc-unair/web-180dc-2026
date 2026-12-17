export const SITE_NAME = '180DC UNAIR';

/**
 * Judul halaman lengkap tanpa menduplikasi nama brand.
 * Dipakai oleh title callback Inertia dan metadata Open Graph.
 */
export function formatPageTitle(title: string): string {
    const trimmed = title.trim();

    if (trimmed === '') {
        return SITE_NAME;
    }

    return trimmed.toLowerCase().includes('180dc') ? trimmed : `${trimmed} | ${SITE_NAME}`;
}
