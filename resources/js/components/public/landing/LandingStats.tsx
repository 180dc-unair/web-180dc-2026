import { useRef } from 'react';
import { LANDING_STATS } from '@/contants/public/landing';
import { useClientList } from '@/hooks/public/useClients';
import { useEvents } from '@/hooks/public/useEvents';
import { useReveal } from '@/hooks/public/useReveal';
import { useServices } from '@/hooks/public/useServices';
import { useTeamMembers } from '@/hooks/public/useTeam';
import { Skeleton } from '@/components/ui/skeleton';
import { Container } from '../layout/Container';
import { StatValue } from './StatValue';

/**
 * Setiap angka adalah `meta.total` dari endpoint publik yang bersangkutan, bukan klaim yang
 * ditulis manual. Selama memuat tampil skeleton; bila gagal, angka disembunyikan.
 */
function useLandingTotals(): Record<(typeof LANDING_STATS)[number]['key'], { pending: boolean; total: number | null }> {
    const services = useServices({ per_page: 1 });
    const partners = useClientList(1);
    const team = useTeamMembers(1);
    const events = useEvents(1);

    const read = (query: { isPending: boolean; data?: { meta: { total: number } } }) => ({
        pending: query.isPending,
        total: query.data?.meta.total ?? null,
    });

    return { services: read(services), partners: read(partners), team: read(team), events: read(events) };
}

export function LandingStats() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);
    const totals = useLandingTotals();

    return (
        <section ref={sectionRef} className="relative isolate overflow-hidden bg-primary">
            <div aria-hidden="true" className="bg-dots fade-bottom absolute inset-0 -z-10 opacity-60" />
            <Container className="py-12 lg:py-16">
                <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                    {LANDING_STATS.map(({ key, label, icon: Icon }) => {
                        const { pending, total } = totals[key];

                        return (
                            <li
                                key={key}
                                data-reveal
                                className="ab ab--hover ab--on-primary flex flex-col items-center gap-3 rounded-2xl bg-white/10 px-4 py-7 text-center text-white backdrop-blur-sm transition-transform hover:-translate-y-1 motion-reduce:transition-none"
                            >
                                <span className="flex size-11 items-center justify-center rounded-full bg-white/20">
                                    <Icon className="size-5" aria-hidden="true" />
                                </span>
                                {pending ? (
                                    <Skeleton className="h-10 w-16 bg-white/25" />
                                ) : (
                                    <StatValue value={total === null ? '–' : String(total)} />
                                )}
                                <p className="eyebrow text-white/85">{label}</p>
                            </li>
                        );
                    })}
                </ul>
            </Container>
        </section>
    );
}
