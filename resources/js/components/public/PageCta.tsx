import { useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { RingsOrnament, SparkleOrnament } from '@/components/public/effects/Ornaments';
import { splitTitle } from '@/components/public/landing/SectionHeader';
import { buttonVariants } from '@/components/ui/button';
import { useReveal } from '@/hooks/public/useReveal';
import { cn } from '@/lib/utils';
import type { NavLink } from '@/types/public';
import { Container } from './layout/Container';

const ctaClassName = cn(
    buttonVariants(),
    'group h-12 gap-2 rounded-full bg-white px-9 text-sm font-semibold text-primary shadow-lg shadow-black/10 hover:bg-white/90',
);

type PageCtaProps = {
    title: string;
    accent?: string;
    description: string;
    primaryCta: NavLink;
    secondaryCta: NavLink;
};

/** Panel ajakan bertindak hijau dengan border beranimasi; dipakai Home, About, dan Services. */
export function PageCta({ title, accent, description, primaryCta, secondaryCta }: PageCtaProps) {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    const [lead, highlighted] = splitTitle(title, accent);

    return (
        <section ref={sectionRef} className="bg-background py-12 lg:py-16">
            <Container>
                <div className="ab ab--on-primary relative isolate overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-white [--ab-speed:7s] lg:py-24">
                    <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-60" />
                    <div aria-hidden="true" className="absolute -bottom-24 left-1/2 -z-10 h-64 w-[44rem] -translate-x-1/2 rounded-full bg-white/20 blur-3xl" />
                    <RingsOrnament className="float absolute top-6 left-[5%] -z-10 hidden w-36 text-white/60 lg:block [--r:-10deg]" />
                    <RingsOrnament className="float absolute right-[4%] bottom-6 -z-10 hidden w-32 text-white/50 lg:block [--float-delay:1.5s] [--r:8deg]" />
                    <SparkleOrnament className="twinkle absolute top-10 right-[22%] hidden size-6 text-white lg:block" />
                    <SparkleOrnament className="twinkle absolute bottom-12 left-[24%] hidden size-4 text-white/90 lg:block [--tw-delay:1.6s]" />

                    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6">
                        <h2 data-reveal className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-6xl lg:leading-[1.08]">
                            {lead}
                            {highlighted && (
                                <>
                                    {' '}
                                    <span className="underline decoration-white/60 decoration-4 underline-offset-8">{highlighted.replace(/ /g, ' ')}</span>
                                </>
                            )}
                        </h2>
                        <p data-reveal className="max-w-xl text-base leading-7 text-white/90 sm:text-lg">
                            {description}
                        </p>
                        <div data-reveal className="flex flex-wrap justify-center gap-4">
                            <Link href={primaryCta.href} className={ctaClassName}>
                                {primaryCta.label}
                                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                            </Link>
                            <Link href={secondaryCta.href} className={ctaClassName}>
                                {secondaryCta.label}
                            </Link>
                        </div>
                    </div>
                </div>
            </Container>
        </section>
    );
}
