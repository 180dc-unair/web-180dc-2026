
import { useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, Mail } from 'lucide-react';
import { RingsOrnament, SparkleOrnament } from '@/components/public/effects/Ornaments';
import { splitTitle } from '@/components/public/landing/SectionHeader';
import { buttonVariants } from '@/components/ui/button';
import { useReveal } from '@/hooks/public/useReveal';
import { cn } from '@/lib/utils';
import type { NavLink } from '@/types/public';
import { Container } from './layout/Container';

const ctaClassName = cn(
    buttonVariants(),
    'group h-12 gap-2 rounded-full bg-white px-9 text-sm font-semibold text-primary shadow-lg shadow-black/10 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-xl',
);

type PageCtaProps = {
    title: string;
    accent?: string;
    description: string;
    primaryCta: NavLink;
    secondaryCta: NavLink;
};

/** Collaboration CTA panel with animated border and decorative background. */
export function PageCta({
    title,
    accent,
    description,
    primaryCta,
    secondaryCta,
}: PageCtaProps) {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    const [lead, highlighted] = splitTitle(title, accent);

    return (
        <section ref={sectionRef} className="bg-background py-12 lg:py-16">
            <Container>
                <div className="ab ab--on-primary relative isolate overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-white [--ab-speed:7s] sm:px-10 lg:py-24">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10 opacity-25 [background-image:linear-gradient(to_right,rgba(255,255,255,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:48px_48px]"
                    />

                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-10 opacity-20 [background-image:repeating-linear-gradient(135deg,rgba(255,255,255,0.12)_0px,rgba(255,255,255,0.12)_1px,transparent_1px,transparent_16px)]"
                    />

                    <div
                        aria-hidden="true"
                        className="absolute -bottom-32 left-1/2 -z-10 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-white/20 blur-3xl"
                    />

                    <div
                        aria-hidden="true"
                        className="absolute -top-32 right-0 -z-10 size-80 rounded-full bg-emerald-300/10 blur-3xl"
                    />

                    <RingsOrnament
                        className="float absolute top-6 left-[5%] -z-10 hidden w-36 text-white/60 lg:block [--r:-10deg]"
                    />

                    <RingsOrnament
                        className="float absolute right-[4%] bottom-6 -z-10 hidden w-32 text-white/50 lg:block [--float-delay:1.5s] [--r:8deg]"
                    />

                    <SparkleOrnament
                        className="twinkle absolute top-10 right-[22%] hidden size-6 text-white lg:block"
                    />

                    <SparkleOrnament
                        className="twinkle absolute bottom-12 left-[24%] hidden size-4 text-white/90 lg:block [--tw-delay:1.6s]"
                    />

                    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6">
                        <div
                            data-reveal
                            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold tracking-[0.18em] text-white/90 backdrop-blur-sm"
                        >
                            <span className="size-2 animate-pulse rounded-full bg-emerald-200 shadow-[0_0_12px_rgba(167,243,208,0.9)]" />
                            LET'S WORK TOGETHER
                        </div>

                        <h2
                            data-reveal
                            className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-6xl lg:leading-[1.08]"
                        >
                            {lead}
                            {highlighted && (
                                <>
                                    {' '}
                                    <span className="underline decoration-white/60 decoration-4 underline-offset-8">
                                        {highlighted.replace(/ /g, ' ')}
                                    </span>
                                </>
                            )}
                        </h2>

                        <p
                            data-reveal
                            className="max-w-xl text-base leading-7 text-white/90 sm:text-lg"
                        >
                            {description}
                        </p>

                        <div
                            data-reveal
                            className="flex flex-wrap justify-center gap-4"
                        >
                            <Link href={primaryCta.href} className={ctaClassName}>
                                {primaryCta.label}
                                <ArrowRight
                                    className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                                    aria-hidden="true"
                                />
                            </Link>

                            <Link
                                href={secondaryCta.href}
                                className={cn(
                                    buttonVariants({ variant: 'outline' }),
                                    'group h-12 gap-2 rounded-full border-white/30 bg-white/10 px-9 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/20 hover:text-white',
                                )}
                            >
                                {secondaryCta.label}
                            </Link>
                        </div>

                        <div
                            data-reveal
                            className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:gap-4"
                        >
                            <span className="text-sm text-white/70">
                                Need a collaboration?
                            </span>

                            <a
                                href="mailto:unair@180dc.org?subject=Collaboration%20Inquiry"
                                className="group inline-flex items-center gap-2 text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
                            >
                                <Mail
                                    className="size-4 transition-transform group-hover:-translate-y-0.5"
                                    aria-hidden="true"
                                />
                                unair@180dc.org
                                <ArrowRight
                                    className="size-3.5 transition-transform group-hover:translate-x-1"
                                    aria-hidden="true"
                                />
                            </a>
                        </div>
                    </div>
                </div>
            </Container>
        </section>
    );
}
