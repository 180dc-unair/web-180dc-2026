import { useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { ArchBadge, RingsOrnament, TiltedTag } from '@/components/public/effects/Ornaments';
import { LANDING_ABOUT, LANDING_HERO } from '@/contants/public/landing';
import { useReveal } from '@/hooks/public/useReveal';
import { Container } from '../layout/Container';
import { SectionHeader } from './SectionHeader';

export function LandingAbout() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    return (
        <section ref={sectionRef} id="about" className="relative isolate scroll-mt-36 overflow-hidden bg-secondary py-16 lg:py-24">
            <div aria-hidden="true" className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-40" />
            <RingsOrnament className="float absolute top-10 -left-8 -z-10 hidden w-44 text-primary/60 lg:block [--r:12deg]" />

            <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                <div data-reveal className="relative">
                    <div className="ab ab--light rounded-2xl bg-card p-3 shadow-xl [--ab-speed:8s]">
                        <img
                            src={LANDING_ABOUT.image}
                            alt={LANDING_ABOUT.imageAlt}
                            loading="lazy"
                            decoding="async"
                            className="aspect-video w-full rounded-xl object-cover"
                        />
                    </div>
                    <ArchBadge className="float-still absolute -top-10 -right-3 hidden w-28 text-primary sm:block" />
                    <TiltedTag className="absolute -bottom-4 left-6">{LANDING_HERO.badge}</TiltedTag>
                </div>

                <div className="flex flex-col items-start gap-6">
                    <SectionHeader title={LANDING_ABOUT.title} accent={LANDING_ABOUT.accent} />
                    <p data-reveal className="leading-7 text-muted-foreground/85">
                        {LANDING_ABOUT.description}
                    </p>
                    <Link
                        data-reveal
                        href="/services"
                        className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-8 text-sm font-semibold text-white shadow-lg shadow-primary/30 outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                        Explore Our Services
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                    </Link>
                </div>
            </Container>
        </section>
    );
}
