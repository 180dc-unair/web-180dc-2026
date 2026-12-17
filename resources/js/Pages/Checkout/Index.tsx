import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from '@inertiajs/react';
import { LoaderCircle, ShoppingBag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { EmptyState } from '@/components/public/EmptyState';
import { PurchasePageShell } from '@/components/public/purchase/PurchasePageShell';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { PURCHASE_COPY } from '@/contants/public/purchase';
import { useCart } from '@/hooks/public/useCart';
import { useCheckout } from '@/hooks/public/useOrders';
import { useRequireAuth } from '@/hooks/public/useSession';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { uuid } from '@/lib/uuid';

const checkoutSchema = z.object({
    customer_name: z.string().trim().min(1, 'Nama wajib diisi.').max(255, 'Nama maksimal 255 karakter.'),
    customer_email: z.email('Format email tidak valid.').max(255, 'Email maksimal 255 karakter.'),
    notes: z.string().max(1000, 'Catatan maksimal 1000 karakter.'),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

const breadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Keranjang', href: '/cart' },
    { label: 'Checkout' },
];

export default function CheckoutIndex() {
    const { user, isAuthenticated } = useRequireAuth();
    const cart = useCart();
    const checkout = useCheckout();
    // Satu kunci per kunjungan halaman: klik ganda atau percobaan ulang setelah error jaringan
    // tidak membuat pesanan kedua, karena server mengembalikan pesanan yang sama.
    const [idempotencyKey] = useState(uuid);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<CheckoutForm>({
        resolver: zodResolver(checkoutSchema),
        defaultValues: { customer_name: user?.name ?? '', customer_email: user?.email ?? '', notes: '' },
    });

    const summary = cart.data?.summary;
    const items = cart.data?.items ?? [];
    const hasInvalid = (summary?.invalid_items_count ?? 0) > 0;
    const canSubmit = items.length > 0 && !hasInvalid && !checkout.isPending;

    const submit = handleSubmit((values) => {
        checkout.mutate(
            {
                payload: {
                    customer_name: values.customer_name,
                    customer_email: values.customer_email,
                    notes: values.notes.trim() === '' ? undefined : values.notes.trim(),
                },
                idempotencyKey,
            },
            { onSuccess: (order) => router.visit(`/orders/${order.id}`) },
        );
    });

    return (
        <PurchasePageShell
            title={PURCHASE_COPY.checkoutTitle}
            description="Periksa kembali pesanan Anda. Total akhir dihitung oleh server saat pesanan dibuat."
            breadcrumb={breadcrumb}
        >
            {(!isAuthenticated || cart.isPending) && !cart.isError && (
                <div className="flex flex-col gap-8 lg:flex-row" aria-busy="true" aria-label="Memuat checkout">
                    <Skeleton className="h-96 flex-1" />
                    <Skeleton className="h-72 w-full lg:w-96" />
                </div>
            )}

            {cart.isError && (
                <EmptyState
                    title="Checkout tidak dapat dimuat"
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
                    description="Tambahkan produk ke keranjang sebelum checkout."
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
                    <form onSubmit={submit} noValidate className="flex min-w-0 flex-1 flex-col gap-6 rounded-md border border-border bg-card p-6 sm:p-8">
                        <h2 className="text-lg font-bold text-foreground">Data pemesan</h2>

                        {checkout.isError && (
                            <Alert variant="destructive" role="alert">
                                <AlertTitle>Pesanan belum dibuat</AlertTitle>
                                <AlertDescription>{checkout.error.message}</AlertDescription>
                            </Alert>
                        )}

                        {hasInvalid && (
                            <Alert variant="destructive" role="alert">
                                <AlertTitle>Ada item yang tidak dapat dibeli</AlertTitle>
                                <AlertDescription>
                                    Kembali ke{' '}
                                    <Link href="/cart" className="font-semibold underline">
                                        keranjang
                                    </Link>{' '}
                                    untuk menyesuaikan atau menghapusnya.
                                </AlertDescription>
                            </Alert>
                        )}

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="customer_name">Nama lengkap</Label>
                            <Input
                                id="customer_name"
                                autoComplete="name"
                                placeholder="Nama lengkap Anda"
                                className="h-11"
                                aria-invalid={Boolean(errors.customer_name)}
                                aria-describedby={errors.customer_name ? 'customer_name-error' : undefined}
                                {...register('customer_name')}
                            />
                            {errors.customer_name && (
                                <p id="customer_name-error" className="text-xs text-destructive">
                                    {errors.customer_name.message}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="customer_email">Email</Label>
                            <Input
                                id="customer_email"
                                type="email"
                                autoComplete="email"
                                placeholder="nama@email.com"
                                className="h-11"
                                aria-invalid={Boolean(errors.customer_email)}
                                aria-describedby={errors.customer_email ? 'customer_email-error' : undefined}
                                {...register('customer_email')}
                            />
                            {errors.customer_email && (
                                <p id="customer_email-error" className="text-xs text-destructive">
                                    {errors.customer_email.message}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="notes">Catatan (opsional)</Label>
                            <Textarea
                                id="notes"
                                rows={4}
                                placeholder="Instruksi tambahan untuk pesanan (opsional)"
                                aria-invalid={Boolean(errors.notes)}
                                aria-describedby={errors.notes ? 'notes-error' : undefined}
                                {...register('notes')}
                            />
                            {errors.notes && (
                                <p id="notes-error" className="text-xs text-destructive">
                                    {errors.notes.message}
                                </p>
                            )}
                        </div>

                        <Button
                            type="submit"
                            disabled={!canSubmit}
                            className="h-12 gap-2 rounded-sm text-base font-bold text-white hover:bg-primary/90 sm:self-start sm:px-10"
                        >
                            {checkout.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                            {checkout.isPending ? 'Membuat pesanan…' : 'Buat Pesanan'}
                        </Button>
                        <p className="text-xs leading-5 text-muted-foreground/85">
                            Pembayaran dilakukan di langkah berikutnya, setelah pesanan dibuat.
                        </p>
                    </form>

                    <aside
                        aria-label="Ringkasan pesanan"
                        className="flex w-full flex-col gap-5 rounded-md border border-border bg-card p-6 lg:sticky lg:top-32 lg:w-96"
                    >
                        <h2 className="text-lg font-bold text-foreground">Ringkasan pesanan</h2>
                        <ul className="flex flex-col gap-3">
                            {items.map((item) => (
                                <li key={item.id} className="flex justify-between gap-4 text-sm">
                                    <span className={cn('min-w-0', !item.is_valid && 'text-destructive')}>
                                        {item.product?.title ?? 'Produk tidak tersedia'}
                                        <span className="text-muted-foreground/85"> × {item.quantity}</span>
                                    </span>
                                    <span className="shrink-0 font-semibold text-foreground">{formatPrice(item.line_total_amount)}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="flex justify-between gap-4 border-t border-border pt-4 text-base">
                            <span className="font-semibold text-foreground">Subtotal</span>
                            <span className="font-extrabold text-foreground">{formatPrice(summary.subtotal_amount)}</span>
                        </div>
                    </aside>
                </div>
            )}
        </PurchasePageShell>
    );
}
