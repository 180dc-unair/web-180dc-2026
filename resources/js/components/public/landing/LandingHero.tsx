import { Fragment, useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import aboutTeam from '@/assets/landing/about-team.jpg';
import { Globe3D } from '@/components/public/effects/Globe3D';
import { RingsOrnament, SparkleOrnament } from '@/components/public/effects/Ornaments';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LANDING_HERO } from '@/contants/public/landing';
import { useProducts } from '@/hooks/public/useProducts';
import { useReveal } from '@/hooks/public/useReveal';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Container } from '../layout/Container';

const primaryCtaClassName = cn(
    buttonVariants(),
    'group h-12 gap-2 rounded-full px-9 text-sm font-semibold text-white shadow-lg shadow-primary/40 hover:bg-primary/90',
);
const secondaryCtaClassName = cn(
    buttonVariants({ variant: 'outline' }),
    'ab ab--hover h-12 rounded-full border-white/40 bg-white/5 px-9 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/10 hover:text-white',
);

function AccentLine({ line }: { line: string }) {
    const parts = line.split(LANDING_HERO.accentWord);

    return (
        <span className="block">
            {parts.map((part, index) => (
                <Fragment key={index}>
                    {part}
                    {index < parts.length - 1 && <span className="text-primary glow-text">{LANDING_HERO.accentWord}</span>}
                </Fragment>
            ))}
        </span>
    );
}

/**
 * Kartu kaca di sisi kanan: menyorot produk toko dari API (best seller, atau produk pertama).
 * Selama memuat tampil skeleton; bila toko kosong atau gagal dimuat, kartu tidak ditampilkan.
 */
function StoreSpotlight() {
    const { data, isPending } = useProducts();
    const products = data ?? [];
    const product = products.find((item) => item.is_best_seller) ?? products[0];

    if (isPending) {
        return <Skeleton className="aspect-[4/5] w-full rounded-2xl bg-white/10" aria-label="Memuat sorotan toko" />;
    }

    if (!product) {
        return null;
    }

    const soldOut = product.type === 'physical' && product.stock <= 0;

    return (
        <aside
            aria-label="Sorotan toko"
            data-reveal
            className="ab float-still relative flex w-full max-w-sm items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-3.5 text-white shadow-2xl backdrop-blur-md [--float-d:9s] [--ab-speed:7s]"
        >
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10">
                {product.image ? (
                    <img src={product.image.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                ) : (
                    <SparkleOrnament className="twinkle size-8 text-primary" />
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-base leading-snug font-extrabold">{product.title}</p>
                <p className="text-sm font-bold text-primary">{soldOut ? 'Habis' : formatPrice(product.price)}</p>
            </div>

            <Link
                href={`/store/${product.slug}`}
                aria-label={`Lihat ${product.title} di Store`}
                className="group flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </Link>
        </aside>
    );
}

export function LandingHero() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    return (
        <section ref={sectionRef} className="relative isolate overflow-hidden bg-muted-foreground">
            {/* Lapisan latar: foto tim diredam, tekstur titik, dan orb cahaya dari warna primer */}
            <img
                src={aboutTeam}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="absolute inset-0 -z-30 size-full object-cover opacity-25 mix-blend-luminosity grayscale"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-20 bg-linear-to-r from-muted-foreground via-muted-foreground/85 to-muted-foreground/30" />
            <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-70" />
            <div aria-hidden="true" className="absolute -top-40 -right-32 -z-10 size-[34rem] rounded-full bg-primary/25 blur-3xl" />

            {/* Bola dunia 3D (dimuat malas; hanya di perangkat yang layak) */}
            <Globe3D className="absolute inset-y-0 right-0 -z-5 hidden h-full w-full md:block lg:w-[58%]" />

            {/* Ornamen bergaya stiker */}
            <RingsOrnament className="float absolute top-8 right-[3%] -z-0 hidden w-32 text-primary/60 lg:block [--r:-8deg]" />
            <SparkleOrnament className="twinkle absolute top-24 left-[46%] hidden size-6 text-white lg:block" />
            <SparkleOrnament className="twinkle absolute bottom-16 left-[8%] hidden size-4 text-primary lg:block [--tw-delay:1.2s]" />
            <SparkleOrnament className="twinkle absolute right-[44%] bottom-10 hidden size-5 text-white/80 lg:block [--tw-delay:2s]" />

            <Container className="relative grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-[1.3fr_0.8fr] lg:gap-14 lg:py-28">
                <div className="flex flex-col items-start gap-7 text-white">

                    <h1
                        data-reveal
                        className="text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1] xl:text-[3.5rem]"
                    >
                        {LANDING_HERO.titleLines.map((line) => (
                            <AccentLine key={line} line={line} />
                        ))}
                        <span className="mt-3 flex flex-wrap items-center gap-4">
                            {LANDING_HERO.titleTail}
                            <span className="ab -rotate-3 rounded-lg bg-white/5 px-4 py-1 text-2xl font-semibold tracking-normal backdrop-blur-sm sm:text-3xl lg:text-4xl">
                                {LANDING_HERO.badge}
                            </span>
                        </span>
                    </h1>

                    <p data-reveal className="max-w-xl text-base leading-7 text-white/85 sm:text-lg">
                        {LANDING_HERO.description}
                    </p>

                    <div data-reveal className="flex flex-wrap gap-4">
                        <Link href={LANDING_HERO.primaryCta.href} className={primaryCtaClassName}>
                            {LANDING_HERO.primaryCta.label}
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                        </Link>
                        <Link href={LANDING_HERO.secondaryCta.href} className={secondaryCtaClassName}>
                            {LANDING_HERO.secondaryCta.label}
                        </Link>
                    </div>
                </div>

                <div className="relative flex min-h-[18rem] items-end justify-center md:min-h-[26rem] lg:min-h-[32rem] lg:justify-end">
                    <StoreSpotlight />
                </div>
            </Container>
        </section>
    );
}
