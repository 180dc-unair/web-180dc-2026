import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orderService, type OrderListParams } from '@/services/public/order.service';
import type { CheckoutPayload } from '@/types/public';
import { cartKeys } from './useCart';
import { useSession } from './useSession';

export const orderKeys = {
    all: ['orders'] as const,
    list: (params: OrderListParams) => [...orderKeys.all, 'list', params] as const,
    detail: (orderId: string) => [...orderKeys.all, 'detail', orderId] as const,
};

export function useOrders(params: OrderListParams) {
    const { isAuthenticated } = useSession();

    return useQuery({
        queryKey: orderKeys.list(params),
        queryFn: ({ signal }) => orderService.list(params, signal),
        enabled: isAuthenticated,
        placeholderData: keepPreviousData,
    });
}

export function useOrder(orderId: string) {
    const { isAuthenticated } = useSession();

    return useQuery({
        queryKey: orderKeys.detail(orderId),
        queryFn: ({ signal }) => orderService.show(orderId, signal),
        enabled: isAuthenticated,
    });
}

export function useCheckout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ payload, idempotencyKey }: { payload: CheckoutPayload; idempotencyKey: string }) =>
            orderService.checkout(payload, idempotencyKey),
        onSuccess: (order) => {
            queryClient.setQueryData(orderKeys.detail(order.id), order);
            queryClient.invalidateQueries({ queryKey: orderKeys.all });
        },
        // Keranjang dikosongkan server hanya jika checkout berhasil; baca ulang apa pun hasilnya
        // agar tampilan tidak berbeda dengan server (misal stok berubah saat checkout gagal).
        onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
    });
}

export function useCancelOrder() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (orderId: string) => orderService.cancel(orderId),
        onSuccess: (order) => {
            queryClient.setQueryData(orderKeys.detail(order.id), order);
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
    });
}
