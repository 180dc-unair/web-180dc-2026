import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/public/EmptyState';
import { CartItemRow } from '@/components/public/purchase/CartItemRow';
import { PurchasePageShell } from '@/components/public/purchase/PurchasePageShell';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PURCHASE_COPY } from '@/contants/public/purchase';
import { useCart, useClearCart, useRemoveCartItem, useUpdateCartItem } from '@/hooks/public/useCart';
import { useRequireAuth } from '@/hooks/public/useSession';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CartItem } from '@/types/public';

const breadcrumb = [{ label: 'Home', href: '/' }, { label: 'Store', href: '/store' }, { label: 'Keranjang' }];

function CartSkeleton() {
    return (
        <div className="flex flex-col gap-8 lg:flex-row" aria-busy="true" aria-label="Memuat keranjang">
            <div className="flex flex-1 flex-col gap-4">
                {[0, 1].map((index) => (
                    <Skeleton key={index} className="h-36 w-full" />
                ))}
            </div>
            <Skeleton className="h-64 w-full lg:w-96" />
        </div>
    );
}

export default function CartIndex() {
    const { isAuthenticated } = useRequireAuth();
    const cart = useCart();
    const updateItem = useUpdateCartItem();
    const removeItem = useRemoveCartItem();
    const clearCart = useClearCart();
    const [confirmClear, setConfirmClear] = useState(false);

    const busy = updateItem.isPending || removeItem.isPending || clearCart.isPending;
    const mutationError = updateItem.error ?? removeItem.error ?? clearCart.error;
    const summary = cart.data?.summary;
    const items = cart.data?.items ?? [];
    const canCheckout = Boolean(summary) && summary!.item_count > 0 && summary!.invalid_items_count === 0;

    const changeQuantity = (item: CartItem, quantity: number) => {
        if (quantity !== item.quantity) {
            updateItem.mutate({ itemId: item.id, quantity });
        }
    };

    return (
        <PurchasePageShell title={PURCHASE_COPY.cartTitle} breadcrumb={breadcrumb}>
            {(!isAuthenticated || cart.isPending) && !cart.isError && <CartSkeleton />}

            {cart.isError && (
                <EmptyState
                    title="Keranjang tidak dapat dimuat"
                    description={cart.error.message}
                    actions={
                        <Button onClick={() => cart.refetch()} className="text-white">
                            Coba lagi
                        </Button>
                    }
                />
            )}

            {cart.data && items.length === 0 && (
                <EmptyState
                    title={PURCHASE_COPY.emptyCartTitle}
                    description={PURCHASE_COPY.emptyCartDescription}
                    actions={
                        <Link href="/store" className={cn(buttonVariants(), 'gap-2 text-white')}>
                            <ShoppingBag className="size-4" aria-hidden="true" />
                            Jelajahi toko
                        </Link>
                    }
                />
            )}

            {cart.data && items.length > 0 && summary && (
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                        {mutationError && (
                            <Alert variant="destructive" role="alert">
                                <AlertTitle>Perubahan keranjang gagal</AlertTitle>
                                <AlertDescription>{mutationError.message}</AlertDescription>
                            </Alert>
                        )}

                        <ul className="flex flex-col gap-4">
                            {items.map((item) => (
                                <CartItemRow
                                    key={item.id}
                                    item={item}
                                    busy={busy}
                                    onQuantityChange={changeQuantity}
                                    onRemove={(target) => removeItem.mutate(target.id)}
                                />
                            ))}
                        </ul>

                        <Button
                            variant="ghost"
                            className="self-start text-muted-foreground hover:text-destructive"
                            disabled={busy}
                            onClick={() => setConfirmClear(true)}
                        >
                            Kosongkan keranjang
                        </Button>
                    </div>

                    <aside
                        aria-label="Ringkasan keranjang"
                        className="flex w-full flex-col gap-5 rounded-md border border-border bg-card p-6 lg:sticky lg:top-32 lg:w-96"
                    >
                        <h2 className="text-lg font-bold text-foreground">Ringkasan</h2>
                        <dl className="flex flex-col gap-3 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt>Jumlah barang</dt>
                                <dd className="font-semibold text-foreground">{summary.total_quantity}</dd>
                            </div>
                            <div className="flex justify-between gap-4 border-t border-border pt-3 text-base">
                                <dt className="font-semibold text-foreground">Subtotal</dt>
                                <dd className="font-extrabold text-foreground">{formatPrice(summary.subtotal_amount)}</dd>
                            </div>
                        </dl>

                        {summary.invalid_items_count > 0 && (
                            <p role="alert" className="text-sm font-medium text-destructive">
                                {summary.invalid_items_count} item tidak dapat dibeli. Sesuaikan jumlahnya atau hapus item tersebut untuk melanjutkan.
                            </p>
                        )}

                        {canCheckout ? (
                            <Link
                                href="/checkout"
                                className={cn(buttonVariants(), 'h-12 rounded-sm text-base font-bold text-white hover:bg-primary/90')}
                            >
                                Lanjut ke Checkout
                            </Link>
                        ) : (
                            <Button disabled className="h-12 rounded-sm text-base font-bold">
                                Lanjut ke Checkout
                            </Button>
                        )}
                    </aside>
                </div>
            )}

            <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Kosongkan keranjang?</AlertDialogTitle>
                        <AlertDialogDescription>Semua item di keranjang akan dihapus. Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                clearCart.mutate();
                                setConfirmClear(false);
                            }}
                        >
                            Kosongkan
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </PurchasePageShell>
    );
}
