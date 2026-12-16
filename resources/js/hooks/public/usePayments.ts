import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { paymentService } from '@/services/public/payment.service';
import type { PaymentStatus } from '@/types/public';
import { orderKeys } from './useOrders';
import { useSession } from './useSession';

export const paymentKeys = {
    all: ['payments'] as const,
    methods: () => [...paymentKeys.all, 'methods'] as const,
    detail: (paymentId: string) => [...paymentKeys.all, 'detail', paymentId] as const,
};

export const TERMINAL_PAYMENT_STATUSES: ReadonlySet<PaymentStatus> = new Set(['paid', 'failed', 'expired', 'cancelled']);

const FAST_POLL_MS = 5_000;
const SLOW_POLL_MS = 30_000;
const FAST_POLL_WINDOW_MS = 2 * 60_000;

export function usePaymentMethods() {
    return useQuery({
        queryKey: paymentKeys.methods(),
        queryFn: ({ signal }) => paymentService.listMethods(signal),
        staleTime: 1000 * 60 * 5,
    });
}

/**
 * Status pembayaran selalu dibaca dari server. Polling cepat di awal lalu melambat
 * (transfer manual bisa menunggu verifikasi admin berjam-jam), berhenti di status
 * terminal, dan tidak berjalan saat tab tersembunyi. Cleanup ditangani TanStack Query.
 */
export function usePaymentStatus(paymentId: string | undefined, orderId: string) {
    const { isAuthenticated } = useSession();
    const queryClient = useQueryClient();
    const startedAt = useRef(Date.now());

    const query = useQuery({
        queryKey: paymentKeys.detail(paymentId ?? ''),
        queryFn: ({ signal }) => paymentService.show(paymentId as string, signal),
        enabled: isAuthenticated && Boolean(paymentId),
        refetchIntervalInBackground: false,
        refetchInterval: (current) => {
            const status = current.state.data?.status;

            if (!status || TERMINAL_PAYMENT_STATUSES.has(status)) {
                return false;
            }

            return Date.now() - startedAt.current < FAST_POLL_WINDOW_MS ? FAST_POLL_MS : SLOW_POLL_MS;
        },
    });

    const status = query.data?.status;

    // Saat pembayaran mencapai status akhir, status pesanan di server ikut berubah.
    useEffect(() => {
        if (status && TERMINAL_PAYMENT_STATUSES.has(status)) {
            queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
        }
    }, [status, orderId, queryClient]);

    return query;
}

export function useCreatePayment(orderId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ methodCode, idempotencyKey }: { methodCode: string; idempotencyKey: string }) =>
            paymentService.create(orderId, methodCode, idempotencyKey),
        onSuccess: (payment) => {
            queryClient.setQueryData(paymentKeys.detail(payment.id), payment);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) }),
    });
}

export function useUploadProof(orderId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ paymentId, proof }: { paymentId: string; proof: File }) => paymentService.uploadProof(paymentId, proof),
        onSuccess: (payment) => {
            queryClient.setQueryData(paymentKeys.detail(payment.id), payment);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) }),
    });
}

export function useCancelPayment(orderId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (paymentId: string) => paymentService.cancel(paymentId),
        onSuccess: (payment) => {
            queryClient.setQueryData(paymentKeys.detail(payment.id), payment);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) }),
    });
}
