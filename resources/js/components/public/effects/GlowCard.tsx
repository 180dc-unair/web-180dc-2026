import { useRef, type ComponentProps } from 'react';
import { usePointerGlow } from '@/hooks/public/usePointerGlow';
import { useTilt } from '@/hooks/public/useTilt';
import { cn } from '@/lib/utils';

type GlowCardProps = ComponentProps<'div'> & {
    /** Miringkan kartu secara 3D mengikuti pointer. Jangan kombinasikan dengan `transition-transform`. */
    tilt?: boolean;
};

/** Kontainer kartu dengan border beranimasi (`ab`) dan sorot yang mengikuti pointer. */
export function GlowCard({ className, children, tilt = false, ...props }: GlowCardProps) {
    const ref = useRef<HTMLDivElement>(null);
    usePointerGlow(ref);
    useTilt(ref, { enabled: tilt, max: 5, lift: 5 });

    return (
        <div ref={ref} className={cn('ab ab--hover glow-follow', className)} {...props}>
            <span aria-hidden="true" className="glow-layer" />
            {children}
        </div>
    );
}
