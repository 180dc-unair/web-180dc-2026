import { useMemo, useRef } from 'react';
import { LANDING_PARTNERS } from '@/contants/public/landing';
import { useClients } from '@/hooks/public/useClients';
import { useLoopMarquee } from '@/hooks/public/useLoopMarquee';
import { Skeleton } from '@/components/ui/skeleton';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Client } from '@/types/public';
import { Container } from '../layout/Container';

function PartnerTile({ client, hidden }: { client: Client; hidden: boolean }) {
    const body = (
        <>
            <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
                {client.logo ? (
                    <img src={client.logo.url} alt="" loading="lazy" className="max-h-full w-auto object-contain" />
                ) : (
                    <span className="text-sm font-extrabold text-primary">{getInitials(client.name)}</span>
                )}
            </span>
            <span className="text-lg font-bold text-white">{client.name}</span>
        </>
    );
    const className = cn(
        'ab ab--hover flex shrink-0 items-center gap-4 rounded-2xl bg-white/5 px-5 py-3.5 whitespace-nowrap backdrop-blur-sm',
        'transition-[transform,background-color] duration-300 hover:-translate-y-1 hover:scale-105 hover:bg-white/10 motion-reduce:transition-none',
        // Salinan untuk loop mulus disembunyikan pada reduced motion (susunan statis).
        hidden && 'motion-reduce:hidden',
    );

    return client.website_url ? (
        <a href={client.website_url} target="_blank" rel="noopener noreferrer" aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined} className={className}>
            {body}
        </a>
    ) : (
        <div aria-hidden={hidden || undefined} className={className}>
            {body}
        </div>
    );
}

export function LandingPartners() {
    const rootRef = useRef<HTMLDivElement>(null);
    const clientsQuery = useClients(LANDING_PARTNERS.limit);
    const clients = clientsQuery.data ?? [];

    // Baris kedua memakai urutan terbalik agar dua baris tidak tampak sejajar.
    const rows = useMemo(() => [clients, [...clients].reverse()], [clients]);

    useLoopMarquee(rootRef, clients.length > 0 ? rows.length : 0);

    // Tanpa mitra dari server, bagian ini tidak ditampilkan (tidak ada nama cadangan).
    if (clientsQuery.isSuccess && clients.length === 0) {
        return null;
    }

    return (
        <section id="partners" aria-labelledby="partners-heading" className="relative isolate scroll-mt-36 overflow-hidden bg-muted-foreground py-14">
            <div aria-hidden="true" className="bg-dots absolute inset-0 -z-10 opacity-30" />
            <div aria-hidden="true" className="absolute top-1/2 left-1/2 -z-10 h-64 w-[60rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl" />

            <Container className="flex flex-col items-center gap-9">
                <h2 id="partners-heading" className="text-2xl font-extrabold tracking-tight text-white lg:text-4xl">
                    {LANDING_PARTNERS.badge}
                </h2>
            </Container>

            <div ref={rootRef} className="mt-9 flex flex-col gap-4">
                {clientsQuery.isPending && <Skeleton className="mx-auto h-20 w-full max-w-4xl bg-white/10" aria-label="Memuat mitra" />}

                {clientsQuery.isError && <p className="text-center text-sm text-white/70">Partners could not be loaded.</p>}

                {clients.length > 0 &&
                    rows.map((row, rowIndex) => (
                        <div key={rowIndex} className="fade-sides overflow-hidden py-2">
                            <ul
                                data-marquee-row
                                data-direction={rowIndex % 2 === 0 ? -1 : 1}
                                className="flex w-max gap-4 pr-4 will-change-transform motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center"
                            >
                                {[...row, ...row].map((client, index) => (
                                    <li key={`${rowIndex}-${client.id}-${index}`} className="contents">
                                        <PartnerTile client={client} hidden={index >= row.length} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
            </div>
        </section>
    );
}
