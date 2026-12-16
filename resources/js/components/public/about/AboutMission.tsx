import { useRef } from "react";
import { GlowCard } from "@/components/public/effects/GlowCard";
import { SparkleOrnament } from "@/components/public/effects/Ornaments";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { ABOUT_MISSION } from "@/contants/public/about";
import { useReveal } from "@/hooks/public/useReveal";

export function AboutMission() {
    const ref = useRef<HTMLElement>(null);
    useReveal(ref);

    return (
        <section
            ref={ref}
            className="relative isolate overflow-hidden bg-accent py-16 lg:py-24"
        >
            <div
                aria-hidden="true"
                className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-40"
            />
            <SparkleOrnament className="twinkle absolute top-14 right-[12%] hidden size-6 text-primary lg:block" />
            <SparkleOrnament className="twinkle absolute bottom-16 left-[6%] hidden size-4 text-primary lg:block [--tw-delay:1.4s]" />

            <Container className="flex flex-col gap-12">
                <SectionHeader
                    title={ABOUT_MISSION.title}
                    accent={ABOUT_MISSION.accent}
                    align="center"
                />
                <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {ABOUT_MISSION.items.map(
                        ({ title, description, icon: Icon }, index) => (
                            <li key={title} data-reveal className="h-full">
                                <GlowCard tilt className="ab--light flex h-full flex-col gap-4 overflow-hidden rounded-2xl bg-white/85 p-8 backdrop-blur-sm">
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-3 right-5 text-7xl leading-none font-extrabold text-primary/10 select-none"
                                    >
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span className="flex size-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30">
                                        <Icon
                                            className="size-6"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h3 className="text-xl font-bold text-muted-foreground">
                                        {title}
                                    </h3>
                                    <p className="text-sm leading-6 text-muted-foreground/90">
                                        {description}
                                    </p>
                                </GlowCard>
                            </li>
                        ),
                    )}
                </ul>
            </Container>
        </section>
    );
}
