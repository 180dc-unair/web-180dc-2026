import { useMemo } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '@/components/public/EmptyState';
import { GlowCard } from '@/components/public/effects/GlowCard';
import { ImmersiveHero } from '@/components/public/effects/ImmersiveHero';
import { Container } from '@/components/public/layout/Container';
import { PublicLayout } from '@/components/public/layout/PublicLayout';
import { PageBreadcrumb } from '@/components/public/PageBreadcrumb';
import { PageCta } from '@/components/public/PageCta';
import { RichContent } from '@/components/public/RichContent';
import { ServiceCard, serviceIcon } from '@/components/public/services/ServiceCard';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SERVICES_CTA } from '@/contants/public/about';
import { useService, useServices } from '@/hooks/public/useServices';
import { sanitizeHtml } from '@/lib/html';
import { cn } from '@/lib/utils';

type ServiceShowProps = {
    slug: string;
};

export default function ServiceShow({ slug }: ServiceShowProps) {
    const serviceQuery = useService(slug);
    const service = serviceQuery.data;
    const related = useServices({ category_id: service?.category?.id, per_page: 4 });

    const html = useMemo(() => (service?.description ? sanitizeHtml(service.description) : ''), [service]);
    const relatedItems = (related.data?.items ?? []).filter((item) => item.id !== service?.id).slice(0, 3);
    const Icon = service ? serviceIcon(service) : null;

    return (
        <PublicLayout
            title={service?.title ?? 'Service'}
            description={service?.short_description ?? 'Layanan konsultasi pro-bono 180DC UNAIR untuk nonprofit, social enterprise, dan UMKM.'}
        >
            {service ? (
                <ImmersiveHero
                    title={service.title}
                    tagline={service.category?.name ?? 'consulting service'}
                    description={service.short_description ?? 'Pro-bono consulting by student consultants of 180DC UNAIR.'}
                    tone="primary"
                    actions={
                        <Link href="/services" className={cn(buttonVariants(), 'h-12 rounded-full bg-white px-9 text-sm font-semibold text-primary shadow-lg shadow-black/10 hover:bg-white/90')}>
                            All services
                        </Link>
                    }
                />
            ) : (
                <div className="bg-primary py-16 lg:py-24" aria-hidden="true">
                    <Container className="flex flex-col gap-4">
                        <Skeleton className="h-12 w-2/3 bg-white/25" />
                        <Skeleton className="h-6 w-1/3 bg-white/25" />
                    </Container>
                </div>
            )}

            <Container className="flex flex-col gap-10 pt-10 pb-18">
                <PageBreadcrumb
                    items={[{ label: 'Home', href: '/' }, { label: 'Services', href: '/services' }, { label: service?.title ?? 'Detail' }]}
                />

                {serviceQuery.isPending && (
                    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat layanan">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-12 w-2/3" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-40 w-full" />
                    </div>
                )}

                {serviceQuery.isError && (
                    <EmptyState
                        title="Service unavailable"
                        description={serviceQuery.error.message}
                        actions={
                            <>
                                <Link href="/services" className={buttonVariants({ variant: 'outline' })}>
                                    All services
                                </Link>
                                <Button onClick={() => serviceQuery.refetch()} className="text-white">
                                    Try again
                                </Button>
                            </>
                        }
                    />
                )}

                {service && Icon && (
                    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
                        <article className="flex flex-col gap-6">
                            <span className="flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                                {service.icon ? <img src={service.icon.url} alt="" className="size-7 object-contain" /> : <Icon className="size-6" aria-hidden="true" />}
                            </span>
                            {html ? <RichContent html={html} /> : service.short_description && <p className="text-lg leading-8 text-muted-foreground">{service.short_description}</p>}
                        </article>

                        <GlowCard className="ab--light flex h-fit flex-col gap-5 rounded-2xl border border-border bg-card p-7 shadow-sm lg:sticky lg:top-32">
                            <h2 className="text-lg font-bold text-foreground">Work with student consultants</h2>
                            <p className="text-sm leading-6 text-muted-foreground/90">
                                180DC UNAIR provides pro-bono consulting to non-profits, social organizations, MSMEs, and social enterprises.
                            </p>
                            <Link href="/about#team" className={cn(buttonVariants(), 'group h-11 gap-2 rounded-full text-sm font-semibold text-white')}>
                                Meet the team
                                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                            </Link>
                            <Link href="/services" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 rounded-full text-sm font-semibold')}>
                                All services
                            </Link>
                        </GlowCard>
                    </div>
                )}
            </Container>

            {relatedItems.length > 0 && (
                <section aria-labelledby="related-services" className="bg-secondary py-16">
                    <Container className="flex flex-col gap-8">
                        <h2 id="related-services" className="text-3xl font-extrabold tracking-tight text-muted-foreground">
                            Related <span className="text-primary">Services</span>
                        </h2>
                        <ul className="grid gap-6 md:grid-cols-3">
                            {relatedItems.map((item) => (
                                <li key={item.id}>
                                    <ServiceCard service={item} />
                                </li>
                            ))}
                        </ul>
                    </Container>
                </section>
            )}

            <PageCta {...SERVICES_CTA} />
        </PublicLayout>
    );
}
