import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from '@/lib/gsap';

export function useReveal(scope: RefObject<HTMLElement | null>, selector = '[data-reveal]') {
    useLayoutEffect(() => {
        // Seksi yang isinya baru tiba dari API tidak punya target saat mount; tanpa guard GSAP memberi peringatan.
        if (!scope.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !scope.current.querySelector(selector)) {
            return;
        }

        const context = gsap.context(() => {
            // fromTo dengan nilai akhir eksplisit: `from` membaca transform saat ini sebagai tujuan, dan pada elemen
            // ber-`transition-transform` nilai itu bisa tertangkap di tengah transisi CSS sehingga kartu berhenti
            // di ketinggian berbeda-beda. clearProps menyerahkan transform kembali ke CSS (mis. hover lift).
            gsap.fromTo(
                selector,
                { opacity: 0, y: 24 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 0.7,
                    ease: 'power3.out',
                    stagger: 0.12,
                    clearProps: 'opacity,transform',
                    scrollTrigger: { trigger: scope.current, start: 'top 80%', once: true },
                },
            );
        }, scope);

        return () => context.revert();
    }, [scope, selector]);
}