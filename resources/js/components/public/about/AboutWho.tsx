import { useRef } from "react";
import aboutTeam from "@/assets/landing/about-team.jpg";
import { CircleImage } from "@/components/public/effects/CircleImage";
import {
    ArchBadge,
    RingsOrnament,
    SparkleOrnament,
} from "@/components/public/effects/Ornaments";
import { WaveDivider } from "@/components/public/effects/WaveDivider";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { ABOUT_WHO } from "@/contants/public/about";
import { useReveal } from "@/hooks/public/useReveal";

export function AboutWho() {
    const ref = useRef<HTMLElement>(null);
    useReveal(ref);

    return (
        <section
            ref={ref}
            className="relative isolate overflow-hidden bg-background pt-16 pb-32 lg:pt-24 lg:pb-52"
        >
            <div
                aria-hidden="true"
                className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-40"
            />
            <RingsOrnament className="float absolute top-10 -left-8 -z-10 hidden w-44 text-primary/50 lg:block [--r:12deg]" />
            <SparkleOrnament className="twinkle absolute top-24 right-[8%] hidden size-5 text-primary lg:block" />

            <Container className="grid items-center gap-16 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
                <div data-reveal className="relative mx-auto w-full max-w-md pb-10 lg:max-w-none lg:pb-12">
                    <CircleImage
                        src={aboutTeam}
                        alt="Anggota 180DC UNAIR berdiskusi di depan papan tulis"
                        className="w-[88%]"
                    />
                    <CircleImage
                        src={aboutTeam}
                        alt=""
                        focus="30% 38%"
                        zoom={1.9}
                        ring={false}
                        className="absolute right-0 bottom-0 w-[40%] ring-8 ring-background"
                    />
                    <ArchBadge className="float-still absolute top-2 right-4 hidden w-24 text-primary sm:block" />
                </div>

                <div className="flex flex-col items-start gap-6">
                    <SectionHeader
                        title={ABOUT_WHO.title}
                        accent={ABOUT_WHO.accent}
                    />
                    {ABOUT_WHO.paragraphs.map((paragraph) => (
                        <p
                            key={paragraph.slice(0, 24)}
                            data-reveal
                            className="leading-7 text-muted-foreground/90"
                        >
                            {paragraph}
                        </p>
                    ))}
                </div>
            </Container>

            <WaveDivider className="text-muted-foreground" />
        </section>
    );
}
