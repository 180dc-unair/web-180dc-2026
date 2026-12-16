import { useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useSplitHeading } from '@/hooks/public/useSplitHeading';
import { cn } from '@/lib/utils';
import type { NavLink } from '@/types/public';

type SectionHeaderProps = {
    /** Judul lengkap; bila diakhiri `accent`, bagian itu diberi warna aksen. */
    title: string;
    accent?: string;
    tone?: 'light' | 'dark';
    align?: 'left' | 'center';
    action?: NavLink;
    className?: string;
};

export function splitTitle(title: string, accent?: string): [string, string] {
    if (accent && title.endsWith(accent)) {
        return [title.slice(0, -accent.length).trimEnd(), accent];
    }

    return [title, ''];
}

export function SectionHeader({ title, accent, tone = 'light', align = 'left', action, className }: SectionHeaderProps) {
    const [lead, highlighted] = splitTitle(title, accent);
    const centered = align === 'center';
    const headingRef = useRef<HTMLHeadingElement>(null);
    useSplitHeading(headingRef);

    return (
        <div
            className={cn(
                'flex gap-4',
                centered ? 'flex-col items-center text-center' : 'flex-col items-start justify-between sm:flex-row sm:items-end',
                className,
            )}
        >
            <div className={cn('flex flex-col gap-3', centered && 'items-center')}>
                <h2
                    ref={headingRef}
                    className={cn(
                        'text-3xl leading-tight font-extrabold tracking-tight lg:text-5xl lg:leading-[1.1]',
                        tone === 'dark' ? 'text-white' : 'text-muted-foreground',
                    )}
                >
                    {lead}
                    {highlighted && (
                        <>
                            {' '}
                            <span className={cn('text-primary', tone === 'dark' && 'glow-text')}>{highlighted.replace(/ /g, '\u00A0')}</span>
                        </>
                    )}
                </h2>
            </div>

            {action && (
                <Link
                    href={action.href}
                    data-reveal
                    className="group ab ab--hover inline-flex shrink-0 items-center gap-2 rounded-full bg-primary/10 px-5 py-2.5 text-sm font-bold text-primary transition-colors outline-none hover:bg-primary/15 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                    {action.label}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                </Link>
            )}
        </div>
    );
}
