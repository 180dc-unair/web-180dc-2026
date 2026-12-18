import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatValue } from "@/components/public/landing/StatValue";
import type { CategoryTab } from "./CategoryTabs";

type ServicesOverviewProps = {
    total: number | null;
    pending: boolean;
    categories: CategoryTab[];
    onPick: (value: string) => void;
};

/** Kartu kaca di hero: total layanan dan pintasan ke tiap kategori (angka dari API). */
export function ServicesOverview({
    total,
    pending,
    categories,
    onPick,
}: ServicesOverviewProps) {
    return (
        <aside
            aria-label="Jelajahi layanan menurut kategori"
            className="ab ab--on-primary flex flex-col gap-5 rounded-2xl border border-white/20 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-md [--ab-speed:7s]"
        >
            <div className="flex items-end gap-3">
                {pending ? (
                    <Skeleton className="h-12 w-16 bg-white/25" />
                ) : (
                    <StatValue
                        value={total === null ? "–" : String(total)}
                        className="text-5xl leading-none font-extrabold"
                    />
                )}
                <p className="pb-1 text-base font-semibold text-white/90">
                    consulting services
                </p>
            </div>

            <ul className="flex flex-col gap-2">
                {pending &&
                    [0, 1, 2, 3].map((index) => (
                        <li key={index}>
                            <Skeleton className="h-12 w-full rounded-xl bg-white/15" />
                        </li>
                    ))}
                {categories.map((category) => {
                    const Icon = category.icon;

                    return (
                        <li key={category.value}>
                            <button
                                type="button"
                                onClick={() => onPick(category.value)}
                                className="group flex w-full items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-left text-sm font-semibold outline-none transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/60 motion-reduce:transition-none"
                            >
                                {Icon && (
                                    <Icon
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                )}
                                <span className="min-w-0 flex-1 truncate">
                                    {category.label}
                                </span>
                                <span className="tabular-nums text-white/80">
                                    {category.count}
                                </span>
                                <ArrowRight
                                    className="size-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                                    aria-hidden="true"
                                />
                            </button>
                        </li>
                    );
                })}
                {!pending && categories.length === 0 && (
                    <li className="rounded-xl border border-dashed border-white/25 px-4 py-6 text-center text-sm text-white/75">
                        Belum ada kategori layanan.
                    </li>
                )}
            </ul>
        </aside>
    );
}
