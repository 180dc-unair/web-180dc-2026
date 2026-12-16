import { apiRequest } from '@/lib/customer-api';
import type { Cart, CartItem } from '@/types/public';

export const cartService = {
    async get(signal?: AbortSignal): Promise<Cart> {
        const response = await apiRequest<Cart>('/api/cart', { signal });

        return response.data;
    },

    async addItem(productId: string, quantity: number): Promise<CartItem> {
        const response = await apiRequest<CartItem>('/api/cart/items', {
            method: 'POST',
            body: { product_id: productId, quantity },
        });

        return response.data;
    },

    async updateItem(itemId: string, quantity: number): Promise<CartItem> {
        const response = await apiRequest<CartItem>(`/api/cart/items/${encodeURIComponent(itemId)}`, {
            method: 'PATCH',
            body: { quantity },
        });

        return response.data;
    },

    async removeItem(itemId: string): Promise<void> {
        await apiRequest<null>(`/api/cart/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
    },

    async clear(): Promise<Cart> {
        const response = await apiRequest<Cart>('/api/cart', { method: 'DELETE' });

        return response.data;
    },
};
