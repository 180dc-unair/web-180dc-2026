import { Link } from '@inertiajs/react';
import { LogOut, PackageSearch } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { SIGN_IN_LINK } from '@/contants/public/navigation';
import { useLogout, useSession } from '@/hooks/public/useSession';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';

type AccountControlsProps = {
    className?: string;
    onNavigate?: () => void;
};

const signInClassName = cn(
    buttonVariants(),
    'h-11 rounded-full px-8 text-base font-semibold text-white shadow-xs hover:bg-primary/90',
);

export function AccountControls({ className, onNavigate }: AccountControlsProps) {
    const { user, isAuthenticated } = useSession();
    const logout = useLogout();

    if (!isAuthenticated || !user) {
        return (
            <Link href={SIGN_IN_LINK.href} onClick={onNavigate} className={cn(signInClassName, className)}>
                {SIGN_IN_LINK.label}
            </Link>
        );
    }

    return (
        <div className={cn('flex items-center gap-2', className)}>
            <Link
                href="/orders"
                onClick={onNavigate}
                className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 gap-2 rounded-full px-4 text-base font-medium text-muted-foreground')}
            >
                <PackageSearch className="size-4" aria-hidden="true" />
                Pesanan
            </Link>
            <span
                title={user.name}
                aria-label={`Masuk sebagai ${user.name}`}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-accent-foreground"
            >
                {getInitials(user.name)}
            </span>
            <Button
                variant="outline"
                className="h-11 gap-2 rounded-full px-4 text-base"
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
            >
                <LogOut className="size-4" aria-hidden="true" />
                {logout.isPending ? 'Keluar…' : 'Keluar'}
            </Button>
        </div>
    );
}
