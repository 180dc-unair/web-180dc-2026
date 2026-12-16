import { useEffect, useRef, useState, type RefObject } from 'react';
import { resolveCssColor } from '@/lib/css-color';
import type { GlobeScene, GlobeSceneOptions } from '@/lib/three/globe-scene';
import { cn } from '@/lib/utils';

type Globe3DProps = {
    className?: string;
    /** Menerima pengendali bola setelah siap (mis. untuk `focus()` dari GSAP); `null` saat dibongkar. */
    controllerRef?: RefObject<GlobeScene | null>;
    /** Putar bola mengikuti scroll halaman (180°). Matikan bila bola diarahkan lewat `focus()`. */
    followScroll?: boolean;
    placement?: GlobeSceneOptions;
};

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

const MIN_WIDTH = 768;

/**
 * Bola dunia 3D dekoratif. Three.js dimuat malas (setelah idle) dan hanya pada perangkat yang layak:
 * bukan layar kecil, bukan mode hemat data, dan pengguna tidak meminta reduced motion.
 * Render berhenti saat kanvas di luar layar atau tab tersembunyi. Bila WebGL gagal, kanvas
 * tetap transparan dan ornamen 2D di belakangnya menjadi tampilan cadangan.
 */
export function Globe3D({ className, controllerRef, followScroll = true, placement }: Globe3DProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [ready, setReady] = useState(false);
    const offsetX = placement?.offsetX;
    const offsetY = placement?.offsetY;
    const scale = placement?.scale;

    useEffect(() => {
        const canvas = canvasRef.current;

        if (
            !canvas ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            window.innerWidth < MIN_WIDTH ||
            (navigator as NavigatorWithConnection).connection?.saveData
        ) {
            return;
        }

        let cancelled = false;
        let teardown = () => {};

        const start = async () => {
            try {
                const { createGlobeScene } = await import('@/lib/three/globe-scene');

                if (cancelled) {
                    return;
                }

                const scene = createGlobeScene(
                    canvas,
                    {
                        primary: resolveCssColor('--primary', '#72bb0e'),
                        accent: resolveCssColor('--foreground', '#4252c4'),
                        light: '#ffffff',
                    },
                    { offsetX, offsetY, scale },
                );

                let pending = 0;
                const updateScroll = () => {
                    pending = 0;
                    scene.setScroll(window.scrollY / (window.innerHeight * 1.1));
                };
                const onScroll = () => {
                    if (pending === 0) {
                        pending = window.requestAnimationFrame(updateScroll);
                    }
                };
                const onPointer = (event: PointerEvent) => {
                    scene.setPointer((event.clientX / window.innerWidth) * 2 - 1, -((event.clientY / window.innerHeight) * 2 - 1));
                };
                const onVisibility = () => scene.setVisible(!document.hidden && onScreen);

                let onScreen = false;
                const intersection = new IntersectionObserver(([entry]) => {
                    onScreen = entry.isIntersecting;
                    scene.setVisible(onScreen && !document.hidden);
                });
                const resizing = new ResizeObserver(() => scene.resize());

                intersection.observe(canvas);
                resizing.observe(canvas);

                if (followScroll) {
                    window.addEventListener('scroll', onScroll, { passive: true });
                    updateScroll();
                }

                window.addEventListener('pointermove', onPointer, { passive: true });
                document.addEventListener('visibilitychange', onVisibility);

                if (controllerRef) {
                    controllerRef.current = scene;
                }

                setReady(true);

                teardown = () => {
                    window.cancelAnimationFrame(pending);
                    intersection.disconnect();
                    resizing.disconnect();
                    window.removeEventListener('scroll', onScroll);
                    window.removeEventListener('pointermove', onPointer);
                    document.removeEventListener('visibilitychange', onVisibility);

                    if (controllerRef) {
                        controllerRef.current = null;
                    }

                    scene.dispose();
                };
            } catch {
                // WebGL tidak tersedia atau gagal dibuat: ornamen 2D tetap menjadi tampilan.
            }
        };

        // Tunda sampai browser idle agar teks hero (LCP) tidak menunggu bundel three.js.
        let cancelSchedule: () => void;

        if (typeof window.requestIdleCallback === 'function') {
            const id = window.requestIdleCallback(() => void start(), { timeout: 1500 });
            cancelSchedule = () => window.cancelIdleCallback(id);
        } else {
            const id = window.setTimeout(() => void start(), 400);
            cancelSchedule = () => window.clearTimeout(id);
        }

        return () => {
            cancelled = true;
            cancelSchedule();
            teardown();
        };
    }, [controllerRef, followScroll, offsetX, offsetY, scale]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn('pointer-events-none transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0', className)}
        />
    );
}
