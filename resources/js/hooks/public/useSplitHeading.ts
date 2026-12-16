import { useLayoutEffect, type RefObject } from 'react';
import { gsap, prefersReducedMotion, SplitText } from '@/lib/gsap';

type SplitHeadingOptions = {
    /** Mulai saat judul masuk layar; matikan untuk judul hero yang langsung tampil. */
    onScroll?: boolean;
    delay?: number;
};

/**
 * Memecah judul menjadi kata (GSAP SplitText) lalu memunculkannya bertahap dari bawah.
 * `autoSplit` memecah ulang saat font selesai dimuat atau lebar berubah, dan animasi hanya diputar
 * sekali: pemecahan ulang sesudahnya meninggalkan kata dalam keadaan terlihat. Dilewati pada
 * reduced motion, sehingga teks tetap utuh dan terbaca.
 */
export function useSplitHeading(ref: RefObject<HTMLElement | null>, { onScroll = true, delay = 0 }: SplitHeadingOptions = {}) {
    useLayoutEffect(() => {
        const element = ref.current;

        if (!element || prefersReducedMotion()) {
            return;
        }

        const context = gsap.context(() => {
            let played = false;

            SplitText.create(element, {
                type: 'words',
                autoSplit: true,
                onSplit: (split) => {
                    if (played || split.words.length === 0) {
                        return;
                    }

                    return gsap.from(split.words, {
                        opacity: 0,
                        yPercent: 70,
                        duration: 0.9,
                        delay,
                        ease: 'power3.out',
                        stagger: 0.055,
                        onStart: () => {
                            played = true;
                        },
                        scrollTrigger: onScroll ? { trigger: element, start: 'top 88%', once: true } : undefined,
                    });
                },
            });
        }, element);

        return () => context.revert();
    }, [ref, onScroll, delay]);
}
