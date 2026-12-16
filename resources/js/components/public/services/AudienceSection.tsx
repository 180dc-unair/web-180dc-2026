import { useLayoutEffect, useRef } from "react";
import { GlowCard } from "@/components/public/effects/GlowCard";
import {
    RingsOrnament,
    SparkleOrnament,
} from "@/components/public/effects/Ornaments";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { SERVICES_AUDIENCE } from "@/contants/public/about";
import { useReveal } from "@/hooks/public/useReveal";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/**
 * Empat sasaran layanan. Di layar lebar dengan pointer halus, panel yang disorot (hover atau fokus
 * keyboard) melebar dan yang lain menyempit lewat GSAP `flexGrow`; selain itu kartunya sama lebar.
 */
export function AudienceSection() {
    const ref = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    useReveal(ref);

    useLayoutEffect(() => {
        const list = listRef.current;

        if (!list || prefersReducedMotion()) {
            return;
        }

        const media = gsap.matchMedia();

        media.add("(min-width: 1024px) and (hover: hover) and (pointer: fine)", () => {
            const panels = gsap.utils.toArray<HTMLElement>("[data-audience]", list);

            const grow = (active: number | null) =>
                gsap.to(panels, {
                    flexGrow: (index: number) => (index === active ? 2.3 : 1),
                    duration: 0.65,
                    ease: "power3.out",
                    overwrite: "auto",
                });

            const cleanups = panels.map((panel, index) => {
                const enter = () => grow(index);
                panel.addEventListener("pointerenter", enter);
                panel.addEventListener("focusin", enter);

                return () => {
                    panel.removeEventListener("pointerenter", enter);
                    panel.removeEventListener("focusin", enter);
                };
            });

            const leave = () => grow(null);
            list.addEventListener("pointerleave", leave);
            list.addEventListener("focusout", leave);

            return () => {
                cleanups.forEach((cleanup) => cleanup());
                list.removeEventListener("pointerleave", leave);
                list.removeEventListener("focusout", leave);
                gsap.set(panels, { clearProps: "flexGrow" });
            };
        });

        return () => media.revert();
    }, []);

    return (
        <section
            ref={ref}
            className="relative isolate overflow-hidden bg-muted-foreground py-16 lg:py-24"
        >
            <div
                aria-hidden="true"
                className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-50"
            />
            <RingsOrnament className="float absolute -bottom-2 -left-10 -z-10 hidden w-52 text-primary/60 lg:block [--r:10deg]" />
            <SparkleOrnament className="twinkle absolute top-14 right-[10%] hidden size-5 text-white/80 lg:block" />

            <Container className="flex flex-col gap-12">
                <SectionHeader
                    title={SERVICES_AUDIENCE.title}
                    accent={SERVICES_AUDIENCE.accent}
                    tone="dark"
                    align="center"
                />
                <ul
                    ref={listRef}
                    className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:flex lg:items-stretch lg:gap-4"
                >
                    {SERVICES_AUDIENCE.items.map(
                        ({ title, description, icon: Icon }, index) => (
                            <li
                                key={title}
                                data-reveal
                                data-audience
                                className="h-full min-w-0 lg:flex-1 lg:basis-0"
                            >
                                <GlowCard
                                    tilt
                                    className="ab--on-primary flex h-full min-h-60 flex-col gap-4 overflow-hidden rounded-2xl bg-white/8 p-7 text-white backdrop-blur-sm"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-2 right-4 text-6xl leading-none font-extrabold text-white/10 select-none"
                                    >
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                    <span className="flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30">
                                        <Icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h3 className="text-xl font-bold">
                                        {title}
                                    </h3>
                                    <p className="text-sm leading-6 text-white/80">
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
