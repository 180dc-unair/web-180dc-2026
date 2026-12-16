import { gsap, prefersReducedMotion } from '@/lib/gsap';

const NUMBER = /^(\d[\d,]*)(.*)$/;

/**
 * Menghitung naik dari 0 ke angka pada `value` ("7,800+", "35+") dan menulisnya ke `element`.
 * Pemisah ribuan dan akhiran dipertahankan. Pada reduced motion atau nilai non-numerik, langsung
 * menulis nilai akhir. Mengembalikan tween agar pemanggil bisa membatalkannya.
 */
export function countTo(element: HTMLElement, value: string, duration = 1.2): gsap.core.Tween | null {
    const match = NUMBER.exec(value);

    if (!match || prefersReducedMotion()) {
        element.textContent = value;

        return null;
    }

    const target = Number(match[1].replace(/,/g, ''));
    const suffix = match[2];
    const grouped = match[1].includes(',');
    const format = (current: number) => (grouped ? Math.round(current).toLocaleString('en-US') : String(Math.round(current)));
    const counter = { current: 0 };

    element.textContent = `${format(0)}${suffix}`;

    return gsap.to(counter, {
        current: target,
        duration,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: () => {
            element.textContent = `${format(counter.current)}${suffix}`;
        },
        onComplete: () => {
            element.textContent = value;
        },
    });
}
