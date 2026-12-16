import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/gsap';
import { GrainOverlay } from '@/components/public/GrainOverlay';
import { Globe3D } from '@/components/public/effects/Globe3D';
import { RingsOrnament, SparkleOrnament } from '@/components/public/effects/Ornaments';
import { WaveDivider } from '@/components/public/effects/WaveDivider';
import { splitTitle } from '@/components/public/landing/SectionHeader';
import { Container } from '@/components/public/layout/Container';
import { BRAND_HASHTAGS } from '@/contants/public/brand';
import { useReveal } from '@/hooks/public/useReveal';
import { useSplitHeading } from '@/hooks/public/useSplitHeading';
import { cn } from '@/lib/utils';
import type { HeroImage } from '@/types/public';

const tones = {
    primary: {
        section: 'bg-primary',
        tagline: 'text-white/92',
        orb: 'bg-white/20',
        accent: 'text-white underline decoration-white/60 decoration-4 underline-offset-8',
    },
    secondary: {
        section: 'bg-foreground',
        tagline: 'text-primary',
        orb: 'bg-primary/25',
        accent: 'text-primary glow-text',
    },
};

type ImmersiveHeroProps = {
    /** Judul H1; bila diakhiri `accent`, bagian itu diberi warna aksen. */
    title: string;
    accent?: string;
    tagline: string;
    description: string;
    tone?: keyof typeof tones;
    actions?: ReactNode;
    /** Konten di kolom kanan (mis. kartu kaca). */
    aside?: ReactNode;
    /** Bola dunia 3D di sisi kanan (dimuat malas, hanya pada perangkat yang layak). */
    globe?: boolean;
    decoration?: HeroImage;
    illustration?: HeroImage;
    /** Kelas `text-*` (warna seksi berikutnya) untuk tepi bergelombang di dasar hero; tanpa nilai = tepi lurus. */
    wave?: string;
};

/**
 * Hero halaman dalam, selapis dengan hero Home: tekstur titik, orb cahaya, ornamen, dan parallax
 * saat scroll (GSAP; dilewati pada reduced motion). Hanya memakai token warna yang sudah ada.
 */
export function ImmersiveHero({ title, accent, tagline, description, tone = 'primary', actions, aside, globe = false, decoration, illustration, wave }: ImmersiveHeroProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    useReveal(sectionRef);
    useSplitHeading(titleRef, { onScroll: false, delay: 0.15 });

    useLayoutEffect(() => {
        const section = sectionRef.current;

        if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const context = gsap.context(() => {
            gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((element) => {
                gsap.to(element, {
                    y: Number(element.dataset.parallax),
                    ease: 'none',
                    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
                });
            });
        }, section);

        return () => context.revert();
    }, []);

    const palette = tones[tone];
    const [lead, highlighted] = splitTitle(title, accent);

    return (
        <section ref={sectionRef} className={cn('relative isolate overflow-hidden', palette.section)}>
            <GrainOverlay />
            <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-60" />
            <div aria-hidden="true" data-parallax="-50" className={cn('absolute -top-40 -right-32 -z-10 size-[34rem] rounded-full blur-3xl', palette.orb)} />
            <div aria-hidden="true" data-parallax="40" className={cn('absolute -bottom-48 -left-40 -z-10 size-[28rem] rounded-full opacity-60 blur-3xl', palette.orb)} />

            {globe && <Globe3D className="absolute inset-y-0 right-0 -z-5 hidden h-full w-full md:block lg:w-[56%]" />}

            <RingsOrnament className="float absolute top-8 right-[3%] hidden w-32 text-white/50 lg:block [--r:-8deg]" />
            <SparkleOrnament className="twinkle absolute top-24 left-[46%] hidden size-6 text-white lg:block" />
            <SparkleOrnament className="twinkle absolute bottom-12 left-[6%] hidden size-4 text-white/80 lg:block [--tw-delay:1.2s]" />

            <Container className={cn('relative grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-[1.25fr_0.85fr] lg:py-24', wave && 'pb-24 lg:pb-36')}>
                {decoration && <img src={decoration.src} alt="" loading="lazy" decoding="async" className={cn('pointer-events-none absolute hidden max-w-none lg:block', decoration.className)} />}
                {illustration && (
                    <img
                        src={illustration.src}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        data-parallax="36"
                        className={cn('pointer-events-none absolute hidden max-w-none lg:block', illustration.className)}
                    />
                )}

                <div className="relative flex max-w-165 flex-col items-start gap-5 text-white">
                    <h1 ref={titleRef} className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                        {lead}
                        {highlighted && (
                            <>
                                {' '}
                                <span className={palette.accent}>{highlighted.replace(/ /g, ' ')}</span>
                            </>
                        )}
                    </h1>
                    <p data-reveal className={cn('font-accent text-2xl leading-10 font-bold sm:text-[34px]', palette.tagline)}>
                        {tagline}
                    </p>
                    <p data-reveal className="text-base leading-7 font-medium text-white/88 sm:text-[17px]">
                        {description}
                    </p>
                    {actions && (
                        <div data-reveal className="flex flex-wrap gap-4 pt-1">
                            {actions}
                        </div>
                    )}
                    <p data-reveal className="flex gap-4 text-xs leading-4.5 font-semibold tracking-[1.5px] text-white/65">
                        {BRAND_HASHTAGS.map((hashtag) => (
                            <span key={hashtag}>{hashtag}</span>
                        ))}
                    </p>
                </div>

                {aside && (
                    <div data-reveal className="relative">
                        {aside}
                    </div>
                )}
            </Container>
            {wave && <WaveDivider className={wave} />}
        </section>
    );
}
