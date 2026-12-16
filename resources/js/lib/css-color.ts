/**
 * Mengubah nilai variabel CSS (termasuk `oklch(...)`) menjadi `rgb(r, g, b)` lewat kanvas 2D,
 * supaya pustaka yang hanya memahami warna sRGB (mis. three.js) memakai token palet yang sama.
 */
export function resolveCssColor(variable: string, fallback: string): string {
    try {
        const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext('2d', { willReadFrequently: true });

        if (!context || raw === '') {
            return fallback;
        }

        // Nilai tak valid dibiarkan oleh canvas; penanda #010203 membedakannya dari warna hitam asli.
        context.fillStyle = '#010203';
        context.fillStyle = raw;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;

        if (alpha === 0 || (red === 1 && green === 2 && blue === 3)) {
            return fallback;
        }

        return `rgb(${red}, ${green}, ${blue})`;
    } catch {
        return fallback;
    }
}
