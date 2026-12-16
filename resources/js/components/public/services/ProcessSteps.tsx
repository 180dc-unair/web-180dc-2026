import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { GlowCard } from "@/components/public/effects/GlowCard";
import { Container } from "@/components/public/layout/Container";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { useReveal } from "@/hooks/public/useReveal";
import { cn } from "@/lib/utils";

type Step = { title: string; description: string };

type ProcessStepsProps = {
    title: string;
    accent: string;
    steps: Step[];
    tone?: "light" | "dark";
};

/**
 * Timeline tiga langkah: garis penghubung terisi mengikuti scroll dan nomor langkah menyala saat
 * tercapai (GSAP; tanpa animasi pada reduced motion, semua langkah langsung tampak aktif).
 */
export function ProcessSteps({
    title,
    accent,
    steps,
    tone = "light",
}: ProcessStepsProps) {
    const ref = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLOListElement>(null);
    useReveal(ref);

    useLayoutEffect(() => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            list.querySelectorAll("li").forEach((item) =>
                item.setAttribute("data-active", ""),
            );

            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                "[data-line-fill]",
                { scaleX: 0 },
                {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: {
                        trigger: list,
                        start: "top 70%",
                        end: "bottom 60%",
                        scrub: true,
                    },
                },
            );

            list.querySelectorAll("li").forEach((item) => {
                ScrollTrigger.create({
                    trigger: item,
                    start: "top 68%",
                    onEnter: () => item.setAttribute("data-active", ""),
                    onLeaveBack: () => item.removeAttribute("data-active"),
                });
            });
        }, list);

        return () => context.revert();
    }, []);

    return (
        <section
            ref={ref}
            className={
                tone === "dark"
                    ? "bg-muted-foreground py-16 lg:py-24"
                    : "bg-secondary py-16 lg:py-24"
            }
        >
            <Container className="flex flex-col gap-14">
                <SectionHeader
                    title={title}
                    accent={accent}
                    tone={tone}
                    align="center"
                />
                <ol
                    ref={listRef}
                    className="relative grid gap-10 md:grid-cols-3 md:gap-6"
                >
                    <span
                        aria-hidden="true"
                        className="absolute top-7 right-[16.7%] left-[16.7%] hidden h-0.5 rounded-full bg-primary/20 md:block"
                    >
                        <span
                            data-line-fill
                            className="block h-full origin-left rounded-full bg-primary"
                        />
                    </span>
                    {steps.map((step, index) => (
                        <li
                            key={step.title}
                            data-reveal
                            className="group/step relative flex flex-col items-center gap-6"
                        >
                            <span
                                className={cn(
                                    "relative z-10 flex size-14 items-center justify-center rounded-full border-2 border-primary text-xl font-extrabold shadow-lg shadow-primary/20 transition-[background-color,color,transform] duration-500 motion-reduce:transition-none",
                                    "bg-card text-primary group-data-[active]/step:scale-110 group-data-[active]/step:bg-primary group-data-[active]/step:text-white",
                                )}
                            >
                                {index + 1}
                            </span>
                            <GlowCard className="ab--light flex w-full flex-1 flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
                                <h3 className="text-xl font-bold text-foreground">
                                    {step.title}
                                </h3>
                                <p className="text-sm leading-6 text-muted-foreground/90">
                                    {step.description}
                                </p>
                            </GlowCard>
                        </li>
                    ))}
                </ol>
            </Container>
        </section>
    );
}
