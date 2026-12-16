const STORAGE_KEY = 'pending-purchase';
const MAX_AGE_MS = 30 * 60 * 1000;

export type PendingPurchase = {
    productId: string;
    quantity: number;
    /** `cart`: tambahkan ke keranjang. `buy`: tambahkan lalu lanjut ke checkout. */
    action: 'cart' | 'buy';
    savedAt: number;
};

/**
 * Menyimpan niat pembelian tamu agar bisa dilanjutkan setelah login.
 * Hanya berisi id produk dan jumlah; harga dan stok tetap divalidasi server.
 */
export function savePendingPurchase(purchase: Omit<PendingPurchase, 'savedAt'>): void {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...purchase, savedAt: Date.now() }));
    } catch {
        // Storage tidak tersedia; pengguna cukup menekan tombol beli lagi.
    }
}

/**
 * Mengambil niat pembelian untuk produk tertentu sekali saja, lalu menghapusnya.
 */
export function consumePendingPurchase(productId: string): PendingPurchase | null {
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return null;
        }

        const purchase = JSON.parse(raw) as PendingPurchase;

        if (purchase.productId !== productId) {
            return null;
        }

        window.sessionStorage.removeItem(STORAGE_KEY);

        const valid =
            Number.isInteger(purchase.quantity) &&
            purchase.quantity >= 1 &&
            (purchase.action === 'cart' || purchase.action === 'buy') &&
            Date.now() - purchase.savedAt < MAX_AGE_MS;

        return valid ? purchase : null;
    } catch {
        return null;
    }
}
