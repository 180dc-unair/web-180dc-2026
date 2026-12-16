import { useLayoutEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';

type StatValueProps = {
    value: string;
    className?: string;
};

/**
 * Menghitung naik dari 0 saat terlihat. Nilai penuh selalu tersedia untuk pembaca layar
 * lewat teks tersembunyi, dan nilai akhir dipulihkan bila animasi dibatalkan.
 */
export function StatValue({ value, className }: StatValueProps) {
    const ref = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const element = ref.current;
        const match = /^(\d[\d,]*)(.*)$/.exec(value);

        if (!element || !match || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const target = Number(match[1].replace(/,/g, ''));
        const suffix = match[2];
        // Angka asal yang memakai pemisah ribuan ("7,800+") tetap diformat selama menghitung.
        const format = (current: number) => (match[1].includes(',') ? Math.round(current).toLocaleString('en-US') : String(Math.round(current)));
        const counter = { current: 0 };
        element.textContent = `${format(0)}${suffix}`;

        const tween = gsap.to(counter, {
            current: target,
            duration: 1.4,
            ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 98%', once: true },
            onUpdate: () => {
                element.textContent = `${format(counter.current)}${suffix}`;
            },
        });

        return () => {
            tween.scrollTrigger?.kill();
            tween.kill();
            element.textContent = value;
        };
    }, [value]);

    return (
        <p className={className ?? 'text-4xl font-extrabold lg:text-5xl'}>
            <span className="sr-only">{value}</span>
            <span ref={ref} aria-hidden="true">
                {value}
            </span>
        </p>
    );
}
