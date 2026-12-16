import { useRef } from 'react';
import { EmptyState } from '@/components/public/EmptyState';
import { ProductCarousel } from '@/components/public/effects/ProductCarousel';
import { ProductCardSkeleton } from '@/components/public/store/ProductCard';
import { Button } from '@/components/ui/button';
import { LANDING_TOOLKIT } from '@/contants/public/landing';
import { useProductPage } from '@/hooks/public/useProducts';
import { useReveal } from '@/hooks/public/useReveal';
import { Container } from '../layout/Container';
import { SectionHeader } from './SectionHeader';

export function LandingToolkit() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    // Backend memaginasi: satu halaman berisi 12 produk, ditampilkan 4 per slide.
    const productsQuery = useProductPage(LANDING_TOOLKIT.pageSize);
    const products = productsQuery.data?.items ?? [];
    const total = productsQuery.data?.meta.total ?? 0;

    return (
        <section ref={sectionRef} className="bg-background py-16 lg:py-24">
            <Container className="flex flex-col gap-12">
                <SectionHeader
                    title={LANDING_TOOLKIT.title}
                    accent={LANDING_TOOLKIT.accent}
                    action={{ ...LANDING_TOOLKIT.viewAll, label: total > products.length ? `${LANDING_TOOLKIT.viewAll.label} (${total})` : LANDING_TOOLKIT.viewAll.label }}
                />

                {productsQuery.isPending && (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Memuat produk">
                        {Array.from({ length: 4 }, (_, index) => (
                            <ProductCardSkeleton key={index} />
                        ))}
                    </div>
                )}

                {productsQuery.isError && (
                    <EmptyState
                        title="Products could not be loaded"
                        description={productsQuery.error.message}
                        actions={
                            <Button onClick={() => productsQuery.refetch()} className="text-white">
                                Try again
                            </Button>
                        }
                    />
                )}

                {productsQuery.isSuccess && products.length === 0 && (
                    <EmptyState title="No products yet" description="Toolkits and digital assets will appear here once they are published." />
                )}

                {products.length > 0 && <ProductCarousel products={products} label={LANDING_TOOLKIT.title} />}
            </Container>
        </section>
    );
}
