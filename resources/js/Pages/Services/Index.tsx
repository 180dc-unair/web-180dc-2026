import { useMemo, useRef, useState } from "react";
import { Link } from "@inertiajs/react";
import { ArrowRight, LayoutGrid, Search, X } from "lucide-react";
import { EmptyState } from "@/components/public/EmptyState";
import { ImmersiveHero } from "@/components/public/effects/ImmersiveHero";
import { TiltedMarquee } from "@/components/public/effects/TiltedMarquee";
import { Container } from "@/components/public/layout/Container";
import { PublicLayout } from "@/components/public/layout/PublicLayout";
import { PageCta } from "@/components/public/PageCta";
import { AudienceSection } from "@/components/public/services/AudienceSection";
import {
    CategoryTabs,
    type CategoryTab,
} from "@/components/public/services/CategoryTabs";
import { ProcessSteps } from "@/components/public/services/ProcessSteps";
import {
    categoryIcon,
    ServiceCard,
    ServiceCardSkeleton,
} from "@/components/public/services/ServiceCard";
import { ServicesOrbit } from "@/components/public/services/ServicesOrbit";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    SERVICES_CTA,
    SERVICES_HERO,
    SERVICES_MARQUEE_FALLBACK,
    SERVICES_PROCESS,
} from "@/contants/public/about";
import { useServiceCategories, useServices } from "@/hooks/public/useServices";
import { useStaggerIn } from "@/hooks/public/useStaggerIn";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";

const ALL = "all";

export default function ServicesIndex() {
    const [category, setCategory] = useState(ALL);
    const [searchInput, setSearchInput] = useState("");
    const search = useDebouncedValue(searchInput.trim(), 300);
    const listRef = useRef<HTMLElement>(null);
    const gridRef = useRef<HTMLUListElement>(null);

    const categories = useServiceCategories();
    // Seluruh layanan aktif: hanya untuk hitungan per kategori dan ringkasan hero. Daftar yang tampil tetap
    // diminta ke server dengan filter kategori dan pencarian.
    const catalog = useServices({ per_page: 100 });
    const services = useServices({
        category_id: category === ALL ? undefined : category,
        search: search || undefined,
        per_page: 24,
    });

    const tabs = useMemo<CategoryTab[]>(() => {
        const counts = new Map<string, number>();
        (catalog.data?.items ?? []).forEach((service) => {
            if (service.category) {
                counts.set(
                    service.category.id,
                    (counts.get(service.category.id) ?? 0) + 1,
                );
            }
        });
        const loaded = catalog.isSuccess;

        return [
            {
                value: ALL,
                label: "All",
                count: loaded ? catalog.data.meta.total : undefined,
                icon: LayoutGrid,
            },
            ...(categories.data ?? [])
                // Kategori tanpa layanan aktif hanya menjadi jalan buntu, jadi disembunyikan setelah hitungan tersedia.
                .filter((item) => !loaded || (counts.get(item.id) ?? 0) > 0)
                .map((item) => ({
                    value: item.id,
                    label: item.name,
                    count: loaded ? (counts.get(item.id) ?? 0) : undefined,
                    icon: categoryIcon(item.slug),
                })),
        ];
    }, [catalog.data, catalog.isSuccess, categories.data]);

    const items = services.data?.items ?? [];
    useStaggerIn(
        gridRef,
        `${category}|${search}|${items.map((item) => item.id).join(",")}`,
    );

    // Layanan unggulan tampil besar hanya pada tampilan penuh (tanpa filter) dan bila daftarnya cukup panjang.
    const spotlight =
        category === ALL && !search && items.length >= 4
            ? (items.find((item) => item.is_featured) ?? items[0])
            : null;
    const rest = spotlight
        ? items.filter((item) => item.id !== spotlight.id)
        : items;

    const reset = () => {
        setCategory(ALL);
        setSearchInput("");
    };

    const pick = (value: string) => {
        setCategory(value);
        setSearchInput("");
        window.requestAnimationFrame(() => {
            listRef.current?.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "auto"
                    : "smooth",
                block: "start",
            });
        });
    };

    return (
        <PublicLayout title="Services">
            <ImmersiveHero
                {...SERVICES_HERO}
                tone="primary"
                wave="text-background"
                actions={
                    <>
                        <button
                            type="button"
                            onClick={() => pick(ALL)}
                            className={cn(
                                buttonVariants(),
                                "group h-12 gap-2 rounded-full bg-white px-9 text-sm font-semibold text-primary shadow-lg shadow-black/10 hover:bg-white/90",
                            )}
                        >
                            Browse Services
                            <ArrowRight
                                className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                                aria-hidden="true"
                            />
                        </button>
                        <Link
                            href="/about"
                            className={cn(
                                buttonVariants({ variant: "outline" }),
                                "ab ab--hover ab--on-primary h-12 rounded-full border-white/40 bg-white/5 px-9 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/10 hover:text-white",
                            )}
                        >
                            About Us
                        </Link>
                    </>
                }
                aside={
                    catalog.isError ? undefined : (
                        <ServicesOrbit
                            total={catalog.data?.meta.total ?? null}
                            pending={catalog.isPending}
                            categories={tabs.filter((tab) => tab.value !== ALL)}
                            onPick={pick}
                        />
                    )
                }
            />

            <section
                ref={listRef}
                id="service-list"
                className="scroll-mt-28 bg-background py-14 lg:py-20"
            >
                <Container className="flex flex-col gap-8">
                    <CategoryTabs
                        label="Filter layanan menurut kategori"
                        tabs={tabs}
                        value={category}
                        onChange={setCategory}
                    />

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <p
                            aria-live="polite"
                            className="min-h-5 text-sm text-muted-foreground/85"
                        >
                            {services.data &&
                                `${services.data.meta.total} ${services.data.meta.total === 1 ? "service" : "services"}`}
                        </p>
                        <div className="relative w-full sm:w-72">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground/60"
                                aria-hidden="true"
                            />
                            <Input
                                type="search"
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                                placeholder="Search services"
                                aria-label="Search services"
                                className="h-12 rounded-full bg-card pr-11 pl-11 shadow-sm [&::-webkit-search-cancel-button]:hidden"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => setSearchInput("")}
                                    aria-label="Clear search"
                                    className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground/70 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                                >
                                    <X className="size-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>

                    {services.isPending && (
                        <div
                            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                            aria-busy="true"
                            aria-label="Memuat layanan"
                        >
                            {Array.from({ length: 6 }, (_, index) => (
                                <ServiceCardSkeleton key={index} />
                            ))}
                        </div>
                    )}

                    {services.isError && (
                        <EmptyState
                            title="Services could not be loaded"
                            description={services.error.message}
                            actions={
                                <Button
                                    onClick={() => services.refetch()}
                                    className="text-white"
                                >
                                    Try again
                                </Button>
                            }
                        />
                    )}

                    {services.isSuccess && items.length === 0 && (
                        <EmptyState
                            title="No services found"
                            description="No services match these filters. Try another category or keyword."
                            actions={
                                <Button variant="outline" onClick={reset}>
                                    Reset filters
                                </Button>
                            }
                        />
                    )}

                    {items.length > 0 && (
                        <ul
                            ref={gridRef}
                            className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {spotlight && (
                                <li
                                    key={spotlight.id}
                                    className="sm:col-span-2"
                                >
                                    <ServiceCard
                                        service={spotlight}
                                        variant="primary"
                                        size="feature"
                                    />
                                </li>
                            )}
                            {rest.map((service) => (
                                <li key={service.id}>
                                    <ServiceCard service={service} />
                                </li>
                            ))}
                        </ul>
                    )}
                </Container>
            </section>

            <AudienceSection />
            <TiltedMarquee
                items={
                    categories.data?.length
                        ? categories.data.map((item) => item.name)
                        : SERVICES_MARQUEE_FALLBACK
                }
            />
            <ProcessSteps {...SERVICES_PROCESS} />
            <PageCta {...SERVICES_CTA} />
        </PublicLayout>
    );
}
