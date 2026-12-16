import { useLayoutEffect, useRef } from "react";
import { Globe3D } from "@/components/public/effects/Globe3D";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { StatValue } from "@/components/public/landing/StatValue";
import { Container } from "@/components/public/layout/Container";
import { ABOUT_NETWORK } from "@/contants/public/about";
import { countTo } from "@/lib/count";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import type { GlobeScene } from "@/lib/three/globe-scene";

const { items } = ABOUT_NETWORK;

/** Panjang scroll yang dipakai untuk seluruh urutan, dalam kelipatan tinggi layar. */
const SCROLL_LENGTH = `+=${items.length * 90}%`;

/**
 * Jaringan 180DC sebagai cerita yang mengikuti scroll. Di layar lebar tanpa reduced motion, seksi
 * ini di-pin: GSAP mengganti panel angka raksasa satu per satu dan menyuruh globe 3D berputar ke
 * wilayah berikutnya (`focus`). Di layar kecil atau reduced motion tidak ada pin dan tidak ada
 * globe: keempat angka tampil sebagai ubin biasa dengan hitung naik. Panel besar bersifat dekoratif
 * (aria-hidden) karena isinya sama dengan ubin.
 */
export function AboutGlobal() {
    const sectionRef = useRef<HTMLElement>(null);
    const globeRef = useRef<GlobeScene | null>(null);

    useLayoutEffect(() => {
        const section = sectionRef.current;

        if (!section || prefersReducedMotion()) {
            return;
        }

        const media = gsap.matchMedia();

        media.add("(min-width: 1024px)", () => {
            const stage = section.querySelector<HTMLElement>("[data-stage]");
            const panels = gsap.utils.toArray<HTMLElement>("[data-panel]", section);
            const tiles = gsap.utils.toArray<HTMLElement>("[data-tile]", section);
            const bar = section.querySelector<HTMLElement>("[data-progress]");

            if (!stage || panels.length !== items.length) {
                return;
            }

            section.dataset.pinned = "true";
            gsap.set(panels, { autoAlpha: 0 });

            if (bar) {
                gsap.set(bar, { scaleX: 0 });
            }

            let current = -1;

            const show = (index: number) => {
                if (index === current) {
                    return;
                }

                const previous = current;
                current = index;

                tiles.forEach((tile, position) => tile.toggleAttribute("data-active", position === index));
                globeRef.current?.focus(items[index].focus);

                panels.forEach((panel, position) => {
                    if (position === index) {
                        gsap.fromTo(panel, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", overwrite: true });
                        const counter = panel.querySelector<HTMLElement>("[data-counter]");

                        if (counter) {
                            countTo(counter, items[position].value, 1.3);
                        }
                    } else if (position === previous) {
                        gsap.to(panel, { autoAlpha: 0, y: -40, duration: 0.35, ease: "power2.in", overwrite: true });
                    }
                });
            };

            const trigger = ScrollTrigger.create({
                trigger: stage,
                start: "top top",
                end: SCROLL_LENGTH,
                pin: true,
                anticipatePin: 1,
                onUpdate: (self) => {
                    show(Math.min(items.length - 1, Math.floor(self.progress * items.length)));

                    if (bar) {
                        gsap.set(bar, { scaleX: self.progress });
                    }
                },
            });

            show(0);

            return () => {
                trigger.kill();
                delete section.dataset.pinned;
                globeRef.current?.focus(null);
                gsap.set(bar ? [...panels, bar] : panels, { clearProps: "all" });
                tiles.forEach((tile) => tile.removeAttribute("data-active"));
            };
        });

        return () => media.revert();
    }, []);

    return (
        <section ref={sectionRef} className="group/net relative bg-muted-foreground">
            <div data-stage className="relative isolate overflow-hidden lg:flex lg:h-screen lg:items-center motion-reduce:lg:h-auto motion-reduce:lg:py-24">
                <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-40" />
                <div aria-hidden="true" className="absolute -top-24 -left-24 -z-10 size-96 rounded-full bg-primary/20 blur-3xl" />
                <div aria-hidden="true" className="absolute -right-24 -bottom-32 -z-10 size-[30rem] rounded-full bg-foreground/30 blur-3xl" />

                <Globe3D
                    controllerRef={globeRef}
                    followScroll={false}
                    placement={{ offsetX: 0.2, offsetY: 0, scale: 0.86 }}
                    className="absolute inset-y-0 right-0 -z-5 hidden h-full w-[55%] lg:block"
                />

                <Container className="relative py-16 lg:py-0 lg:pt-24">
                    <div className="flex flex-col gap-10 lg:max-w-[34rem]">
                        <SectionHeader title={ABOUT_NETWORK.title} accent={ABOUT_NETWORK.accent} tone="dark" />

                        <div aria-hidden="true" className="relative hidden h-60 group-data-[pinned=true]/net:block">
                            {items.map(({ value, label, caption }) => (
                                <div key={label} data-panel className="absolute inset-0 flex flex-col justify-center gap-3">
                                    <p
                                        data-counter
                                        className="glow-text text-7xl leading-none font-extrabold tracking-tight text-primary tabular-nums xl:text-8xl"
                                    >
                                        {value}
                                    </p>
                                    <p className="text-2xl font-bold text-white">{label}</p>
                                    <p className="max-w-md text-base leading-7 text-white/80">{caption}</p>
                                </div>
                            ))}
                        </div>

                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                            {items.map(({ value, label, icon: Icon }) => (
                                <li
                                    key={label}
                                    data-tile
                                    className="flex min-w-0 flex-col gap-1.5 rounded-2xl border border-white/15 bg-white/8 p-3.5 text-white backdrop-blur-sm transition-colors duration-500 data-[active]:border-primary data-[active]:bg-primary/25 motion-reduce:transition-none"
                                >
                                    <Icon className="size-4 text-primary" aria-hidden="true" />
                                    <StatValue value={value} className="text-xl font-extrabold tracking-tight lg:text-[1.35rem] xl:text-2xl" />
                                    <p className="text-[11px] leading-4 font-semibold text-white/80">{label}</p>
                                </li>
                            ))}
                        </ul>

                        <span aria-hidden="true" className="hidden h-1 overflow-hidden rounded-full bg-white/15 group-data-[pinned=true]/net:block">
                            <span data-progress className="block h-full origin-left rounded-full bg-primary" />
                        </span>
                    </div>
                </Container>
            </div>
        </section>
    );
}
