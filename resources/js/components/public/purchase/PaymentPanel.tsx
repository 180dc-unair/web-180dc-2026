import { useMemo, useRef, useState } from 'react';
import { CircleCheck, CircleX, Clock, LoaderCircle } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PAYMENT_STATUS_LABELS } from '@/contants/public/purchase';
import { useCancelPayment, useCreatePayment, usePaymentMethods, usePaymentStatus } from '@/hooks/public/usePayments';
import { formatDateTime, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import { uuid } from '@/lib/uuid';
import type { Order, Payment } from '@/types/public';
import { CopyButton } from './CopyButton';
import { PaymentStatusBadge } from './StatusBadge';
import { ProofUploader } from './ProofUploader';

const sectionClassName = 'flex flex-col gap-5 rounded-md border border-border bg-card p-6 sm:p-8';

function InstructionRow({ label, value, copyable = false }: { label: string; value: string; copyable?: boolean }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-3 last:border-b-0">
            <dt className="text-sm text-muted-foreground/85">{label}</dt>
            <dd className="flex items-center gap-3 font-semibold text-foreground">
                <span className="break-all">{value}</span>
                {copyable && <CopyButton value={value} label={label} />}
            </dd>
        </div>
    );
}

function PendingPayment({ order, payment }: { order: Order; payment: Payment }) {
    const status = usePaymentStatus(payment.id, order.id);
    const cancel = useCancelPayment(order.id);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const current = status.data ?? payment;
    const instructions = current.instructions;
    const isManual = current.gateway === 'manual';
    const hasProof = Boolean(current.proof);

    return (
        <section aria-labelledby="payment-heading" className={sectionClassName}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="payment-heading" className="text-lg font-bold text-foreground">
                    {isManual ? 'Transfer bank manual' : 'Virtual Account'}
                    {current.payment_method?.name && <span className="font-medium text-muted-foreground/85"> · {current.payment_method.name}</span>}
                </h2>
                <PaymentStatusBadge status={current.status} />
            </div>

            <dl className="rounded-md bg-primary/5 px-5">
                <InstructionRow label="Total pembayaran" value={formatPrice(current.amount)} />
                {isManual ? (
                    <>
                        {instructions?.bank && <InstructionRow label="Bank" value={instructions.bank} />}
                        {instructions?.account_number && <InstructionRow label="Nomor rekening" value={instructions.account_number} copyable />}
                        {instructions?.account_name && <InstructionRow label="Atas nama" value={instructions.account_name} />}
                    </>
                ) : (
                    <>
                        {instructions?.bank && <InstructionRow label="Bank" value={instructions.bank} />}
                        {instructions?.va_number && <InstructionRow label="Nomor Virtual Account" value={instructions.va_number} copyable />}
                    </>
                )}
                {current.expired_at && <InstructionRow label="Bayar sebelum" value={formatDateTime(current.expired_at)} />}
            </dl>

            {isManual && instructions?.note && <p className="text-sm leading-6 text-muted-foreground">{instructions.note}</p>}

            {isManual && !instructions?.account_number && (
                <Alert variant="destructive" role="alert">
                    <AlertTitle>Instruksi transfer belum tersedia</AlertTitle>
                    <AlertDescription>Rekening tujuan belum dikonfigurasi. Hubungi admin 180DC sebelum melakukan transfer.</AlertDescription>
                </Alert>
            )}

            {isManual &&
                (hasProof ? (
                    <div className="flex flex-col gap-3 rounded-md border border-primary/30 bg-primary/5 p-4">
                        <p className="flex items-center gap-2 font-semibold text-accent-foreground">
                            <Clock className="size-4" aria-hidden="true" />
                            Bukti transfer diterima, menunggu verifikasi admin.
                        </p>
                        {current.proof && (
                            <img
                                src={current.proof.url}
                                alt="Bukti transfer yang Anda unggah"
                                loading="lazy"
                                className="max-h-56 w-fit max-w-full rounded-md border border-border object-contain"
                            />
                        )}
                    </div>
                ) : (
                    <ProofUploader orderId={order.id} paymentId={current.id} />
                ))}

            {!isManual && (
                <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    Status diperbarui otomatis setelah pembayaran Anda diterima bank.
                </p>
            )}

            {status.isError && (
                <Alert variant="destructive" role="alert">
                    <AlertDescription>Status pembayaran belum dapat diperbarui: {status.error.message}</AlertDescription>
                </Alert>
            )}

            {cancel.isError && (
                <Alert variant="destructive" role="alert">
                    <AlertDescription>{cancel.error.message}</AlertDescription>
                </Alert>
            )}

            {isManual && (
                <Button variant="ghost" className="self-start text-muted-foreground hover:text-destructive" disabled={cancel.isPending} onClick={() => setConfirmCancel(true)}>
                    Batalkan pembayaran ini
                </Button>
            )}

            <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Batalkan pembayaran?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Instruksi transfer ini tidak berlaku lagi. Pesanan tetap aktif dan Anda dapat memilih metode pembayaran lain.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Kembali</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                cancel.mutate(current.id);
                                setConfirmCancel(false);
                            }}
                        >
                            Batalkan pembayaran
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}

function MethodPicker({ order, lastPayment }: { order: Order; lastPayment: Payment | undefined }) {
    const methods = usePaymentMethods();
    const createPayment = useCreatePayment(order.id);
    const [selected, setSelected] = useState<string | null>(null);
    // Kunci idempotensi per percobaan. Setelah gagal, payment berstatus `failed` tersimpan di
    // server dengan kunci ini, jadi percobaan berikutnya wajib memakai kunci baru.
    const idempotencyKey = useRef(uuid());

    const available = methods.data ?? [];
    const chosen = selected ?? available[0]?.code ?? null;

    const submit = () => {
        if (!chosen) {
            return;
        }

        createPayment.mutate(
            { methodCode: chosen, idempotencyKey: idempotencyKey.current },
            {
                onError: () => {
                    idempotencyKey.current = uuid();
                },
            },
        );
    };

    return (
        <section aria-labelledby="payment-heading" className={sectionClassName}>
            <h2 id="payment-heading" className="text-lg font-bold text-foreground">
                Pilih metode pembayaran
            </h2>

            {lastPayment && lastPayment.status !== 'pending' && (
                <p className="text-sm text-muted-foreground">
                    Pembayaran sebelumnya: <span className="font-semibold">{PAYMENT_STATUS_LABELS[lastPayment.status]}</span>. Anda dapat memilih metode pembayaran lagi.
                </p>
            )}

            {methods.isPending && <Skeleton className="h-28 w-full" />}

            {methods.isError && (
                <Alert variant="destructive" role="alert">
                    <AlertTitle>Metode pembayaran tidak dapat dimuat</AlertTitle>
                    <AlertDescription>
                        {methods.error.message}{' '}
                        <button type="button" onClick={() => methods.refetch()} className="font-semibold underline">
                            Coba lagi
                        </button>
                    </AlertDescription>
                </Alert>
            )}

            {methods.data && available.length === 0 && (
                <Alert role="status">
                    <AlertTitle>Belum ada metode pembayaran aktif</AlertTitle>
                    <AlertDescription>Hubungi admin 180DC untuk menyelesaikan pembayaran pesanan ini.</AlertDescription>
                </Alert>
            )}

            {available.length > 0 && (
                <fieldset className="flex flex-col gap-3">
                    <legend className="sr-only">Metode pembayaran</legend>
                    {available.map((method) => (
                        <label
                            key={method.code}
                            className={cn(
                                'flex cursor-pointer items-center gap-4 rounded-md border p-4 transition-colors focus-within:ring-3 focus-within:ring-ring/50',
                                chosen === method.code ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50',
                            )}
                        >
                            <input
                                type="radio"
                                name="payment-method"
                                value={method.code}
                                checked={chosen === method.code}
                                onChange={() => setSelected(method.code)}
                                className="size-4 accent-primary"
                            />
                            <span className="flex flex-col">
                                <span className="font-semibold text-foreground">{method.name}</span>
                                <span className="text-xs text-muted-foreground/85">
                                    {method.gateway === 'manual'
                                        ? 'Transfer ke rekening 180DC, lalu unggah bukti transfer.'
                                        : 'Nomor Virtual Account dibuat otomatis; status diperbarui otomatis.'}
                                </span>
                            </span>
                        </label>
                    ))}
                </fieldset>
            )}

            {createPayment.isError && (
                <Alert variant="destructive" role="alert">
                    <AlertTitle>Pembayaran belum dibuat</AlertTitle>
                    <AlertDescription>{createPayment.error.message}</AlertDescription>
                </Alert>
            )}

            <Button
                type="button"
                disabled={!chosen || createPayment.isPending}
                onClick={submit}
                className="h-12 gap-2 rounded-sm text-base font-bold text-white hover:bg-primary/90 sm:self-start sm:px-10"
            >
                {createPayment.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                {createPayment.isPending ? 'Memproses…' : `Bayar ${formatPrice(order.total_amount)}`}
            </Button>
        </section>
    );
}

export function PaymentPanel({ order }: { order: Order }) {
    const payments = useMemo(
        () => [...(order.payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        [order.payments],
    );
    const pending = payments.find((payment) => payment.status === 'pending');

    if (order.status === 'paid' || order.status === 'completed') {
        return (
            <section aria-labelledby="payment-heading" className={cn(sectionClassName, 'border-primary/40 bg-primary/5')}>
                <h2 id="payment-heading" className="flex items-center gap-2 text-lg font-bold text-accent-foreground">
                    <CircleCheck className="size-5" aria-hidden="true" />
                    Pembayaran diterima
                </h2>
                <p className="text-sm text-muted-foreground">
                    {order.paid_at ? `Dikonfirmasi pada ${formatDateTime(order.paid_at)}. ` : ''}
                    Terima kasih atas pembelian Anda.
                </p>
            </section>
        );
    }

    if (order.status === 'cancelled' || order.status === 'expired') {
        return (
            <section aria-labelledby="payment-heading" className={sectionClassName}>
                <h2 id="payment-heading" className="flex items-center gap-2 text-lg font-bold text-foreground">
                    <CircleX className="size-5 text-muted-foreground" aria-hidden="true" />
                    {order.status === 'cancelled' ? 'Pesanan dibatalkan' : 'Pesanan kedaluwarsa'}
                </h2>
                <p className="text-sm text-muted-foreground">Pesanan ini tidak dapat dibayar lagi. Anda dapat membuat pesanan baru dari toko.</p>
            </section>
        );
    }

    if (pending) {
        return <PendingPayment order={order} payment={pending} />;
    }

    if (!order.can_pay) {
        return (
            <section className={sectionClassName}>
                <p className="text-sm text-muted-foreground">Pesanan ini sudah melewati batas waktu pembayaran.</p>
            </section>
        );
    }

    return <MethodPicker order={order} lastPayment={payments[0]} />;
}
