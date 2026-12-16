import { useEffect, type RefObject } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';

type TiltOptions = {
    /** Sudut maksimum (derajat) di tepi elemen. */
    max?: number;
    /** Jarak angkat (px) saat pointer di atas elemen. */
    lift?: number;
    enabled?: boolean;
};

/**
 * Memiringkan elemen secara 3D mengikuti pointer dan mengangkatnya sedikit (GSAP quickTo, hanya
 * transform). Dilewati pada layar sentuh dan reduced motion; style inline dilepas saat dibongkar.
 */
export function useTilt(ref: RefObject<HTMLElement | null>, { max = 6, lift = 6, enabled = true }: TiltOptions = {}) {
    useEffect(() => {
        const element = ref.current;

        if (!enabled || !element || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) {
            return;
        }

        gsap.set(element, { transformPerspective: 900, transformOrigin: '50% 50%' });

        const rotateX = gsap.quickTo(element, 'rotationX', { duration: 0.55, ease: 'power3.out' });
        const rotateY = gsap.quickTo(element, 'rotationY', { duration: 0.55, ease: 'power3.out' });
        const moveY = gsap.quickTo(element, 'y', { duration: 0.45, ease: 'power3.out' });

        const onMove = (event: PointerEvent) => {
            const rect = element.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;

            rotateY(x * max * 2);
            rotateX(-y * max * 2);
            moveY(-lift);
        };

        const onLeave = () => {
            rotateX(0);
            rotateY(0);
            moveY(0);
        };

        element.addEventListener('pointermove', onMove, { passive: true });
        element.addEventListener('pointerleave', onLeave);

        return () => {
            element.removeEventListener('pointermove', onMove);
            element.removeEventListener('pointerleave', onLeave);
            gsap.killTweensOf(element);
            gsap.set(element, { clearProps: 'transform' });
        };
    }, [ref, max, lift, enabled]);
}
