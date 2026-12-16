import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from '@/lib/gsap';

/**
 * Memunculkan anak langsung dari `scope` secara bertahap setiap `trigger` berubah (mis. daftar hasil
 * filter). Hanya opacity dan transform, `clearProps` melepas style inline sesudahnya, dan dilewati
 * saat pengguna meminta reduced motion. Konten tidak pernah tertahan menunggu animasi.
 */
export function useStaggerIn(scope: RefObject<HTMLElement | null>, trigger: string) {
    useLayoutEffect(() => {
        const root = scope.current;

        if (!root || trigger === '' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                Array.from(root.children),
                { opacity: 0, y: 14 },
                { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.06, clearProps: 'opacity,transform' },
            );
        }, root);

        return () => context.revert();
    }, [scope, trigger]);
}
