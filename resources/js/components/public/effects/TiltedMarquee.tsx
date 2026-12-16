import { useRef } from 'react';
import { useLoopMarquee } from '@/hooks/public/useLoopMarquee';
import { cn } from '@/lib/utils';

type TiltedMarqueeProps = {
    items: string[];
    className?: string;
};

type BandProps = {
    items: string[];
    direction: -1 | 1;
    className: string;
};

/** Satu paruh trek: daftar diulang agar cukup lebar untuk layar lebar, lalu digandakan di `Band`. */
function Half({ items }: { items: string[] }) {
    return (
        <ul className="flex shrink-0 items-center" aria-hidden="true">
            {[...items, ...items].map((item, index) => (
                <li key={`${item}-${index}`} className="flex items-center text-xl font-extrabold tracking-tight whitespace-nowrap sm:text-3xl">
                    {item}
                    <span className="mx-6 size-2 rounded-full bg-white/70 sm:mx-9 sm:size-2.5" />
                </li>
            ))}
        </ul>
    );
}

function Band({ items, direction, className }: BandProps) {
    return (
        <div className={cn('-mx-[6%] w-[112%] py-3.5 text-white shadow-xl sm:py-5', className)}>
            <div data-marquee-row data-direction={direction} className="flex w-max will-change-transform">
                <Half items={items} />
                <Half items={items} />
            </div>
        </div>
    );
}

/**
 * Dua pita miring yang saling menumpuk dengan teks bergulir berlawanan arah, seperti pita
 * "Unlock your organisation's potential" di situs 180DC global. Kecepatan dan kemiringan teks
 * bereaksi pada scroll (`useLoopMarquee`); statis pada reduced motion.
 */
export function TiltedMarquee({ items, className }: TiltedMarqueeProps) {
    const ref = useRef<HTMLDivElement>(null);
    useLoopMarquee(ref, items.length);

    if (items.length === 0) {
        return null;
    }

    return (
        <div ref={ref} className={cn('relative isolate overflow-hidden bg-background py-10 sm:py-16', className)}>
            <p className="sr-only">{items.join(', ')}</p>
            <Band items={items} direction={-1} className="-rotate-[2.4deg] bg-primary" />
            <Band items={[...items].reverse()} direction={1} className="-mt-2 rotate-[1.8deg] bg-foreground sm:-mt-3" />
        </div>
    );
}
