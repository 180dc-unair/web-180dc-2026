import { apiRequest } from '@/lib/customer-api';
import type { Payment, PaymentMethod } from '@/types/public';

export const paymentService = {
    async listMethods(signal?: AbortSignal): Promise<PaymentMethod[]> {
        const response = await apiRequest<PaymentMethod[]>('/api/payment-methods', { signal });

        return response.data;
    },

    async create(orderId: string, paymentMethodCode: string, idempotencyKey: string): Promise<Payment> {
        const response = await apiRequest<Payment>(`/api/orders/${encodeURIComponent(orderId)}/payments`, {
            method: 'POST',
            body: { payment_method_code: paymentMethodCode, idempotency_key: idempotencyKey },
        });

        return response.data;
    },

    async show(paymentId: string, signal?: AbortSignal): Promise<Payment> {
        const response = await apiRequest<Payment>(`/api/payments/${encodeURIComponent(paymentId)}`, { signal });

        return response.data;
    },

    async uploadProof(paymentId: string, proof: File): Promise<Payment> {
        const body = new FormData();
        body.append('proof', proof);

        const response = await apiRequest<Payment>(`/api/payments/${encodeURIComponent(paymentId)}/proof`, {
            method: 'POST',
            body,
        });

        return response.data;
    },

    async cancel(paymentId: string): Promise<Payment> {
        const response = await apiRequest<Payment>(`/api/payments/${encodeURIComponent(paymentId)}/cancel`, { method: 'POST' });

        return response.data;
    },
};
