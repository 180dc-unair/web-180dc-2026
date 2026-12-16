import { useLayoutEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsap';

const LOOP_SECONDS = 42;
const HOVER_TIME_SCALE = 0.18;
const MAX_BOOST = 5;

/**
 * Carousel tanpa henti dengan beberapa baris (`[data-marquee-row]`, arah dari `data-direction`).
 * Bereaksi pada pengguna: melambat saat kursor di atasnya, dan mempercepat serta memiringkan baris
 * mengikuti kecepatan scroll. Dijeda saat di luar layar; dilewati sepenuhnya pada reduced motion.
 * Hanya transform yang dianimasikan; tiap baris harus berisi isi yang digandakan dua kali.
 * `rowCount` menjalankan ulang efek saat baris muncul (data dimuat belakangan).
 */
export function useLoopMarquee(scope: RefObject<HTMLElement | null>, rowCount: number) {
    useLayoutEffect(() => {
        const root = scope.current;

        if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const context = gsap.context(() => {
            const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-marquee-row]'));

            // Baris baru ada setelah data tiba; tanpa baris tidak ada yang dianimasikan.
            if (rows.length === 0) {
                return;
            }

            const tweens = rows.map((row) => {
                const direction = Number(row.dataset.direction ?? -1);

                return gsap.fromTo(
                    row,
                    { xPercent: direction < 0 ? 0 : -50 },
                    { xPercent: direction < 0 ? -50 : 0, duration: LOOP_SECONDS, ease: 'none', repeat: -1 },
                );
            });

            let velocity = 0;
            let hovering = false;

            const trigger = ScrollTrigger.create({
                trigger: root,
                start: 'top bottom',
                end: 'bottom top',
                onUpdate: (self) => {
                    velocity = self.getVelocity();
                },
                onToggle: (self) => tweens.forEach((tween) => (self.isActive ? tween.resume() : tween.pause())),
            });

            const tick = () => {
                const boost = Math.min(Math.abs(velocity) / 450, MAX_BOOST);
                const target = (hovering ? HOVER_TIME_SCALE : 1) + boost;

                tweens.forEach((tween) => tween.timeScale(tween.timeScale() + (target - tween.timeScale()) * 0.08));
                gsap.set(rows, { skewX: gsap.utils.clamp(-9, 9, velocity / -260) });
                velocity *= 0.92;
            };

            const enter = () => {
                hovering = true;
            };
            const leave = () => {
                hovering = false;
            };

            gsap.ticker.add(tick);
            root.addEventListener('pointerenter', enter);
            root.addEventListener('pointerleave', leave);

            return () => {
                gsap.ticker.remove(tick);
                root.removeEventListener('pointerenter', enter);
                root.removeEventListener('pointerleave', leave);
                trigger.kill();
            };
        }, root);

        return () => context.revert();
    }, [scope, rowCount]);
}
