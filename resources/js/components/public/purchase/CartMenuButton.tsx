import { useEffect, useRef } from 'react';
import { Link } from '@inertiajs/react';
import { gsap } from '@/lib/gsap';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '@/hooks/public/useCart';
import { cn } from '@/lib/utils';

type CartMenuButtonProps = {
    className?: string;
    onNavigate?: () => void;
};

export function CartMenuButton({ className, onNavigate }: CartMenuButtonProps) {
    const cart = useCart();
    const count = cart.data?.summary.total_quantity ?? 0;
    const badgeRef = useRef<HTMLSpanElement>(null);
    const previousCount = useRef(count);

    // Lonjakan kecil pada badge saat jumlah bertambah; dilewati jika pengguna meminta reduced motion.
    useEffect(() => {
        const grew = count > previousCount.current;
        previousCount.current = count;

        if (!grew || !badgeRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const tween = gsap.fromTo(badgeRef.current, { scale: 1.7 }, { scale: 1, duration: 0.45, ease: 'back.out(2.2)' });

        return () => {
            tween.kill();
        };
    }, [count]);

    return (
        <Link
            href="/cart"
            onClick={onNavigate}
            aria-label={count > 0 ? `Keranjang, ${count} item` : 'Keranjang'}
            className={cn(
                'relative inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                className,
            )}
        >
            <ShoppingCart className="size-5" aria-hidden="true" />
            {count > 0 && (
                <span
                    ref={badgeRef}
                    className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-none font-bold text-white"
                >
                    {count > 99 ? '99+' : count}
                </span>
            )}
        </Link>
    );
}
