import { Link } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import { GrainOverlay } from "@/components/public/GrainOverlay";
import { WaveDivider } from "@/components/public/effects/WaveDivider";
import { splitTitle } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { buttonVariants } from "@/components/ui/button";
import { SERVICES_HERO } from "@/contants/public/about";
import { BRAND_HASHTAGS } from "@/contants/public/brand";
import { cn } from "@/lib/utils";

type ServicesHeroProps = {
    onBrowse: () => void;
};

export function ServicesHero({ onBrowse }: ServicesHeroProps) {
    const { title, accent, tagline, description } = SERVICES_HERO;
    const [lead, highlighted] = splitTitle(title, accent);

    return (
        <section className="relative isolate overflow-hidden bg-primary">
            <GrainOverlay />
            <div
                aria-hidden="true"
                className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-60"
            />

            <Container className="relative flex flex-col items-center pt-20 pb-28 text-center text-white lg:pt-28 lg:pb-40">
                <h1 className="max-w-4xl text-4xl leading-[1.1] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                    {lead}
                    {highlighted && (
                        <>
                            {" "}
                            <span className="underline decoration-white/60 decoration-4 underline-offset-8">
                                {highlighted}
                            </span>
                        </>
                    )}
                </h1>

                <p className="mt-6 max-w-2xl font-accent text-2xl leading-10 font-bold text-balance text-white/92 sm:text-[34px]">
                    {tagline}
                </p>

                <p className="mt-4 max-w-2xl text-base leading-7 font-medium text-pretty text-white/88 sm:text-[17px]">
                    {description}
                </p>

                <div className="mt-8 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
                    <button
                        type="button"
                        onClick={onBrowse}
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
                </div>

                <p className="mt-8 flex flex-wrap justify-center gap-4 text-xs font-semibold tracking-[1.5px] text-white/65">
                    {BRAND_HASHTAGS.map((hashtag) => (
                        <span key={hashtag}>{hashtag}</span>
                    ))}
                </p>
            </Container>

            <WaveDivider className="text-background" />
        </section>
    );
}