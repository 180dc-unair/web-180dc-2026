import { useRef } from 'react';
import { Check } from 'lucide-react';
import { SparkleOrnament } from '@/components/public/effects/Ornaments';
import { LANDING_IMPACT } from '@/contants/public/landing';
import { useReveal } from '@/hooks/public/useReveal';
import { Container } from '../layout/Container';
import { SectionHeader } from './SectionHeader';

export function LandingImpact() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    return (
        <section ref={sectionRef} className="relative isolate overflow-hidden bg-accent py-16 lg:py-24">
            <div aria-hidden="true" className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-40" />
            <SparkleOrnament className="twinkle absolute top-14 right-[12%] hidden size-6 text-primary lg:block" />
            <SparkleOrnament className="twinkle absolute bottom-16 left-[6%] hidden size-4 text-primary lg:block [--tw-delay:1.4s]" />

            <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                <div className="flex flex-col gap-9">
                    <SectionHeader title={LANDING_IMPACT.title} accent={LANDING_IMPACT.accent} />
                    <ul className="flex flex-col gap-4">
                        {LANDING_IMPACT.items.map((item, index) => (
                            <li
                                key={item.title}
                                data-reveal
                                className="ab ab--hover ab--light flex gap-4 rounded-xl bg-white/70 p-5 backdrop-blur-sm transition-transform hover:translate-x-1 motion-reduce:transition-none"
                            >
                                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                                    <Check className="size-4" aria-hidden="true" />
                                </span>
                                <div className="flex flex-col gap-1">
                                    <h3 className="font-bold text-muted-foreground">{item.title}</h3>
                                    <p className="text-sm leading-6 text-muted-foreground/85">{item.description}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
                <div data-reveal className="ab ab--light rounded-2xl bg-card p-3 shadow-xl [--ab-speed:9s]">
                    <img
                        src={LANDING_IMPACT.image}
                        alt={LANDING_IMPACT.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="w-full rounded-xl object-cover"
                    />
                </div>
            </Container>
        </section>
    );
}
