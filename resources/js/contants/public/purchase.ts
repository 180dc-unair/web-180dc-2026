import type { OrderStatus, PaymentStatus } from '@/types/public';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
    pending: 'Menunggu pembayaran',
    paid: 'Dibayar',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
    pending: 'Menunggu',
    paid: 'Berhasil',
    failed: 'Gagal',
    expired: 'Kedaluwarsa',
    cancelled: 'Dibatalkan',
};

type StatusTone = 'warning' | 'success' | 'danger' | 'neutral';

export const STATUS_TONE_CLASSNAMES: Record<StatusTone, string> = {
    warning: 'bg-amber-100 text-amber-900',
    success: 'bg-primary/15 text-accent-foreground',
    danger: 'bg-destructive/10 text-destructive',
    neutral: 'bg-muted text-muted-foreground',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, StatusTone> = {
    pending: 'warning',
    paid: 'success',
    completed: 'success',
    cancelled: 'neutral',
    expired: 'neutral',
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, StatusTone> = {
    pending: 'warning',
    paid: 'success',
    failed: 'danger',
    expired: 'neutral',
    cancelled: 'neutral',
};

export const ORDER_FILTER_OPTIONS: { label: string; value: OrderStatus | 'all' }[] = [
    { label: 'Semua', value: 'all' },
    { label: ORDER_STATUS_LABELS.pending, value: 'pending' },
    { label: ORDER_STATUS_LABELS.paid, value: 'paid' },
    { label: ORDER_STATUS_LABELS.completed, value: 'completed' },
    { label: ORDER_STATUS_LABELS.cancelled, value: 'cancelled' },
    { label: ORDER_STATUS_LABELS.expired, value: 'expired' },
];

export const CART_INVALID_REASONS: Record<string, string> = {
    inactive: 'Produk ini sudah tidak dijual.',
    out_of_stock: 'Stok tidak mencukupi untuk jumlah ini.',
};

export const PROOF_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const PROOF_MAX_BYTES = 10 * 1024 * 1024;

export const PURCHASE_COPY = {
    cartTitle: 'Keranjang Belanja',
    checkoutTitle: 'Checkout',
    ordersTitle: 'Pesanan Saya',
    emptyCartTitle: 'Keranjang masih kosong',
    emptyCartDescription: 'Pilih produk dari toko 180DC, lalu kembali ke sini untuk menyelesaikan pembelian.',
    emptyOrdersTitle: 'Belum ada pesanan',
    emptyOrdersDescription: 'Pesanan yang Anda buat akan muncul di sini beserta status pembayarannya.',
};
