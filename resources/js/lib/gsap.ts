import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

/**
 * Satu-satunya tempat plugin GSAP didaftarkan. Semua efek mengimpor dari sini, jadi urutan
 * pendaftaran tidak bergantung pada modul mana yang dimuat lebih dulu.
 */
gsap.registerPlugin(ScrollTrigger, SplitText);

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION).matches;
}

let observing = false;

/**
 * Posisi ScrollTrigger dihitung sekali saat dibuat. Halaman ini mengisi konten dari API setelah mount
 * (daftar layanan, tim, event), sehingga tinggi dokumen berubah dan trigger di bawahnya jadi basi
 * (terukur: hingga 2.076 px di /about). Satu ResizeObserver pada <body> menghitung ulang semuanya
 * begitu tinggi berubah, dengan jeda singkat agar rentetan perubahan hanya memicu satu refresh.
 */
export function watchLayoutForScrollTriggers(): void {
    if (observing || typeof ResizeObserver === 'undefined') {
        return;
    }

    observing = true;
    let height = document.body.offsetHeight;
    let timer = 0;

    new ResizeObserver(() => {
        const next = document.body.offsetHeight;

        if (Math.abs(next - height) < 2) {
            return;
        }

        height = next;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    }).observe(document.body);
}

if (typeof window !== 'undefined') {
    watchLayoutForScrollTriggers();
}

export { gsap, ScrollTrigger, SplitText };
