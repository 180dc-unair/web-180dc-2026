import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Download, ImageOff } from 'lucide-react';
import { EmptyState } from '@/components/public/EmptyState';
import { PaymentPanel } from '@/components/public/purchase/PaymentPanel';
import { PurchasePageShell } from '@/components/public/purchase/PurchasePageShell';
import { OrderStatusBadge } from '@/components/public/purchase/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCancelOrder, useOrder } from '@/hooks/public/useOrders';
import { useRequireAuth } from '@/hooks/public/useSession';
import { formatDateTime, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api-error';

type OrderShowProps = {
    id: string;
};

export default function OrderShow({ id }: OrderShowProps) {
    const { isAuthenticated } = useRequireAuth();
    const orderQuery = useOrder(id);
    const cancel = useCancelOrder();
    const [confirmCancel, setConfirmCancel] = useState(false);
    const order = orderQuery.data;
    const notFound = orderQuery.error instanceof ApiError && orderQuery.error.status === 404;

    const breadcrumb = [
        { label: 'Home', href: '/' },
        { label: 'Pesanan Saya', href: '/orders' },
        { label: order?.order_number ?? 'Detail' },
    ];

    return (
        <PurchasePageShell
            title={order ? `Pesanan ${order.order_number}` : 'Detail Pesanan'}
            heading={order ? order.order_number : 'Detail Pesanan'}
            breadcrumb={breadcrumb}
        >
            {(!isAuthenticated || orderQuery.isPending) && !orderQuery.isError && (
                <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat pesanan">
                    <Skeleton className="h-40 w-full" />
                    <Skeleton className="h-56 w-full" />
                </div>
            )}

            {orderQuery.isError && (
                <EmptyState
                    title={notFound ? 'Pesanan tidak ditemukan' : 'Pesanan tidak dapat dimuat'}
                    description={notFound ? 'Pesanan ini tidak ada atau bukan milik akun Anda.' : orderQuery.error.message}
                    actions={
                        <>
                            <Link href="/orders" className={buttonVariants({ variant: 'outline' })}>
                                Semua pesanan
                            </Link>
                            {!notFound && (
                                <Button onClick={() => orderQuery.refetch()} className="text-white">
                                    Coba lagi
                                </Button>
                            )}
                        </>
                    }
                />
            )}

            {order && (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                        <OrderStatusBadge status={order.status} />
                        <span>Dibuat {formatDateTime(order.created_at)}</span>
                        {order.status === 'pending' && order.expired_at && !order.is_expired && (
                            <span className="font-semibold text-foreground">Bayar sebelum {formatDateTime(order.expired_at)}</span>
                        )}
                    </div>

                    <section aria-labelledby="items-heading" className="flex flex-col gap-4 rounded-md border border-border bg-card p-6 sm:p-8">
                        <h2 id="items-heading" className="text-lg font-bold text-foreground">
                            Item pesanan
                        </h2>
                        <ul className="flex flex-col divide-y divide-border">
                            {(order.items ?? []).map((item) => {
                                const media = item.product?.image ?? item.event?.image ?? null;
                                const slug = item.product?.slug;

                                return (
                                    <li key={item.id} className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
                                        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-primary/10">
                                            {media ? (
                                                <img src={media.url} alt="" loading="lazy" className="size-full object-cover" />
                                            ) : (
                                                <ImageOff className="size-5 text-muted-foreground/50" aria-hidden="true" />
                                            )}
                                        </div>
                                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                                            {slug ? (
                                                <Link href={`/store/${slug}`} className="font-semibold text-foreground hover:text-primary">
                                                    {item.name}
                                                </Link>
                                            ) : (
                                                <p className="font-semibold text-foreground">{item.name}</p>
                                            )}
                                            <p className="text-sm text-muted-foreground/85">
                                                {formatPrice(item.unit_price)} × {item.quantity}
                                            </p>
                                            {item.download_url && (
                                                <a
                                                    href={item.download_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-1 w-fit gap-1.5')}
                                                >
                                                    <Download aria-hidden="true" />
                                                    Unduh berkas
                                                </a>
                                            )}
                                        </div>
                                        <p className="font-bold text-foreground">{formatPrice(item.total_price)}</p>
                                    </li>
                                );
                            })}
                            {(order.items ?? []).length === 0 && (
                                <li className="py-6 text-center text-sm text-muted-foreground">
                                    Tidak ada item pada pesanan ini.
                                </li>
                            )}
                        </ul>
                        <div className="flex justify-between gap-4 border-t border-border pt-4 text-base">
                            <span className="font-semibold text-foreground">Total</span>
                            <span className="font-extrabold text-foreground">{formatPrice(order.total_amount)}</span>
                        </div>
                        {order.notes && <p className="text-sm text-muted-foreground">Catatan: {order.notes}</p>}
                    </section>

                    <PaymentPanel order={order} />

                    {cancel.isError && (
                        <Alert variant="destructive" role="alert">
                            <AlertTitle>Pesanan tidak dapat dibatalkan</AlertTitle>
                            <AlertDescription>{cancel.error.message}</AlertDescription>
                        </Alert>
                    )}

                    {order.can_cancel && (
                        <Button
                            variant="ghost"
                            className="self-start text-muted-foreground hover:text-destructive"
                            disabled={cancel.isPending}
                            onClick={() => setConfirmCancel(true)}
                        >
                            Batalkan pesanan
                        </Button>
                    )}

                    <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Batalkan pesanan {order.order_number}?</AlertDialogTitle>
                                <AlertDialogDescription>Pesanan yang dibatalkan tidak dapat dibayar lagi.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Kembali</AlertDialogCancel>
                                <AlertDialogAction
                                    variant="destructive"
                                    onClick={() => {
                                        cancel.mutate(order.id);
                                        setConfirmCancel(false);
                                    }}
                                >
                                    Batalkan pesanan
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            )}
        </PurchasePageShell>
    );
}
