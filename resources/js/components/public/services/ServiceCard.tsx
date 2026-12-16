import { useRef } from "react";
import { Link } from "@inertiajs/react";
import {
    ArrowRight,
    Megaphone,
    Search,
    Settings2,
    Sparkles,
    Target,
    type LucideIcon,
} from "lucide-react";
import { RingsOrnament } from "@/components/public/effects/Ornaments";
import { Skeleton } from "@/components/ui/skeleton";
import { usePointerGlow } from "@/hooks/public/usePointerGlow";
import { useTilt } from "@/hooks/public/useTilt";
import { cn } from "@/lib/utils";
import type { Service } from "@/types/public";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
    "strategy-growth": Target,
    "operations-organization": Settings2,
    "research-insights": Search,
    "marketing-digital": Megaphone,
};

export function categoryIcon(slug?: string | null): LucideIcon {
    return (slug && CATEGORY_ICONS[slug]) || Sparkles;
}

export function serviceIcon(service: Service): LucideIcon {
    return categoryIcon(service.category?.slug);
}

type ServiceCardProps = {
    service: Service;
    /** `primary`: kartu hijau untuk latar gelap; `light`: kartu putih untuk latar terang. */
    variant?: "primary" | "light";
    /** `feature`: kartu besar untuk layanan yang disorot. */
    size?: "default" | "feature";
};

export function ServiceCard({
    service,
    variant = "light",
    size = "default",
}: ServiceCardProps) {
    const ref = useRef<HTMLAnchorElement>(null);
    usePointerGlow(ref);
    useTilt(ref, { max: 5, lift: 6 });

    const Icon = serviceIcon(service);
    const primary = variant === "primary";
    const feature = size === "feature";

    return (
        <Link
            ref={ref}
            href={`/services/${service.slug}`}
            className={cn(
                "group ab ab--hover glow-follow flex h-full flex-col gap-4 rounded-2xl p-8 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                primary
                    ? "ab--on-primary bg-primary text-white shadow-xl shadow-black/20"
                    : "ab--light border border-border bg-card shadow-sm hover:shadow-lg",
                feature && "relative overflow-hidden p-8 lg:p-10",
            )}
        >
            <span aria-hidden="true" className="glow-layer" />
            {feature && (
                <RingsOrnament className="float absolute -right-6 -bottom-4 -z-10 w-56 text-white/20 [--r:-8deg]" />
            )}

            <span
                className={cn(
                    "flex items-center justify-center rounded-full transition-transform group-hover:rotate-6 group-hover:scale-110 motion-reduce:transition-none",
                    feature ? "size-16" : "size-12",
                    primary ? "bg-white/25" : "bg-primary/15 text-primary",
                )}
            >
                {service.icon ? (
                    <img
                        src={service.icon.url}
                        alt=""
                        className={
                            feature
                                ? "size-8 object-contain"
                                : "size-6 object-contain"
                        }
                        loading="lazy"
                    />
                ) : (
                    <Icon
                        className={feature ? "size-7" : "size-5"}
                        aria-hidden="true"
                    />
                )}
            </span>
            <h3
                className={cn(
                    "font-bold",
                    feature ? "text-2xl lg:text-3xl" : "text-xl",
                    !primary && "text-foreground",
                )}
            >
                {service.title}
            </h3>
            {service.short_description && (
                <p
                    className={cn(
                        "leading-6",
                        feature ? "max-w-lg text-base leading-7" : "text-sm",
                        primary ? "text-white/90" : "text-muted-foreground/90",
                    )}
                >
                    {service.short_description}
                </p>
            )}

            <span
                className={cn(
                    "mt-auto inline-flex items-center gap-2 pt-2 text-sm font-bold",
                    primary ? "text-white" : "text-primary",
                )}
            >
                View Details
                <ArrowRight
                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                />
            </span>
        </Link>
    );
}

export function ServiceCardSkeleton() {
    return (
        <div
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-8"
            aria-hidden="true"
        >
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
        </div>
    );
}
