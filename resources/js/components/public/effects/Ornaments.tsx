import { useId, type CSSProperties, type PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';

/**
 * Ornamen bergaya stiker. Semuanya dekoratif (aria-hidden) dan mewarisi warna dari
 * `currentColor`, sehingga palet ditentukan oleh kelas teks pemakainya (mis. `text-primary`).
 */

type OrnamentProps = {
    className?: string;
    style?: CSSProperties;
};

/** Dua cincin saling bertaut. */
export function RingsOrnament({ className, style }: OrnamentProps) {
    return (
        <svg aria-hidden="true" viewBox="0 0 180 110" fill="none" className={cn('pointer-events-none', className)} style={style}>
            <g stroke="currentColor" strokeWidth="6" strokeLinecap="round">
                <ellipse cx="78" cy="58" rx="62" ry="26" transform="rotate(-14 78 58)" />
                <ellipse cx="102" cy="52" rx="62" ry="26" transform="rotate(-14 102 52)" opacity="0.65" />
                <ellipse cx="90" cy="55" rx="62" ry="26" transform="rotate(-14 90 55)" opacity="0.35" />
            </g>
        </svg>
    );
}

/** Bintang empat sudut. */
export function SparkleOrnament({ className, style }: OrnamentProps) {
    return (
        <svg aria-hidden="true" viewBox="0 0 40 40" className={cn('pointer-events-none', className)} style={style}>
            <path d="M20 0C21.5 11.5 28.5 18.5 40 20C28.5 21.5 21.5 28.5 20 40C18.5 28.5 11.5 21.5 0 20C11.5 18.5 18.5 11.5 20 0Z" fill="currentColor" />
        </svg>
    );
}

type ArchBadgeProps = OrnamentProps & {
    text?: string;
};

/** Badge setengah lingkaran dengan teks melengkung. */
export function ArchBadge({ text = '180 DC', className, style }: ArchBadgeProps) {
    const pathId = useId();

    return (
        <svg aria-hidden="true" viewBox="0 0 220 118" className={cn('pointer-events-none', className)} style={style}>
            <path d="M0 118A110 110 0 0 1 220 118H168A58 58 0 0 0 52 118Z" fill="currentColor" />
            <path id={pathId} d="M26 118A84 84 0 0 1 194 118" fill="none" />
            <text fill="#fff" fontSize="30" fontWeight="800" letterSpacing="3" textAnchor="middle" dominantBaseline="middle">
                <textPath href={`#${pathId}`} startOffset="50%">
                    {text}
                </textPath>
            </text>
        </svg>
    );
}

type TiltedTagProps = PropsWithChildren<{
    className?: string;
}>;

/** Tag miring ala label tempel. */
export function TiltedTag({ className, children }: TiltedTagProps) {
    return (
        <span
            className={cn(
                'inline-block -rotate-3 rounded-md border-2 border-primary bg-foreground px-3 py-1 text-sm font-extrabold tracking-wide text-white uppercase shadow-lg',
                className,
            )}
        >
            {children}
        </span>
    );
}
