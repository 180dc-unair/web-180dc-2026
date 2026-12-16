import { apiRequest } from '@/lib/customer-api';
import type { CheckoutPayload, Order, OrderStatus, PageMeta } from '@/types/public';

export type OrderListParams = {
    status?: OrderStatus;
    page?: number;
    per_page?: number;
};

export type OrderListResult = {
    orders: Order[];
    meta: PageMeta;
};

export const orderService = {
    async list(params: OrderListParams = {}, signal?: AbortSignal): Promise<OrderListResult> {
        const query = new URLSearchParams();

        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined) {
                query.set(key, String(value));
            }
        });

        const suffix = query.size > 0 ? `?${query.toString()}` : '';
        const response = await apiRequest<Order[], PageMeta>(`/api/orders${suffix}`, { signal });

        return {
            orders: response.data,
            meta: response.meta ?? { current_page: 1, last_page: 1, per_page: response.data.length, total: response.data.length },
        };
    },

    async show(orderId: string, signal?: AbortSignal): Promise<Order> {
        const response = await apiRequest<Order>(`/api/orders/${encodeURIComponent(orderId)}`, { signal });

        return response.data;
    },

    /**
     * Idempotensi checkout memakai header `Idempotency-Key`; backend menimpa field body dengan nilai header.
     */
    async checkout(payload: CheckoutPayload, idempotencyKey: string): Promise<Order> {
        const response = await apiRequest<Order>('/api/orders', {
            method: 'POST',
            body: payload,
            headers: { 'Idempotency-Key': idempotencyKey },
        });

        return response.data;
    },

    async cancel(orderId: string): Promise<Order> {
        const response = await apiRequest<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' });

        return response.data;
    },
};
