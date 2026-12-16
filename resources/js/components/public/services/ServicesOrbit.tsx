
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

type NavigatorWithConnection = Navigator & {
    connection?: {
        saveData?: boolean;
    };
};

type IdleWindow = Window & {
    requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
    ) => number;
    cancelIdleCallback?: (id: number) => void;
};

const MIN_WIDTH = 768;
const MAX_SATELLITES = 4;

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

export function ServicesOrbit({
    total,
    pending,
    categories,
    onPick,
}: ServicesOrbitProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const sceneRef = useRef<OrbitScene | null>(null);
    const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const [ready, setReady] = useState(false);

    const satellites = categories.slice(0, MAX_SATELLITES);
    const count = satellites.length;

    useEffect(() => {
        setReady(false);

        const root = rootRef.current;
        const canvas = canvasRef.current;

        const connection = (
            navigator as NavigatorWithConnection
        ).connection;

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;

        if (
            !root ||
            !canvas ||
            count === 0 ||
            window.innerWidth < MIN_WIDTH ||
            reducedMotion ||
            connection?.saveData
        ) {
            return;
        }

        let cancelled = false;
        let isOnScreen = false;

        let scene: OrbitScene | null = null;

        let intersectionObserver: IntersectionObserver | null = null;
        let resizeObserver: ResizeObserver | null = null;

        let onPointerMove: ((event: PointerEvent) => void) | null = null;
        let onVisibilityChange: (() => void) | null = null;
        let onResize: (() => void) | null = null;

        let cancelSchedule = () => {};

        const detach = () => {
            intersectionObserver?.disconnect();
            resizeObserver?.disconnect();

            if (onPointerMove) {
                window.removeEventListener(
                    "pointermove",
                    onPointerMove,
                );
            }

            if (onVisibilityChange) {
                document.removeEventListener(
                    "visibilitychange",
                    onVisibilityChange,
                );
            }

            if (onResize) {
                window.removeEventListener(
                    "resize",
                    onResize,
                );
            }

            if (sceneRef.current === scene) {
                sceneRef.current = null;
            }

            scene?.dispose();
            scene = null;
        };

        const start = async () => {
            try {
                const { createOrbitScene } = await import(
                    "@/lib/three/orbit-scene"
                );

                if (cancelled) return;

                scene = createOrbitScene(
                    canvas,
                    {
                        light: "#EAF1FF",
                        accent: resolveCssColor(
                            "--primary",
                            "#7897FF",
                        ),
                    },
                    count,
                );

                sceneRef.current = scene;

                scene.onProject((points) => {
                    const width = canvas.clientWidth;
                    const height = canvas.clientHeight;

                    points.forEach((point, index) => {
                        const chip = chipRefs.current[index];

                        if (!chip) return;

                        const scale =
                            0.9 + point.depth * 0.15;

                        const opacity =
                            0.55 + point.depth * 0.45;

                        const visible =
                            point.x > -100 &&
                            point.x < width + 40 &&
                            point.y > -40 &&
                            point.y < height + 40;

                        chip.style.transform =
                            `translate3d(${point.x}px, ${point.y}px, 0) ` +
                            `translate(16px, -50%) scale(${scale})`;

                        chip.style.opacity = visible
                            ? String(opacity)
                            : "0";

                        chip.style.zIndex = String(
                            10 + Math.round(point.depth * 20),
                        );
                    });
                });

                onPointerMove = (event: PointerEvent) => {
                    if (!scene) return;

                    const rect = canvas.getBoundingClientRect();

                    const inside =
                        event.clientX >= rect.left &&
                        event.clientX <= rect.right &&
                        event.clientY >= rect.top &&
                        event.clientY <= rect.bottom;

                    if (!inside) {
                        scene.setPointer(0, 0);
                        return;
                    }

                    const x =
                        ((event.clientX - rect.left) /
                            rect.width) *
                            2 -
                        1;

                    const y =
                        -(
                            ((event.clientY - rect.top) /
                                rect.height) *
                                2 -
                            1
                        );

                    scene.setPointer(
                        clamp(x, -1, 1),
                        clamp(y, -1, 1),
                    );
                };

                onVisibilityChange = () => {
                    scene?.setVisible(
                        isOnScreen && !document.hidden,
                    );
                };

                onResize = () => {
                    scene?.resize();
                };

                if (typeof IntersectionObserver !== "undefined") {
                    intersectionObserver = new IntersectionObserver(
                        ([entry]) => {
                            isOnScreen = entry.isIntersecting;

                            scene?.setVisible(
                                isOnScreen && !document.hidden,
                            );
                        },
                        {
                            threshold: 0.05,
                        },
                    );

                    intersectionObserver.observe(root);
                } else {
                    const rect = root.getBoundingClientRect();

                    isOnScreen =
                        rect.bottom > 0 &&
                        rect.top < window.innerHeight;

                    scene.setVisible(
                        isOnScreen && !document.hidden,
                    );
                }

                if (typeof ResizeObserver !== "undefined") {
                    resizeObserver = new ResizeObserver(() => {
                        scene?.resize();
                    });

                    resizeObserver.observe(root);
                } else {
                    window.addEventListener(
                        "resize",
                        onResize,
                        { passive: true },
                    );
                }

                window.addEventListener(
                    "pointermove",
                    onPointerMove,
                    { passive: true },
                );

                document.addEventListener(
                    "visibilitychange",
                    onVisibilityChange,
                );

                scene.resize();

                setReady(true);
            } catch {
                detach();

                if (!cancelled) {
                    setReady(false);
                }
            }
        };

        const idleWindow = window as IdleWindow;

        if (typeof idleWindow.requestIdleCallback === "function") {
            const id = idleWindow.requestIdleCallback(
                () => void start(),
                {
                    timeout: 1200,
                },
            );

            cancelSchedule = () => {
                idleWindow.cancelIdleCallback?.(id);
            };
        } else {
            const id = window.setTimeout(
                () => void start(),
                250,
            );

            cancelSchedule = () => {
                window.clearTimeout(id);
            };
        }

        return () => {
            cancelled = true;
            cancelSchedule();
            detach();
        };
    }, [count]);

    const engage = (index: number | null) => {
        sceneRef.current?.setHighlight(index);
        sceneRef.current?.setPaused(index !== null);
    };

    const hideOverview =
        ready && categories.length <= MAX_SATELLITES;

    return (
        <section className="relative isolate w-full">
            <div
                ref={rootRef}
                className="relative min-h-[34rem] md:min-h-[40rem]"
            >
                <div
                    className={cn(
                        "relative z-10 md:flex md:min-h-[40rem] md:items-center md:justify-center",
                        hideOverview && "md:invisible md:pointer-events-none",
                    )}
                >
                    <ServicesOverview
                        total={total}
                        pending={pending}
                        categories={categories}
                        onPick={onPick}
                    />
                </div>

                <div
                    className={cn(
                        "pointer-events-none absolute inset-0 z-0 hidden",
                        "overflow-hidden rounded-[2rem] border",
                        "border-white/[0.09] bg-[#06142E]",
                        "shadow-[0_30px_100px_rgba(3,12,30,0.35)]",
                        "transition-opacity duration-1000 ease-out",
                        "md:block",
                        ready ? "opacity-100" : "opacity-0",
                    )}
                >
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(75,111,230,0.24)_0%,rgba(6,20,46,0.05)_48%,transparent_78%)]" />

                    <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.045)_0%,transparent_42%,rgba(242,190,101,0.045)_100%)]" />

                    <div className="absolute inset-0 bg-[linear-gradient(rgba(161,186,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(161,186,255,0.035)_1px,transparent_1px)] bg-[size:54px_54px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />

                    <div className="absolute -left-40 -top-40 size-[28rem] rounded-full bg-blue-500/[0.09] blur-[110px]" />

                    <div className="absolute -bottom-48 -right-32 size-[34rem] rounded-full bg-amber-400/[0.07] blur-[130px]" />

                    <div className="absolute left-1/2 top-1/2 size-[35rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.035]" />

                    <div className="absolute left-1/2 top-1/2 size-[27rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/[0.045]" />

                    <div className="absolute left-1/2 top-1/2 size-[19rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />

                    <canvas
                        ref={canvasRef}
                        aria-hidden="true"
                        className="absolute inset-0 size-full"
                    />

                    <div className="absolute left-7 top-7 z-20 flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.055] px-4 py-2.5 shadow-lg shadow-black/10 backdrop-blur-xl">
                        <span className="relative flex size-2">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#F2BE65] opacity-50" />
                            <span className="relative inline-flex size-2 rounded-full bg-[#F2BE65]" />
                        </span>

                        <span className="text-[10px] font-bold tracking-[0.2em] text-white/80">
                            180DC UNAIR
                        </span>

                        <span className="h-3 w-px bg-white/20" />

                        <span className="text-[9px] font-semibold tracking-[0.16em] text-[#F2BE65]">
                            SURABAYA
                        </span>
                    </div>

                    <div className="absolute right-7 top-7 z-20 hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-xl lg:flex">
                        <span className="text-[9px] font-semibold tracking-[0.18em] text-white/45">
                            STUDENT-LED
                        </span>

                        <span className="size-1 rounded-full bg-white/25" />

                        <span className="text-[9px] font-semibold tracking-[0.18em] text-white/75">
                            GLOBAL IMPACT
                        </span>
                    </div>

                    <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 flex size-[10.5rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center">
                        <div className="absolute inset-0 rounded-full bg-blue-500/15 blur-3xl" />

                        <div className="absolute inset-1 rounded-full border border-white/[0.13] bg-[#091B3A]/65 shadow-[0_0_70px_rgba(79,119,244,0.18)] backdrop-blur-md" />

                        <div className="absolute inset-3 rounded-full border border-dashed border-[#F2BE65]/30" />

                        <div className="absolute inset-5 rounded-full border border-white/[0.08]" />

                        <span className="relative text-[3.4rem] font-black leading-none tracking-[-0.1em] text-white drop-shadow-[0_0_22px_rgba(130,165,255,0.7)]">
                            180°
                        </span>

                        <span className="relative mt-2 text-[9px] font-bold tracking-[0.3em] text-[#F2BE65]">
                            DEGREES
                        </span>

                        <span className="relative mt-1 text-[8px] font-semibold tracking-[0.21em] text-white/55">
                            CONSULTING
                        </span>
                    </div>

                    <div className="absolute left-8 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-4 xl:flex">
                        <div>
                            <span className="text-[8px] font-bold tracking-[0.24em] text-white/30">
                                OUR APPROACH
                            </span>
                        </div>

                        {[
                            ["01", "DISCOVER"],
                            ["02", "STRATEGIZE"],
                            ["03", "DELIVER"],
                        ].map(([number, label]) => (
                            <div
                                key={number}
                                className="flex items-center gap-3"
                            >
                                <span className="text-[9px] font-bold tabular-nums text-[#F2BE65]/70">
                                    {number}
                                </span>

                                <span className="text-[9px] font-semibold tracking-[0.15em] text-white/45">
                                    {label}
                                </span>
                            </div>
                        ))}
                    </div>

                    <ul
                        aria-label="Consulting service categories"
                        className={cn(
                            "absolute inset-0 z-30",
                            ready ? "visible" : "invisible",
                        )}
                    >
                        {satellites.map((category, index) => {
                            const Icon = category.icon;

                            return (
                                <li
                                    key={category.value}
                                    className="absolute inset-0"
                                >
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
                                        style={{
                                            opacity: 0,
                                            transform: "translate3d(0,0,0)",
                                        }}
                                        className={cn(
                                            "pointer-events-auto absolute left-0 top-0",
                                            "flex items-center gap-2.5",
                                            "rounded-2xl border border-white/[0.16]",
                                            "bg-[#10264B]/85 px-4 py-3",
                                            "text-left text-[12px] font-semibold text-white",
                                            "shadow-[0_12px_35px_rgba(0,0,0,0.28)]",
                                            "backdrop-blur-2xl",
                                            "transition-[background-color,border-color,color,box-shadow]",
                                            "duration-300 ease-out",
                                            "hover:border-[#F2BE65]/70",
                                            "hover:bg-[#F2BE65] hover:text-[#07152F]",
                                            "hover:shadow-[0_0_35px_rgba(242,190,101,0.28)]",
                                            "focus-visible:outline-none",
                                            "focus-visible:ring-2 focus-visible:ring-[#F2BE65]",
                                            "focus-visible:ring-offset-2",
                                            "focus-visible:ring-offset-[#07152F]",
                                            "will-change-transform",
                                        )}
                                    >
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08]">
                                            {Icon && (
                                                <Icon
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </span>

                                        <span className="flex flex-col gap-1">
                                            <span className="whitespace-nowrap">
                                                {category.label}
                                            </span>

                                            <span className="text-[9px] font-medium tracking-[0.1em] opacity-55">
                                                EXPLORE SERVICES
                                            </span>
                                        </span>

                                        <span className="ml-1 flex size-6 items-center justify-center rounded-full bg-white/[0.1] text-[10px] tabular-nums opacity-90">
                                            {category.count ?? 0}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-4 rounded-2xl border border-white/[0.12] bg-[#0B1D3D]/85 px-5 py-3.5 shadow-[0_16px_50px_rgba(0,0,0,0.25)] backdrop-blur-2xl">
                        <div className="flex size-10 items-center justify-center rounded-xl border border-[#F2BE65]/20 bg-[#F2BE65]/[0.09]">
                            <span className="text-lg text-[#F2BE65]">
                                ↗
                            </span>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="flex flex-col">
                                <span className="text-[8px] font-bold tracking-[0.2em] text-white/45">
                                    OUR ECOSYSTEM
                                </span>

                                <div className="mt-1 flex items-baseline gap-2">
                                    {pending ? (
                                        <Skeleton className="h-7 w-12 bg-white/20" />
                                    ) : (
                                        <StatValue
                                            value={
                                                total === null
                                                    ? "–"
                                                    : String(total)
                                            }
                                            className="text-2xl font-black leading-none tracking-tight text-white"
                                        />
                                    )}

                                    <span className="text-[10px] font-semibold tracking-[0.1em] text-white/65">
                                        CONSULTING SERVICES
                                    </span>
                                </div>
                            </div>
                        </div>

                        <span className="hidden h-8 w-px bg-white/15 sm:block" />

                        <div className="hidden flex-col sm:flex">
                            <span className="text-[8px] font-bold tracking-[0.18em] text-[#F2BE65]">
                                STRATEGY
                            </span>

                            <span className="mt-1 text-[8px] font-semibold tracking-[0.12em] text-white/45">
                                INSIGHT · IMPACT
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-8 right-8 z-20 hidden items-center gap-2 lg:flex">
                        <span className="size-1.5 rounded-full bg-[#F2BE65] shadow-[0_0_10px_#F2BE65]" />

                        <span className="text-[8px] font-semibold tracking-[0.22em] text-white/35">
                            MOVE YOUR CURSOR TO EXPLORE
                        </span>
                    </div>

                    <div className="absolute bottom-8 left-8 z-20 hidden items-center gap-2 lg:flex">
                        <span className="text-[8px] font-semibold tracking-[0.18em] text-white/30">
                            INTERACTIVE 3D EXPERIENCE
                        </span>
                    </div>

                    <div className="absolute left-0 top-0 h-16 w-16 border-l border-t border-[#F2BE65]/30" />
                    <div className="absolute right-0 top-0 h-16 w-16 border-r border-t border-[#F2BE65]/30" />
                    <div className="absolute bottom-0 left-0 h-16 w-16 border-b border-l border-[#F2BE65]/30" />
                    <div className="absolute bottom-0 right-0 h-16 w-16 border-b border-r border-[#F2BE65]/30" />
                </div>
            </div>
        </section>
    );
}
