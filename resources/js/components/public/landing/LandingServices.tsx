import { useRef } from 'react';
import { EmptyState } from '@/components/public/EmptyState';
import { RingsOrnament, SparkleOrnament } from '@/components/public/effects/Ornaments';
import { ServiceCard, ServiceCardSkeleton } from '@/components/public/services/ServiceCard';
import { Button } from '@/components/ui/button';
import { LANDING_SERVICES } from '@/contants/public/landing';
import { useReveal } from '@/hooks/public/useReveal';
import { useServices } from '@/hooks/public/useServices';
import { Container } from '../layout/Container';
import { SectionHeader } from './SectionHeader';

export function LandingServices() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    const services = useServices({ is_featured: true, per_page: LANDING_SERVICES.limit });

    return (
        <section ref={sectionRef} id="services" className="relative isolate scroll-mt-36 overflow-hidden bg-muted-foreground py-16 lg:py-24">
            <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-50" />
            <RingsOrnament className="float absolute -right-10 bottom-8 -z-10 hidden w-52 text-primary/70 lg:block [--r:-10deg]" />
            <SparkleOrnament className="twinkle absolute top-16 left-[8%] hidden size-5 text-white/80 lg:block" />

            <Container className="flex flex-col gap-12">
                <SectionHeader
                    title={LANDING_SERVICES.title}
                    accent={LANDING_SERVICES.accent}
                    tone="dark"
                    action={LANDING_SERVICES.viewAll}
                />

                {services.isPending && (
                    <div className="grid gap-6 md:grid-cols-3" aria-busy="true" aria-label="Memuat layanan">
                        {Array.from({ length: LANDING_SERVICES.limit }, (_, index) => (
                            <ServiceCardSkeleton key={index} />
                        ))}
                    </div>
                )}

                {services.isError && (
                    <EmptyState
                        title="Services could not be loaded"
                        description={services.error.message}
                        actions={
                            <Button onClick={() => services.refetch()} className="text-white">
                                Try again
                            </Button>
                        }
                    />
                )}

                {services.isSuccess && services.data.items.length === 0 && (
                    <EmptyState title="No featured services yet" description="Featured services will appear here once they are published." />
                )}

                {services.isSuccess && services.data.items.length > 0 && (
                    <ul className="grid items-stretch gap-6 md:grid-cols-3">
                        {services.data.items.map((service, index) => (
                            <li key={service.id} data-reveal>
                                <ServiceCard service={service} variant="primary" />
                            </li>
                        ))}
                    </ul>
                )}
            </Container>
        </section>
    );
}
