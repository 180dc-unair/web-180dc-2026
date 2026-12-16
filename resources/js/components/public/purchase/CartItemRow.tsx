import { Link } from '@inertiajs/react';
import { ImageOff, Trash2, TriangleAlert } from 'lucide-react';
import { QuantityStepper } from '@/components/public/store/QuantityStepper';
import { Button } from '@/components/ui/button';
import { MAX_ORDER_QUANTITY } from '@/contants/public/store';
import { CART_INVALID_REASONS } from '@/contants/public/purchase';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CartItem } from '@/types/public';

type CartItemRowProps = {
    item: CartItem;
    busy: boolean;
    onQuantityChange: (item: CartItem, quantity: number) => void;
    onRemove: (item: CartItem) => void;
};

function maxQuantityFor(item: CartItem): number {
    const product = item.product;

    if (!product || product.type !== 'physical') {
        return MAX_ORDER_QUANTITY;
    }

    // Stok 0 atau lebih kecil dari jumlah saat ini tetap membiarkan pengguna menurunkan jumlah.
    return Math.max(1, Math.min(product.stock, MAX_ORDER_QUANTITY));
}

export function CartItemRow({ item, busy, onQuantityChange, onRemove }: CartItemRowProps) {
    const product = item.product;
    const title = product?.title ?? 'Produk tidak tersedia';

    return (
        <li
            className={cn(
                'flex flex-col gap-4 rounded-md border bg-card p-4 sm:flex-row sm:items-center sm:p-5',
                item.is_valid ? 'border-border' : 'border-destructive/40 bg-destructive/5',
            )}
        >
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-primary/10">
                {product?.image ? (
                    <img src={product.image.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                ) : (
                    <ImageOff className="size-6 text-muted-foreground/50" aria-hidden="true" />
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                {product ? (
                    <Link
                        href={`/store/${product.slug}`}
                        className="font-semibold text-foreground transition-colors hover:text-primary focus-visible:underline"
                    >
                        {title}
                    </Link>
                ) : (
                    <p className="font-semibold text-foreground">{title}</p>
                )}
                {product && (
                    <p className="text-sm text-muted-foreground/85">
                        {formatPrice(product.price)}
                        {product.type === 'physical' && ` · stok ${product.stock}`}
                    </p>
                )}
                {!item.is_valid && (
                    <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        {CART_INVALID_REASONS[item.invalid_reason ?? ''] ?? 'Item ini tidak dapat dibeli.'}
                    </p>
                )}
            </div>

            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <QuantityStepper
                    value={item.quantity}
                    max={maxQuantityFor(item)}
                    disabled={busy}
                    label={`jumlah ${title}`}
                    onChange={(quantity) => onQuantityChange(item, quantity)}
                />
                <p className={cn('min-w-28 text-right font-bold', item.is_valid ? 'text-foreground' : 'text-muted-foreground/60 line-through')}>
                    {formatPrice(item.line_total_amount)}
                </p>
            </div>

            <Button
                variant="ghost"
                size="icon"
                aria-label={`Hapus ${title} dari keranjang`}
                disabled={busy}
                onClick={() => onRemove(item)}
                className="self-end text-muted-foreground hover:text-destructive sm:self-center"
            >
                <Trash2 />
            </Button>
        </li>
    );
}
