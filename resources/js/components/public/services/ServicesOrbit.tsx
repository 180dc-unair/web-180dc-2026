import { useEffect, useMemo, useRef, useState } from "react";
import type { CategoryTab } from "./CategoryTabs";

type ServicesOrbitProps = {
    total: number | null;
    pending: boolean;
    categories: CategoryTab[];
    onPick: (value: string) => void;
};

type PositionedCategory = {
    category: CategoryTab;
    index: number;
    offset: number;
};

const getCircularOffset = (
    index: number,
    activeIndex: number,
    length: number,
) => {
    if (length <= 1) return 0;

    let offset = index - activeIndex;
    const half = Math.floor(length / 2);

    if (offset > half) offset -= length;
    if (offset < -half) offset += length;

    return offset;
};

export function ServicesOrbit({
    total,
    pending,
    categories,
    onPick,
}: ServicesOrbitProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setActiveIndex((current) => {
            if (categories.length === 0) return 0;
            return Math.min(current, categories.length - 1);
        });
    }, [categories.length]);

    useEffect(() => {
        const section = sectionRef.current;

        if (!section || typeof IntersectionObserver === "undefined") {
            setIsVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => setIsVisible(entry.isIntersecting),
            { threshold: 0.18 },
        );

        observer.observe(section);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (categories.length < 2 || isPaused || !isVisible) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const interval = window.setInterval(() => {
            setActiveIndex((current) => (current + 1) % categories.length);
        }, 5200);

        return () => window.clearInterval(interval);
    }, [categories.length, isPaused, isVisible]);

    const activeCategory = categories[activeIndex] ?? categories[0];

    const positionedCategories = useMemo<PositionedCategory[]>(() => {
        if (categories.length === 0) return [];

        return categories
            .map((category, index) => ({
                category,
                index,
                offset: getCircularOffset(index, activeIndex, categories.length),
            }))
            .filter(({ offset }) => Math.abs(offset) <= 2)
            .sort((a, b) => Math.abs(b.offset) - Math.abs(a.offset));
    }, [categories, activeIndex]);

    const selectCategory = (index: number) => {
        const category = categories[index];
        if (!category) return;

        setActiveIndex(index);
        onPick(category.value);
    };

    const move = (direction: -1 | 1) => {
        if (categories.length === 0) return;

        const nextIndex =
            (activeIndex + direction + categories.length) % categories.length;

        selectCategory(nextIndex);
    };

    return (
        <section
            ref={sectionRef}
            className="services-experience relative isolate w-full overflow-hidden text-white"
            aria-labelledby="services-experience-title"
        >
            <style>{`
                .services-experience {
                    --services-green: #72bb0e;
                    --services-green-light: #a5e64c;
                    --services-blue: #4058c2;
                    --services-navy: #102b50;
                    --services-ink: #102d50;
                    --services-white: #fafff5;

                    background:
                        radial-gradient(
                            ellipse at 76% 38%,
                            rgba(255,255,255,.13),
                            transparent 34%
                        ),
                        linear-gradient(
                            115deg,
                            #78C51C 0%,
                            #69B714 52%,
                            #86C72D 100%
                        );
                }

                .services-experience::before,
                .services-experience::after {
                    content: "";
                    position: absolute;
                    pointer-events: none;
                    z-index: -1;
                    border-radius: 9999px;
                }

                .services-experience::before {
                    width: 31rem;
                    height: 31rem;
                    top: -15rem;
                    right: 10%;
                    border: 1px solid rgba(255,255,255,.18);
                    box-shadow:
                        0 0 0 34px rgba(255,255,255,.035),
                        0 0 0 72px rgba(255,255,255,.025);
                }

                .services-experience::after {
                    width: 25rem;
                    height: 25rem;
                    bottom: -17rem;
                    left: 17%;
                    background: rgba(255,255,255,.08);
                    filter: blur(60px);
                }

                .services-card-stage {
                    perspective: 1500px;
                    perspective-origin: 50% 45%;
                    transform-style: preserve-3d;
                    isolation: isolate;
                }

                .services-card-floor {
                    position: absolute;
                    left: 50%;
                    bottom: 5%;
                    width: min(78%, 430px);
                    height: 56px;
                    border-radius: 50%;
                    background: rgba(12, 44, 21, .34);
                    filter: blur(22px);
                    transform: translateX(-50%) rotateX(68deg);
                    pointer-events: none;
                }

                .services-3d-card {
                    position: absolute;
                    left: 50%;
                    top: 49%;
                    width: min(76%, 430px);
                    height: 420px;
                    overflow: hidden;
                    border: 1px solid rgba(255,255,255,.2);
                    border-radius: 30px;
                    color: white;
                    text-align: left;
                    transform-style: preserve-3d;
                    backface-visibility: hidden;

                    background:
                        radial-gradient(
                            circle at 82% 14%,
                            rgba(125, 190, 255, .22),
                            transparent 32%
                        ),
                        radial-gradient(
                            circle at 12% 92%,
                            rgba(137, 220, 67, .18),
                            transparent 36%
                        ),
                        linear-gradient(
                            145deg,
                            #1d4774 0%,
                            #102e56 48%,
                            #0a203e 100%
                        );

                    box-shadow:
                        0 38px 72px rgba(10, 38, 20, .34),
                        0 12px 24px rgba(8, 33, 18, .2),
                        inset 0 1px 0 rgba(255,255,255,.23);

                    transition:
                        transform 850ms cubic-bezier(.2,.75,.18,1),
                        opacity 700ms ease,
                        filter 700ms ease,
                        box-shadow 700ms ease;

                    cursor: pointer;
                    will-change: transform;
                }

                .services-3d-card::before {
                    content: "";
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    opacity: .52;

                    background-image:
                        linear-gradient(
                            rgba(255,255,255,.045) 1px,
                            transparent 1px
                        ),
                        linear-gradient(
                            90deg,
                            rgba(255,255,255,.045) 1px,
                            transparent 1px
                        );

                    background-size: 34px 34px;
                    mask-image: linear-gradient(
                        135deg,
                        black,
                        transparent 82%
                    );
                }

                .services-3d-card::after {
                    content: "";
                    position: absolute;
                    inset: 1px;
                    border: 1px solid rgba(255,255,255,.09);
                    border-radius: 29px;
                    pointer-events: none;
                }

                .services-3d-card[data-active="true"]:hover {
                    box-shadow:
                        0 48px 88px rgba(10, 38, 20, .4),
                        0 0 0 1px rgba(196,255,126,.3),
                        inset 0 1px 0 rgba(255,255,255,.3);
                }

                .services-card-orb {
                    position: absolute;
                    width: 210px;
                    height: 210px;
                    right: -18px;
                    top: 82px;
                    border: 1px solid rgba(190,255,137,.3);
                    border-radius: 50%;

                    transform:
                        translateZ(24px)
                        rotateX(68deg)
                        rotateZ(-24deg);

                    box-shadow:
                        0 0 0 18px rgba(145,218,82,.035),
                        0 0 0 38px rgba(145,218,82,.025);

                    pointer-events: none;
                }

                .services-card-orb::before,
                .services-card-orb::after {
                    content: "";
                    position: absolute;
                    inset: 16%;
                    border: 1px solid rgba(190,255,137,.2);
                    border-radius: 50%;
                    transform: rotateY(68deg);
                }

                .services-card-orb::after {
                    inset: 28%;
                    border-color: rgba(255,255,255,.22);
                    transform: rotateY(-68deg) rotateZ(38deg);
                }

                .services-card-glow {
                    position: absolute;
                    width: 170px;
                    height: 170px;
                    right: 12px;
                    top: 104px;
                    border-radius: 50%;
                    background: rgba(114,187,14,.25);
                    filter: blur(42px);
                    pointer-events: none;
                    transform: translateZ(12px);
                }

                .services-floating {
                    animation: services-float 7s ease-in-out infinite;
                }

                .services-floating-delay {
                    animation: services-float 8s ease-in-out -2.5s infinite;
                }

                .services-orbit-dot {
                    animation: services-orbit 11s linear infinite;
                    transform-origin: 50% 50%;
                }

                @keyframes services-float {
                    0%, 100% {
                        transform: translate3d(0, 0, 0) rotate(-2deg);
                    }

                    50% {
                        transform: translate3d(0, -12px, 0) rotate(1deg);
                    }
                }

                @keyframes services-orbit {
                    from {
                        transform: rotate(0deg) translateX(95px) rotate(0deg);
                    }

                    to {
                        transform: rotate(360deg) translateX(95px) rotate(-360deg);
                    }
                }

                @media (max-width: 767px) {
                    .services-3d-card {
                        width: min(78%, 390px);
                        height: 390px;
                        border-radius: 26px;
                    }

                    .services-3d-card::after {
                        border-radius: 25px;
                    }

                    .services-card-orb {
                        width: 170px;
                        height: 170px;
                        top: 76px;
                        right: -22px;
                    }

                    .services-card-glow {
                        width: 140px;
                        height: 140px;
                        top: 92px;
                    }
                }

                @media (max-width: 480px) {
                    .services-3d-card {
                        width: 82%;
                        height: 370px;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .services-floating,
                    .services-floating-delay,
                    .services-orbit-dot {
                        animation: none !important;
                    }

                    .services-3d-card {
                        transition-duration: 0ms;
                        will-change: auto;
                    }
                }
            `}</style>

            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute left-[4%] top-[18%] h-2 w-2 rounded-full bg-white/80 shadow-[0_0_18px_rgba(255,255,255,.9)]" />

                <div className="absolute right-[9%] top-[17%] h-3 w-3 rounded-full border border-white/75" />

                <div className="absolute right-[10%] top-[17.5%] h-8 w-8 rounded-full border border-white/30" />

                <div className="absolute bottom-[14%] left-[47%] h-1.5 w-1.5 rounded-full bg-white/80" />

                <div className="absolute left-[9%] top-[62%] h-24 w-24 rounded-full border border-white/10" />
            </div>

            <div className="relative mx-auto grid min-h-[640px] w-full max-w-[1440px] items-center gap-8 px-5 py-16 sm:px-8 md:grid-cols-[.92fr_1.08fr] md:gap-3 md:px-12 lg:min-h-[690px] lg:px-16 xl:px-20">

                {/* LEFT CONTENT */}
                <div className="relative z-20 max-w-[610px] py-4 md:py-8">

                    <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 shadow-[0_8px_30px_rgba(23,63,14,.1)] backdrop-blur-md">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D9FF9B] opacity-60" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D9FF9B]" />
                        </span>

                        <span className="text-[10px] font-bold tracking-[.2em] text-white/95 sm:text-[11px]">
                            180 DEGREES CONSULTING · UNAIR
                        </span>
                    </div>

                    <p className="mb-3 text-sm font-semibold tracking-[.12em] text-white/85 sm:text-base">
                        practical, pro-bono, student-led
                    </p>

                    <h1
                        id="services-experience-title"
                        className="max-w-[650px] text-[2.8rem] font-extrabold leading-[1.04] tracking-[-.055em] text-white drop-shadow-[0_8px_22px_rgba(28,81,13,.16)] sm:text-6xl lg:text-[4.55rem]"
                    >
                        Consulting
                        <span className="block text-[#F2FFE2]">
                            Services.
                        </span>
                    </h1>

                    <p className="mt-6 max-w-[535px] text-sm leading-7 text-white/90 sm:text-base sm:leading-8">
                        From strategy to operations, research, and marketing:
                        structured support for non-profits, social
                        organizations, MSMEs, and social enterprises.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                activeCategory && selectCategory(activeIndex)
                            }
                            disabled={!activeCategory}
                            className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#5E9E0A] shadow-[0_12px_30px_rgba(25,76,15,.18)] transition duration-300 hover:-translate-y-1 hover:bg-[#F3FFE5] hover:shadow-[0_18px_34px_rgba(25,76,15,.22)] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Browse Services

                            <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">
                                →
                            </span>
                        </button>

                        <a
                            href="/about"
                            className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/55 bg-white/[.08] px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-white hover:bg-white/15"
                        >
                            About Us
                        </a>
                    </div>

                    <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-bold tracking-[.16em] text-white/75 sm:text-[11px]">
                        <span>#LeadIntegrity</span>
                        <span>#ConquerComplexity</span>
                    </div>

                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-white/20 pt-7">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/10 text-xl text-white shadow-inner backdrop-blur-md">
                                ↗
                            </div>

                            <div>
                                <p className="text-[9px] font-bold tracking-[.18em] text-white/65">
                                    OUR ECOSYSTEM
                                </p>

                                <div className="mt-0.5 flex items-baseline gap-2">
                                    {pending ? (
                                        <span className="inline-block h-7 w-12 animate-pulse rounded-md bg-white/25" />
                                    ) : (
                                        <span className="text-2xl font-extrabold leading-none tracking-tight text-white">
                                            {total === null ? "—" : total}
                                        </span>
                                    )}

                                    <span className="text-[10px] font-semibold tracking-[.1em] text-white/80">
                                        CONSULTING SERVICES
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="hidden h-10 w-px bg-white/25 sm:block" />

                        <div>
                            <p className="text-[9px] font-bold tracking-[.18em] text-[#E6FFB9]">
                                OUR APPROACH
                            </p>

                            <p className="mt-1 text-[10px] font-semibold tracking-[.12em] text-white/75">
                                INSIGHT · STRATEGY · IMPACT
                            </p>
                        </div>
                    </div>

                    {categories.length > 0 && (
                        <div
                            className="mt-8 flex max-w-[590px] flex-wrap gap-2"
                            aria-label="Service categories"
                        >
                            {categories.map((category, index) => (
                                <button
                                    key={category.value}
                                    type="button"
                                    onClick={() => selectCategory(index)}
                                    aria-pressed={index === activeIndex}
                                    className={`rounded-full border px-3.5 py-2 text-[10px] font-semibold transition duration-300 ${
                                        index === activeIndex
                                            ? "border-white bg-white text-[#4D8610] shadow-[0_6px_18px_rgba(20,66,12,.15)]"
                                            : "border-white/30 bg-white/[.08] text-white/90 hover:border-white/70 hover:bg-white/15"
                                    }`}
                                >
                                    {category.label}

                                    <span className="ml-2 opacity-65">
                                        {category.count ?? 0}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* RIGHT 3D SERVICE DECK */}
                <div
                    className="relative z-10 mx-auto flex w-full max-w-[690px] flex-col items-center md:ml-auto"
                    onPointerEnter={() => setIsPaused(true)}
                    onPointerLeave={() => setIsPaused(false)}
                    onFocusCapture={() => setIsPaused(true)}
                    onBlurCapture={() => setIsPaused(false)}
                >
                    <div className="mb-4 flex w-full items-center justify-between px-4 sm:px-8">
                        <div className="flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3.5 py-2 backdrop-blur-md">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#E2FFAE] shadow-[0_0_10px_rgba(226,255,174,.8)]" />

                            <span className="text-[9px] font-bold tracking-[.18em] text-white/90">
                                OUR SERVICE COLLECTION
                            </span>
                        </div>

                        <div className="hidden items-center gap-2 rounded-full border border-white/20 bg-white/[.07] px-3.5 py-2 backdrop-blur-md sm:flex">
                            <span className="text-[9px] font-semibold tracking-[.15em] text-white/65">
                                STUDENT-LED
                            </span>

                            <span className="h-1 w-1 rounded-full bg-white/50" />

                            <span className="text-[9px] font-semibold tracking-[.15em] text-white/90">
                                GLOBAL IMPACT
                            </span>
                        </div>
                    </div>

                    <div className="services-card-stage relative h-[480px] w-full sm:h-[535px]">
                        <div className="services-card-floor" />

                        <div className="services-floating absolute left-[8%] top-[11%] z-30 hidden rounded-2xl border border-white/25 bg-white/90 px-4 py-3 text-[#315B20] shadow-[0_18px_38px_rgba(15,55,14,.18)] backdrop-blur-xl sm:block">
                            <p className="text-[8px] font-bold tracking-[.2em] text-[#6A9E38]">
                                THE 180DC MINDSET
                            </p>

                            <p className="mt-1 text-xs font-extrabold">
                                Lead with purpose.
                            </p>
                        </div>

                        <div className="services-floating-delay absolute right-[7%] top-[19%] z-30 hidden rounded-2xl border border-white/20 bg-[#E8F7D8] px-4 py-3 text-[#294C22] shadow-[0_18px_38px_rgba(15,55,14,.16)] sm:block">
                            <p className="text-[8px] font-bold tracking-[.18em] text-[#6C9D3B]">
                                FROM INSIGHT
                            </p>

                            <p className="mt-1 text-xs font-extrabold">
                                To real impact.
                            </p>
                        </div>

                        <div className="absolute left-1/2 top-[49%] z-0 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 sm:h-[390px] sm:w-[390px]">
                            <div className="absolute inset-[9%] rounded-full border border-dashed border-white/20" />

                            <div className="absolute inset-[21%] rounded-full border border-white/10" />

                            <span className="services-orbit-dot absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E7FFB9] shadow-[0_0_22px_rgba(231,255,185,.9)]" />
                        </div>

                        {positionedCategories.length > 0 ? (
                            positionedCategories.map(
                                ({ category, index, offset }) => {
                                    const Icon = category.icon;
                                    const distance = Math.abs(offset);
                                    const isActive = offset === 0;

                                    const x = offset * 29;
                                    const y = distance * 5;
                                    const z = -distance * 118;
                                    const rotateY = offset * -17;
                                    const rotateZ = offset * -2.3;
                                    const scale = 1 - distance * 0.105;
                                    const opacity = 1 - distance * 0.2;

                                    return (
                                        <button
                                            key={`${category.value}-${index}`}
                                            type="button"
                                            onClick={() => selectCategory(index)}
                                            aria-label={`Explore ${category.label}, ${category.count ?? 0} services`}
                                            aria-pressed={isActive}
                                            data-active={isActive}
                                            className="services-3d-card group focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E2FFAE] focus-visible:ring-offset-4 focus-visible:ring-offset-[#68B20C]"
                                            style={{
                                                zIndex: 20 - distance,
                                                opacity,
                                                filter: isActive
                                                    ? "saturate(1)"
                                                    : "saturate(.72)",
                                                transform: `translate(-50%, -50%) translate3d(${x}%, ${y}px, ${z}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                                            }}
                                        >
                                            <div className="services-card-glow" />
                                            <div className="services-card-orb" />

                                            <div
                                                className="relative z-10 flex h-full flex-col p-6 sm:p-8"
                                                style={{
                                                    transform: "translateZ(34px)",
                                                }}
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[11px] font-black tracking-tight text-[#DFFFAD]">
                                                            180°
                                                        </span>

                                                        <span className="text-[9px] font-bold tracking-[.2em] text-white/75">
                                                            CONSULTING
                                                        </span>
                                                    </div>

                                                    <span className="rounded-full border border-white/15 bg-white/[.08] px-3 py-1.5 text-[9px] font-bold tracking-[.14em] text-white/65">
                                                        {String(index + 1).padStart(2, "0")} / {String(categories.length).padStart(2, "0")}
                                                    </span>
                                                </div>

                                                <div className="mt-10 flex items-center gap-3">
                                                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C8F59D]/35 bg-[#9DDB55]/15 text-[#DFFFAD] shadow-[0_8px_30px_rgba(132,205,66,.12)] sm:h-16 sm:w-16">
                                                        {Icon ? (
                                                            <Icon
                                                                className="h-7 w-7"
                                                                aria-hidden="true"
                                                            />
                                                        ) : (
                                                            <span className="text-2xl font-black">
                                                                ✳
                                                            </span>
                                                        )}
                                                    </span>

                                                    <div>
                                                        <p className="text-[9px] font-bold tracking-[.2em] text-[#BCEB83]">
                                                            SERVICE CATEGORY
                                                        </p>

                                                        <p className="mt-1 text-[10px] font-medium tracking-[.08em] text-white/55">
                                                            EXPLORE OUR EXPERTISE
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="relative z-10 mt-7 max-w-[290px]">
                                                    <h2 className="line-clamp-2 text-[2rem] font-extrabold leading-[1.08] tracking-[-.045em] text-white sm:text-[2.45rem]">
                                                        {category.label}
                                                    </h2>

                                                    <p className="mt-3 max-w-[260px] text-xs leading-6 text-white/65 sm:text-sm">
                                                        Practical insights and structured recommendations designed to move your organization forward.
                                                    </p>
                                                </div>

                                                <div className="mt-auto flex items-end justify-between gap-4 border-t border-white/15 pt-5">
                                                    <div>
                                                        <p className="text-[8px] font-bold tracking-[.2em] text-white/45">
                                                            AVAILABLE OFFERINGS
                                                        </p>

                                                        <div className="mt-1 flex items-baseline gap-2">
                                                            <span className="text-3xl font-extrabold leading-none tracking-tight text-white">
                                                                {category.count ?? 0}
                                                            </span>

                                                            <span className="text-[10px] font-semibold tracking-[.1em] text-white/55">
                                                                SERVICES
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C7F69A]/45 bg-[#A5DE62]/15 text-xl text-[#DFFFAD] transition duration-300 group-hover:translate-x-1 group-hover:bg-[#B5EB77]/25">
                                                        ↗
                                                    </span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                },
                            )
                        ) : (
                            <div className="absolute left-1/2 top-1/2 flex h-[360px] w-[min(82%,390px)] -translate-x-1/2 -translate-y-1/2 flex-col justify-between rounded-[30px] border border-white/20 bg-[#102E56] p-8 shadow-2xl">
                                <span className="text-xs font-bold tracking-[.2em] text-[#DFFFAD]">
                                    180° CONSULTING
                                </span>

                                <div>
                                    <h2 className="text-3xl font-extrabold">
                                        Explore our services.
                                    </h2>

                                    <p className="mt-3 text-sm leading-6 text-white/65">
                                        Our consulting team helps organizations
                                        turn complex challenges into practical
                                        solutions.
                                    </p>
                                </div>

                                <span className="text-xs font-semibold tracking-[.15em] text-[#DFFFAD]">
                                    INSIGHT · STRATEGY · IMPACT
                                </span>
                            </div>
                        )}

                        {/* CAROUSEL NAVIGATION */}
                        <div className="absolute bottom-[1%] left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/25 bg-[#17452A]/55 px-3 py-2 shadow-[0_12px_34px_rgba(15,53,13,.2)] backdrop-blur-xl">
                            <button
                                type="button"
                                onClick={() => move(-1)}
                                disabled={categories.length < 2}
                                aria-label="Previous service category"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                                ‹
                            </button>

                            <div
                                className="flex items-center gap-1.5"
                                aria-label={`Category ${categories.length ? activeIndex + 1 : 0} of ${categories.length}`}
                            >
                                {categories.map((category, index) => (
                                    <button
                                        key={category.value}
                                        type="button"
                                        onClick={() => selectCategory(index)}
                                        aria-label={`Show ${category.label}`}
                                        aria-current={
                                            index === activeIndex
                                                ? "true"
                                                : undefined
                                        }
                                        className={`h-1.5 rounded-full transition-all duration-500 ${
                                            index === activeIndex
                                                ? "w-7 bg-[#E4FFB4]"
                                                : "w-1.5 bg-white/45 hover:bg-white/80"
                                        }`}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={() => move(1)}
                                disabled={categories.length < 2}
                                aria-label="Next service category"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                                ›
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 flex w-full items-center justify-between px-4 sm:px-8">
                        <span className="text-[8px] font-bold tracking-[.18em] text-white/60 sm:text-[9px]">
                            INTERACTIVE SERVICE DECK
                        </span>

                        <span className="text-[8px] font-bold tracking-[.18em] text-white/60 sm:text-[9px]">
                            SELECT A CARD TO EXPLORE
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}