import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { cn } from '@/lib/utils';

type WaveDividerProps = {
    /** Warna gelombang lewat `text-*`; samakan dengan latar seksi di bawahnya. */
    className?: string;
};

const FRONT = 'M0 96C240 28 480 28 720 82S1200 156 1440 96 1920 22 2160 72 2640 142 2880 84V160H0Z';
const BACK = 'M0 64C300 138 600 138 900 78S1500 10 1800 70 2400 142 2880 62V160H0Z';

/**
 * Tepi bergelombang organik di dasar seksi, terinspirasi bentuk gelombang pada situs 180DC global.
 * Taruh sebagai anak terakhir seksi (yang harus `relative`) dan warnai dengan warna seksi berikutnya.
 * Dua lapisan bergeser berlawanan arah mengikuti scroll (GSAP scrub); diam pada reduced motion.
 */
export function WaveDivider({ className }: WaveDividerProps) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const element = ref.current;

        if (!element || prefersReducedMotion()) {
            return;
        }

        const context = gsap.context(() => {
            const scrollTrigger = { trigger: element, start: 'top bottom', end: 'bottom top', scrub: 0.6 };

            gsap.fromTo('[data-wave=back]', { xPercent: 0 }, { xPercent: -14, ease: 'none', scrollTrigger });
            // Lapisan lebih lebar dari seksi; rentang geser tak pernah positif agar tepi kiri tidak terbuka
            gsap.fromTo('[data-wave=front]', { xPercent: -14 }, { xPercent: 0, ease: 'none', scrollTrigger });
        }, element);

        return () => context.revert();
    }, []);

    return (
        <div ref={ref} aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 -bottom-px h-12 overflow-hidden sm:h-20 lg:h-28', className)}>
            <svg data-wave="back" viewBox="0 0 2880 160" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-full w-[170%] fill-current opacity-40">
                <path d={BACK} />
            </svg>
            <svg data-wave="front" viewBox="0 0 2880 160" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[72%] w-[150%] fill-current">
                <path d={FRONT} />
            </svg>
        </div>
    );
}
