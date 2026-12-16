import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartService } from '@/services/public/cart.service';
import type { Cart } from '@/types/public';
import { useSession } from './useSession';

export const cartKeys = {
    all: ['cart'] as const,
};

export function useCart() {
    const { isAuthenticated } = useSession();

    return useQuery({
        queryKey: cartKeys.all,
        queryFn: ({ signal }) => cartService.get(signal),
        enabled: isAuthenticated,
    });
}

/**
 * Setiap mutasi keranjang selalu membaca ulang keranjang dari server; tidak ada
 * state lokal yang dikarang, sehingga stok dan harga selalu mengikuti backend.
 */
function useCartMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn,
        onSettled: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
    });
}

export function useAddToCart() {
    return useCartMutation(({ productId, quantity }: { productId: string; quantity: number }) =>
        cartService.addItem(productId, quantity),
    );
}

export function useUpdateCartItem() {
    return useCartMutation(({ itemId, quantity }: { itemId: string; quantity: number }) =>
        cartService.updateItem(itemId, quantity),
    );
}

export function useRemoveCartItem() {
    return useCartMutation((itemId: string) => cartService.removeItem(itemId));
}

export function useClearCart() {
    return useCartMutation<void, Cart>(() => cartService.clear());
}
