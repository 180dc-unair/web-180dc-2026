import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type PointerEvent,
} from "react";
import { gsap } from "@/lib/gsap";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ProductCard } from "@/components/public/store/ProductCard";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/public";

const AUTOPLAY_MS = 5500;
const DRAG_THRESHOLD = 60;
const CLICK_SUPPRESS_PX = 8;
/** Lebih dari ini, titik-titik diganti penghitung agar baris kontrol muat di ponsel. */
const MAX_DOTS = 6;

/** 4 kartu di desktop, 2 di tablet, 1 di ponsel; slide bergeser sebanyak jumlah yang terlihat. */
function usePerView(): number {
    const read = () =>
        window.matchMedia("(min-width: 1024px)").matches
            ? 4
            : window.matchMedia("(min-width: 640px)").matches
              ? 2
              : 1;
    const [perView, setPerView] = useState(read);

    useEffect(() => {
        const queries = [
            window.matchMedia("(min-width: 1024px)"),
            window.matchMedia("(min-width: 640px)"),
        ];
        const update = () => setPerView(read());

        queries.forEach((query) => query.addEventListener("change", update));

        return () =>
            queries.forEach((query) =>
                query.removeEventListener("change", update),
            );
    }, []);

    return perView;
}

function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = useState(
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );

    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReduced(query.matches);

        query.addEventListener("change", update);

        return () => query.removeEventListener("change", update);
    }, []);

    return reduced;
}

function chunk<T>(items: T[], size: number): T[][] {
    const pages: T[][] = [];

    for (let index = 0; index < items.length; index += size) {
        pages.push(items.slice(index, index + size));
    }

    return pages;
}

type ProductCarouselProps = {
    products: Product[];
    label: string;
};

export function ProductCarousel({ products, label }: ProductCarouselProps) {
    const perView = usePerView();
    const reduced = usePrefersReducedMotion();
    const pages = useMemo(() => chunk(products, perView), [products, perView]);
    const [page, setPage] = useState(0);
    const [playing, setPlaying] = useState(true);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [onScreen, setOnScreen] = useState(true);
    const [tabVisible, setTabVisible] = useState(true);

    const regionRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const drag = useRef({ active: false, startX: 0, dx: 0, moved: false });
    const placed = useRef(false);

    const count = pages.length;
    const current = Math.min(page, count - 1);
    const hold = hovered || focused || !onScreen || !tabVisible;
    const autoplay = playing && !reduced && count > 1;

    const goTo = useCallback(
        (next: number) => setPage(((next % count) + count) % count),
        [count],
    );

    // Jumlah kartu per slide berubah: mulai dari slide pertama agar tidak ada posisi yatim.
    useLayoutEffect(() => {
        setPage(0);
        placed.current = false;
    }, [perView]);

    // Geser trek ke slide aktif; kartu pada slide yang masuk muncul bertahap.
    useLayoutEffect(() => {
        const track = trackRef.current;

        if (!track) {
            return;
        }

        if (!placed.current) {
            gsap.set(track, { xPercent: -100 * current, x: 0 });
            placed.current = true;

            return;
        }

        gsap.to(track, {
            xPercent: -100 * current,
            x: 0,
            duration: reduced ? 0 : 0.9,
            ease: "power3.inOut",
            overwrite: "auto",
        });

        if (!reduced) {
            const items =
                track.children[current]?.querySelectorAll("[data-slide-item]");

            if (items?.length) {
                gsap.fromTo(
                    items,
                    { y: 28, opacity: 0, scale: 0.94 },
                    {
                        y: 0,
                        opacity: 1,
                        scale: 1,
                        duration: 0.7,
                        stagger: 0.09,
                        delay: 0.25,
                        ease: "power3.out",
                        clearProps: "transform,opacity",
                    },
                );
            }
        }
    }, [current, reduced, perView]);

    useEffect(
        () => () =>
            void (trackRef.current && gsap.killTweensOf(trackRef.current)),
        [],
    );

    // Autoplay: berhenti saat dihover/difokus, di luar layar, tab tersembunyi, atau dijeda pengguna.
    useEffect(() => {
        if (!autoplay || hold) {
            return;
        }

        const timer = window.setTimeout(() => goTo(current + 1), AUTOPLAY_MS);

        return () => window.clearTimeout(timer);
    }, [autoplay, hold, current, goTo]);

    useEffect(() => {
        const region = regionRef.current;

        if (!region) {
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => setOnScreen(entry.isIntersecting),
            { threshold: 0.2 },
        );
        const onVisibility = () => setTabVisible(!document.hidden);

        observer.observe(region);
        document.addEventListener("visibilitychange", onVisibility);

        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        drag.current = {
            active: true,
            startX: event.clientX,
            dx: 0,
            moved: false,
        };
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const state = drag.current;

        if (!state.active || !trackRef.current) {
            return;
        }

        state.dx = event.clientX - state.startX;

        if (!state.moved && Math.abs(state.dx) > CLICK_SUPPRESS_PX) {
            state.moved = true;
            // Menangkap pointer hanya setelah benar-benar menggeser, supaya klik biasa pada kartu tetap sampai ke tautannya.
            event.currentTarget.setPointerCapture(event.pointerId);
        }

        if (state.moved) {
            gsap.set(trackRef.current, { x: state.dx });
        }
    };

    const endDrag = () => {
        const state = drag.current;

        if (!state.active) {
            return;
        }

        state.active = false;

        if (Math.abs(state.dx) > DRAG_THRESHOLD) {
            goTo(current + (state.dx < 0 ? 1 : -1));
        } else if (trackRef.current) {
            gsap.to(trackRef.current, {
                x: 0,
                duration: 0.4,
                ease: "power3.out",
            });
        }
    };

    if (count === 0) {
        return null;
    }

    return (
        <div
            ref={regionRef}
            role="region"
            aria-roledescription="carousel"
            aria-label={label}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            // Hanya fokus keyboard yang menjeda; klik mouse pada tombol juga memberi fokus dan tidak boleh mengunci autoplay.
            onFocusCapture={(event) =>
                setFocused(event.target.matches(":focus-visible"))
            }
            onBlurCapture={() => setFocused(false)}
            className="flex flex-col gap-8"
        >
            <div
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                // Tautan dan gambar kartu draggable secara native; tanpa ini browser membatalkan pointer events di tengah geseran.
                onDragStart={(event) => event.preventDefault()}
                onClickCapture={(event) => {
                    if (drag.current.moved) {
                        event.preventDefault();
                        event.stopPropagation();
                        drag.current.moved = false;
                    }
                }}
                // Ruang untuk bayangan/hover kartu ada di dalam tiap slide (px-2), bukan di kontainer, agar slide tetangga tidak menyembul.
                className="-mx-2 cursor-grab touch-pan-y overflow-hidden py-3 select-none active:cursor-grabbing"
            >
                <div
                    ref={trackRef}
                    aria-live={autoplay && !hold ? "off" : "polite"}
                    className="flex will-change-transform"
                >
                    {pages.map((slide, index) => (
                        <div
                            key={index}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${index + 1} dari ${count}`}
                            aria-hidden={index !== current || undefined}
                            inert={index !== current}
                            className="grid w-full shrink-0 items-start gap-6 px-2"
                            style={{
                                gridTemplateColumns: `repeat(${perView}, minmax(0, 1fr))`,
                            }}
                        >
                            {slide.map((product) => (
                                <div key={product.id} data-slide-item>
                                    <ProductCard
                                        product={product}
                                        variant="compact"
                                    />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {count > 1 && (
                <div className="flex items-center justify-center gap-4">
                    <button
                        type="button"
                        onClick={() => goTo(current - 1)}
                        aria-label="Slide sebelumnya"
                        className="ab ab--hover ab--light flex size-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                        <ChevronLeft className="size-5" aria-hidden="true" />
                    </button>

                    {count > MAX_DOTS ? (
                        <div
                            className="flex w-28 flex-col items-center gap-2"
                            role="group"
                            aria-label="Posisi slide"
                        >
                            <p className="text-sm font-bold text-muted-foreground tabular-nums">
                                {current + 1}{" "}
                                <span className="font-medium text-muted-foreground/70">
                                    / {count}
                                </span>
                            </p>
                            <span
                                aria-hidden="true"
                                className="relative block h-1.5 w-full overflow-hidden rounded-full bg-muted-foreground/25"
                            >
                                <span
                                    className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                                    style={{
                                        width: `${((current + 1) / count) * 100}%`,
                                    }}
                                />
                            </span>
                        </div>
                    ) : (
                        <div
                            className="flex items-center gap-2"
                            role="group"
                            aria-label="Pilih slide"
                        >
                            {pages.map((_, index) => {
                                const active = index === current;

                                return (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => goTo(index)}
                                        aria-label={`Slide ${index + 1}`}
                                        aria-current={active || undefined}
                                        className={cn(
                                            "relative h-2.5 overflow-hidden rounded-full bg-muted-foreground/25 transition-[width] duration-500 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                                            active
                                                ? "w-12"
                                                : "w-2.5 hover:bg-muted-foreground/45",
                                        )}
                                    >
                                        {active && (
                                            <span
                                                key={`${current}-${perView}`}
                                                aria-hidden="true"
                                                className="absolute inset-0 origin-left rounded-full bg-primary"
                                                style={
                                                    autoplay
                                                        ? {
                                                              animation: `carousel-progress ${AUTOPLAY_MS}ms linear forwards`,
                                                              animationPlayState:
                                                                  hold
                                                                      ? "paused"
                                                                      : "running",
                                                          }
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => goTo(current + 1)}
                        aria-label="Slide berikutnya"
                        className="ab ab--hover ab--light flex size-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                        <ChevronRight className="size-5" aria-hidden="true" />
                    </button>

                    {!reduced && (
                        <button
                            type="button"
                            onClick={() => setPlaying((value) => !value)}
                            aria-label={
                                playing
                                    ? "Jeda pemutaran otomatis"
                                    : "Putar otomatis"
                            }
                            aria-pressed={!playing}
                            className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                            {playing ? (
                                <Pause className="size-4" aria-hidden="true" />
                            ) : (
                                <Play className="size-4" aria-hidden="true" />
                            )}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
