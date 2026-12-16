import { useEffect, useRef, useState } from "react";
import { StatValue } from "@/components/public/landing/StatValue";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCssColor } from "@/lib/css-color";
import type { OrbitScene } from "@/lib/three/orbit-scene";
import { cn } from "@/lib/utils";
import type { CategoryTab } from "./CategoryTabs";
import { ServicesOverview } from "./ServicesOverview";

type ServicesOrbitProps = {
    total: number | null;
    pending: boolean;
    categories: CategoryTab[];
    onPick: (value: string) => void;
};

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

const MIN_WIDTH = 768;
const MAX_SATELLITES = 4;

/**
 * Pemilih kategori layanan berbentuk orbit 3D (Three.js): tiap kategori adalah satelit, dan label-nya
 * adalah tombol HTML sungguhan yang mengikuti posisinya, jadi tetap bisa difokus dan dibaca pembaca
 * layar. Kartu kaca `ServicesOverview` menjadi cadangan pada layar kecil, reduced motion, mode hemat
 * data, atau bila WebGL gagal. Kanvas berhenti menggambar saat di luar layar atau tab tersembunyi.
 */
export function ServicesOrbit({ total, pending, categories, onPick }: ServicesOrbitProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sceneRef = useRef<OrbitScene | null>(null);
    const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [ready, setReady] = useState(false);

    const satellites = categories.slice(0, MAX_SATELLITES);
    const count = satellites.length;

    useEffect(() => {
        const canvas = canvasRef.current;

        if (
            count === 0 ||
            !canvas ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
            window.innerWidth < MIN_WIDTH ||
            (navigator as NavigatorWithConnection).connection?.saveData
        ) {
            return;
        }

        let cancelled = false;
        let teardown = () => {};

        const start = async () => {
            try {
                const { createOrbitScene } = await import("@/lib/three/orbit-scene");

                if (cancelled) {
                    return;
                }

                const scene = createOrbitScene(
                    canvas,
                    { light: "#ffffff", accent: resolveCssColor("--foreground", "#4252c4") },
                    count,
                );
                sceneRef.current = scene;

                scene.onProject((points) => {
                    points.forEach((point, index) => {
                        const chip = chipRefs.current[index];

                        if (!chip) {
                            return;
                        }

                        chip.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(16px, -50%) scale(${0.88 + point.depth * 0.18})`;
                        chip.style.opacity = String(0.6 + point.depth * 0.4);
                        chip.style.zIndex = String(2 + Math.round(point.depth * 10));
                    });
                });

                const onPointer = (event: PointerEvent) => {
                    scene.setPointer(
                        (event.clientX / window.innerWidth) * 2 - 1,
                        -((event.clientY / window.innerHeight) * 2 - 1),
                    );
                };

                let onScreen = false;
                const onVisibility = () => scene.setVisible(!document.hidden && onScreen);
                const intersection = new IntersectionObserver(([entry]) => {
                    onScreen = entry.isIntersecting;
                    scene.setVisible(onScreen && !document.hidden);
                });
                const resizing = new ResizeObserver(() => scene.resize());

                intersection.observe(canvas);
                resizing.observe(canvas);
                window.addEventListener("pointermove", onPointer, { passive: true });
                document.addEventListener("visibilitychange", onVisibility);
                setReady(true);

                teardown = () => {
                    intersection.disconnect();
                    resizing.disconnect();
                    window.removeEventListener("pointermove", onPointer);
                    document.removeEventListener("visibilitychange", onVisibility);
                    sceneRef.current = null;
                    scene.dispose();
                    setReady(false);
                };
            } catch {
                // WebGL tidak tersedia: kartu kaca tetap menjadi tampilan.
            }
        };

        let cancelSchedule: () => void;

        if (typeof window.requestIdleCallback === "function") {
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
    }, [count]);

    const engage = (index: number | null) => {
        sceneRef.current?.setHighlight(index);
        sceneRef.current?.setPaused(index !== null);
    };

    return (
        <div className="relative md:h-[33rem]">
            <div className={cn("md:absolute md:inset-x-0 md:top-1/2 md:-translate-y-1/2", ready && "md:invisible")}>
                <ServicesOverview
                    total={total}
                    pending={pending}
                    categories={categories}
                    onPick={onPick}
                />
            </div>

            <div className="pointer-events-none absolute -inset-x-10 inset-y-0 hidden md:block">
                <canvas
                    ref={canvasRef}
                    aria-hidden="true"
                    className={cn(
                        "size-full transition-opacity duration-1000",
                        ready ? "opacity-100" : "opacity-0",
                    )}
                />

                <div
                    className={cn(
                        "absolute inset-x-0 bottom-1 flex items-end justify-center gap-2.5 text-white",
                        ready ? "visible" : "invisible",
                    )}
                >
                    {pending ? (
                        <Skeleton className="h-9 w-10 bg-white/25" />
                    ) : (
                        <StatValue
                            value={total === null ? "–" : String(total)}
                            className="text-4xl leading-none font-extrabold drop-shadow-md"
                        />
                    )}
                    <p className="pb-0.5 text-sm font-semibold text-white/90">consulting services</p>
                </div>

                <ul className={cn("absolute inset-0", ready ? "visible" : "invisible")}>
                    {satellites.map((category, index) => {
                        const Icon = category.icon;

                        return (
                            <li key={category.value} className="absolute inset-0">
                                <button
                                    ref={(node) => {
                                        chipRefs.current[index] = node;
                                    }}
                                    type="button"
                                    onClick={() => onPick(category.value)}
                                    onPointerEnter={() => engage(index)}
                                    onPointerLeave={() => engage(null)}
                                    onFocus={() => engage(index)}
                                    onBlur={() => engage(null)}
                                    aria-label={`${category.label}, ${category.count ?? 0} services`}
                                    className="pointer-events-auto absolute top-0 left-0 flex items-center gap-2 rounded-full border border-white/50 bg-white/25 px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap text-white shadow-lg backdrop-blur-md [text-shadow:0_1px_2px_rgb(0_0_0/0.25)] hover:[text-shadow:none] focus-visible:[text-shadow:none] outline-none will-change-transform hover:bg-white hover:text-primary focus-visible:bg-white focus-visible:text-primary focus-visible:ring-3 focus-visible:ring-white/60"
                                >
                                    {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
                                    {category.label}
                                    <span className="tabular-nums opacity-80">{category.count}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}
