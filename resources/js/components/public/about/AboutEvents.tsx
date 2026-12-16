import { useMemo, useRef } from "react";
import { CalendarDays, ChevronDown, MapPin } from "lucide-react";
import { EmptyState } from "@/components/public/EmptyState";
import { GlowCard } from "@/components/public/effects/GlowCard";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ABOUT_SECTIONS } from "@/contants/public/about";
import { useEvents } from "@/hooks/public/useEvents";
import { useReveal } from "@/hooks/public/useReveal";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EventItem } from "@/types/public";

function EventRow({
    event,
    past = false,
}: {
    event: EventItem;
    past?: boolean;
}) {
    const start = event.start_at ? new Date(event.start_at) : null;
    const time = start?.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <li data-reveal className="relative flex gap-4 sm:gap-5">
            <div
                className={cn(
                    "relative z-10 flex size-[4.5rem] shrink-0 flex-col items-center justify-center rounded-2xl text-white shadow-lg ring-4 ring-secondary",
                    past
                        ? "bg-muted-foreground/80"
                        : "bg-primary shadow-primary/30",
                )}
            >
                <span className="eyebrow text-[10px] tracking-widest text-white/85">
                    {start
                        ? start.toLocaleDateString("en-US", { month: "short" })
                        : "-"}
                </span>
                <span className="text-2xl leading-none font-extrabold">
                    {start ? start.getDate() : "-"}
                </span>
            </div>
            <GlowCard className="ab--light flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1.5">
                    <h3 className="text-lg leading-snug font-bold text-foreground">
                        {event.title}
                    </h3>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground/90">
                        {start && (
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {formatDate(event.start_at as string)} · {time}
                            </span>
                        )}
                        {event.location && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin className="size-4" aria-hidden="true" />
                                {event.location}
                            </span>
                        )}
                    </p>
                </div>
                <span className="shrink-0 self-start rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {event.is_paid ? formatPrice(event.price) : "Free"}
                </span>
            </GlowCard>
        </li>
    );
}

/** Garis vertikal yang menyambung blok tanggal pada daftar acara. */
const timelineClassName =
    "relative flex flex-col gap-5 before:absolute before:top-6 before:bottom-6 before:left-[2.25rem] before:w-0.5 before:-translate-x-1/2 before:rounded-full before:bg-linear-to-b before:from-primary/60 before:to-primary/5 before:content-['']";

export function AboutEvents() {
    const ref = useRef<HTMLElement>(null);
    useReveal(ref);

    const events = useEvents(12);

    const { upcoming, past } = useMemo(() => {
        const now = Date.now();
        const all = events.data?.items ?? [];

        return {
            upcoming: all.filter(
                (event) =>
                    event.start_at && new Date(event.start_at).getTime() >= now,
            ),
            past: all
                .filter(
                    (event) =>
                        event.start_at &&
                        new Date(event.start_at).getTime() < now,
                )
                .reverse(),
        };
    }, [events.data]);

    return (
        <section
            ref={ref}
            id="events"
            className="relative isolate scroll-mt-36 overflow-hidden bg-secondary py-16 lg:py-24"
        >
            <div
                aria-hidden="true"
                className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-30"
            />

            <Container className="grid grid-cols-1 gap-10 lg:grid-cols-[0.8fr_1.4fr] lg:gap-16">
                <div className="flex flex-col gap-4 lg:sticky lg:top-32 lg:self-start">
                    <SectionHeader
                        title={ABOUT_SECTIONS.events.title}
                        accent={ABOUT_SECTIONS.events.accent}
                    />
                    {events.isSuccess && (
                        <p
                            data-reveal
                            className="text-sm text-muted-foreground/85"
                        >
                            {upcoming.length} upcoming · {past.length} past
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-8">
                    {events.isPending && (
                        <Skeleton
                            className="h-32 w-full rounded-2xl"
                            aria-label="Memuat event"
                        />
                    )}

                    {events.isError && (
                        <EmptyState
                            title="Events could not be loaded"
                            description={events.error.message}
                            actions={
                                <Button
                                    onClick={() => events.refetch()}
                                    className="text-white"
                                >
                                    Try again
                                </Button>
                            }
                        />
                    )}

                    {events.isSuccess && upcoming.length === 0 && (
                        <EmptyState
                            title="No upcoming events"
                            description={
                                past.length > 0
                                    ? "There are no scheduled events right now. Past events are listed below."
                                    : "Events will appear here once they are scheduled."
                            }
                        />
                    )}

                    {upcoming.length > 0 && (
                        <ol className={timelineClassName}>
                            {upcoming.map((event) => (
                                <EventRow key={event.id} event={event} />
                            ))}
                        </ol>
                    )}

                    {past.length > 0 && (
                        <details
                            open={upcoming.length === 0 || undefined}
                            className="group/past"
                        >
                            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg text-xl font-bold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                                Past events
                                <span className="text-sm font-semibold text-muted-foreground/70">
                                    ({past.length})
                                </span>
                                <ChevronDown
                                    className="size-5 transition-transform group-open/past:rotate-180 motion-reduce:transition-none"
                                    aria-hidden="true"
                                />
                            </summary>
                            <ol
                                className={cn(
                                    timelineClassName,
                                    "mt-6 opacity-85",
                                )}
                            >
                                {past.map((event) => (
                                    <EventRow
                                        key={event.id}
                                        event={event}
                                        past
                                    />
                                ))}
                            </ol>
                        </details>
                    )}
                </div>
            </Container>
        </section>
    );
}
