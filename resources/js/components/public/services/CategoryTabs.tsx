import { useCallback, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type CategoryTab = {
    value: string;
    label: string;
    count?: number;
    icon?: LucideIcon;
};

type CategoryTabsProps = {
    label: string;
    tabs: CategoryTab[];
    value: string;
    onChange: (value: string) => void;
};

/**
 * Filter kategori berbentuk pil dengan indikator yang bergeser (GSAP) ke tab terpilih. Di layar sempit
 * barisnya dapat digulir dan tab aktif dibawa ke tengah. Tanpa animasi pada reduced motion.
 */
export function CategoryTabs({
    label,
    tabs,
    value,
    onChange,
}: CategoryTabsProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const indicatorRef = useRef<HTMLSpanElement>(null);
    const placed = useRef(false);

    const place = useCallback((animate: boolean) => {
        const list = listRef.current;
        const indicator = indicatorRef.current;
        const active = list?.querySelector<HTMLElement>(
            '[aria-pressed="true"]',
        );

        if (!list || !indicator || !active) {
            return;
        }

        const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        const target = {
            x: active.offsetLeft,
            width: active.offsetWidth,
            opacity: 1,
        };

        if (animate && !reduced) {
            gsap.to(indicator, {
                ...target,
                duration: 0.5,
                ease: "power3.out",
                overwrite: "auto",
            });
        } else {
            gsap.set(indicator, target);
        }

        if (list.scrollWidth > list.clientWidth) {
            list.scrollTo({
                left:
                    active.offsetLeft -
                    (list.clientWidth - active.offsetWidth) / 2,
                behavior: animate && !reduced ? "smooth" : "auto",
            });
        }
    }, []);

    const signature = tabs
        .map((tab) => `${tab.value}:${tab.count ?? ""}`)
        .join("|");

    useLayoutEffect(() => {
        place(placed.current);
        placed.current = true;
    }, [value, signature, place]);

    useLayoutEffect(() => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        const observer = new ResizeObserver(() => place(false));
        observer.observe(list);

        return () => observer.disconnect();
    }, [place]);

    return (
        <div
            ref={listRef}
            role="group"
            aria-label={label}
            className="relative flex min-w-0 snap-x gap-1 overflow-x-auto rounded-full border border-border bg-card p-1.5 shadow-sm [scrollbar-width:none]"
        >
            <span
                ref={indicatorRef}
                aria-hidden="true"
                className="absolute top-1.5 bottom-1.5 left-0 rounded-full bg-primary opacity-0 shadow-md shadow-primary/30"
            />
            {tabs.map((tab) => {
                const selected = tab.value === value;
                const Icon = tab.icon;

                return (
                    <button
                        key={tab.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(tab.value)}
                        className={cn(
                            "relative z-10 inline-flex h-10 shrink-0 snap-center items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                            selected
                                ? "text-white"
                                : "text-muted-foreground/85 hover:text-primary",
                        )}
                    >
                        {Icon && <Icon className="size-4" aria-hidden="true" />}
                        {tab.label}
                        {tab.count !== undefined && (
                            <span
                                className={cn(
                                    "text-xs font-bold tabular-nums",
                                    selected
                                        ? "text-white/85"
                                        : "text-muted-foreground/60",
                                )}
                            >
                                {tab.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
