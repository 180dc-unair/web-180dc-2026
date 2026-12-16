import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/gsap';
import { Link, usePage } from '@inertiajs/react';
import { Menu } from 'lucide-react';
import { AccountControls } from '@/components/public/purchase/AccountControls';
import { CartMenuButton } from '@/components/public/purchase/CartMenuButton';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ANNOUNCEMENT_TEXT, MAIN_NAV_LINKS } from '@/contants/public/navigation';
import { useSessionValidation } from '@/hooks/public/useSession';
import { cn } from '@/lib/utils';
import { BrandLogo } from './BrandLogo';

function isActivePath(currentUrl: string, href: string) {
    const currentPath = currentUrl.split(/[?#]/)[0];

    if (href.includes('#')) {
        return false;
    }

    return href === '/' ? currentPath === '/' : currentPath.startsWith(href);
}

function NavLinks({ currentUrl, onNavigate, className }: { currentUrl: string; onNavigate?: () => void; className?: string }) {
    return (
        <ul className={className}>
            {MAIN_NAV_LINKS.map((link) => {
                const active = isActivePath(currentUrl, link.href);

                return (
                    <li key={link.href}>
                        <Link
                            href={link.href}
                            onClick={onNavigate}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'inline-block border-b-2 pb-1.5 text-base transition-colors',
                                active
                                    ? 'border-primary font-bold text-primary'
                                    : 'border-transparent text-muted-foreground/85 hover:text-primary',
                            )}
                        >
                            {link.label}
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

const SCROLL_ENTER = 48;
const SCROLL_LEAVE = 8;

export function SiteHeader() {
    const { url } = usePage();
    const progressRef = useRef<HTMLDivElement>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const closeMenu = () => setMenuOpen(false);

    useSessionValidation();

    // Header berubah menjadi pil melayang setelah scroll. Ambang masuk dan keluar berbeda (histeresis)
    // agar tidak berkedip di sekitar batas, dan pembaruan digabung per frame.
    useEffect(() => {
        let frame = 0;

        const update = () => {
            frame = 0;
            const offset = window.scrollY;
            setScrolled((current) => (current ? offset > SCROLL_LEAVE : offset > SCROLL_ENTER));
        };
        const onScroll = () => {
            if (frame === 0) {
                frame = window.requestAnimationFrame(update);
            }
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            window.cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    // Garis progres scroll di tepi bawah bar; hanya transform, dilewati saat reduced motion.
    useLayoutEffect(() => {
        if (!progressRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const tween = gsap.fromTo(
            progressRef.current,
            { scaleX: 0 },
            { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } },
        );

        return () => {
            tween.scrollTrigger?.kill();
            tween.kill();
        };
    }, []);

    return (
        <>
            {/* Tinggi total header tetap (padding atas menggantikan padding dalam bar) sehingga konten tidak melompat. */}
            <header
                data-scrolled={scrolled}
                className="group/header sticky top-0 z-40 transition-[padding] duration-500 ease-out data-[scrolled=true]:px-3 data-[scrolled=true]:pt-3 sm:data-[scrolled=true]:px-6"
            >
                <div
                    className={cn(
                        'ab ab--toggle ab--light relative mx-auto w-full border-b border-border bg-background/90 backdrop-blur-md',
                        'transition-[width,border-radius,box-shadow,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
                        'group-data-[scrolled=true]/header:w-[min(100%,66rem)] group-data-[scrolled=true]/header:rounded-2xl sm:group-data-[scrolled=true]/header:rounded-full',
                        'group-data-[scrolled=true]/header:border group-data-[scrolled=true]/header:border-transparent group-data-[scrolled=true]/header:bg-background/80',
                        'group-data-[scrolled=true]/header:shadow-xl group-data-[scrolled=true]/header:shadow-black/10 group-data-[scrolled=true]/header:[--ab-on:1]',
                    )}
                >
                    <div
                        ref={progressRef}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-primary transition-[left,right] duration-500 group-data-[scrolled=true]/header:inset-x-8"
                    />
                    <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 transition-[padding] duration-500 sm:px-8 lg:px-16 group-data-[scrolled=true]/header:py-[9px] lg:group-data-[scrolled=true]/header:px-8">
                        <Link href="/" aria-label="Beranda 180DC UNAIR">
                            <BrandLogo />
                        </Link>

                        <nav aria-label="Navigasi utama" className="hidden lg:block">
                            <NavLinks currentUrl={url} className="flex items-center gap-10 pt-2" />
                        </nav>

                        <div className="hidden items-center gap-2 lg:flex">
                            <CartMenuButton />
                            <AccountControls />
                        </div>

                        <div className="flex items-center gap-1 lg:hidden">
                            <CartMenuButton />
                            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                                <SheetTrigger render={<Button variant="ghost" size="icon-lg" aria-label="Buka menu" />}>
                                    <Menu className="size-6 text-muted-foreground" />
                                </SheetTrigger>
                                <SheetContent side="right" className="w-[min(88vw,20rem)] gap-0 p-0">
                                    <SheetHeader className="border-b border-border px-6 py-5">
                                        <SheetTitle>
                                            <Link href="/" onClick={closeMenu} aria-label="Beranda 180DC UNAIR">
                                                <BrandLogo />
                                            </Link>
                                        </SheetTitle>
                                        <SheetDescription className="sr-only">Navigasi utama</SheetDescription>
                                    </SheetHeader>
                                    <nav aria-label="Navigasi utama" className="flex flex-col gap-8 px-6 py-6">
                                        <NavLinks currentUrl={url} onNavigate={closeMenu} className="flex flex-col gap-4" />
                                        <AccountControls onNavigate={closeMenu} className="flex-wrap" />
                                    </nav>
                                </SheetContent>
                            </Sheet>
                        </div>
                    </div>
                </div>
            </header>

            {/* Di luar header sticky: ikut tergulir pergi sehingga pil melayang tidak membawa strip hijau. */}
            <p className="bg-primary/90 px-4 py-2 text-center text-sm text-white sm:text-base">{ANNOUNCEMENT_TEXT}</p>
        </>
    );
}
