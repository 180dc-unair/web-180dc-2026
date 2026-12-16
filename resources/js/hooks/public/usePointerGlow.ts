import { useEffect, type RefObject } from 'react';

/**
 * Menyetel --mx/--my (px) pada elemen mengikuti pointer, dipakai `.glow-layer` untuk sorot radial.
 * Dilewati pada layar sentuh dan saat pengguna meminta reduced motion.
 */
export function usePointerGlow(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const element = ref.current;

        if (
            !element ||
            !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        let frame = 0;

        const onMove = (event: PointerEvent) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const rect = element.getBoundingClientRect();
                element.style.setProperty('--mx', `${event.clientX - rect.left}px`);
                element.style.setProperty('--my', `${event.clientY - rect.top}px`);
            });
        };

        element.addEventListener('pointermove', onMove, { passive: true });

        return () => {
            cancelAnimationFrame(frame);
            element.removeEventListener('pointermove', onMove);
        };
    }, [ref]);
}
