import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { cn } from '@/lib/utils';

type CircleImageProps = {
    src: string;
    alt: string;
    className?: string;
    /** `object-position` untuk memilih bagian foto yang tampil di dalam lingkaran. */
    focus?: string;
    /** Pembesaran dasar foto; nilai lebih besar menyorot detail. */
    zoom?: number;
    ring?: boolean;
};

/**
 * Foto berbingkai lingkaran seperti hero situs 180DC global. Lingkaran membuka dari titik tengah
 * saat terlihat (`clip-path`), dan fotonya bergeser pelan di dalam bingkai mengikuti scroll (parallax).
 * Hanya transform dan clip-path; dilewati pada reduced motion.
 */
export function CircleImage({ src, alt, className, focus = '50% 50%', zoom = 1.18, ring = true }: CircleImageProps) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const element = ref.current;

        if (!element || prefersReducedMotion()) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                element,
                { clipPath: 'circle(0% at 50% 50%)' },
                {
                    clipPath: 'circle(72% at 50% 50%)',
                    duration: 1.5,
                    ease: 'power3.inOut',
                    clearProps: 'clipPath',
                    scrollTrigger: { trigger: element, start: 'top 85%', once: true },
                },
            );

            gsap.fromTo(
                '[data-circle-photo]',
                { yPercent: -7, scale: zoom },
                { yPercent: 7, scale: zoom, ease: 'none', scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: true } },
            );
        }, element);

        return () => context.revert();
    }, [zoom]);

    return (
        <div ref={ref} className={cn('relative aspect-square overflow-hidden rounded-full bg-muted shadow-2xl', ring && 'ab ab--light [--ab-speed:9s]', className)}>
            <img
                data-circle-photo
                src={src}
                alt={alt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: focus, transform: `scale(${zoom})` }}
                className="absolute inset-0 size-full object-cover"
            />
        </div>
    );
}
