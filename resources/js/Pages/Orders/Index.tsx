import { useRef } from 'react';
import { Link } from '@inertiajs/react';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/public/EmptyState';
import { FilterChips } from '@/components/public/FilterChips';
import { PaginationNav } from '@/components/public/PaginationNav';
import { PurchasePageShell } from '@/components/public/purchase/PurchasePageShell';
import { OrderStatusBadge } from '@/components/public/purchase/StatusBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ORDER_FILTER_OPTIONS, PURCHASE_COPY } from '@/contants/public/purchase';
import { useOrders } from '@/hooks/public/useOrders';
import { useQueryParams } from '@/hooks/public/useQueryParams';
import { useStaggerIn } from '@/hooks/public/useStaggerIn';
import { useRequireAuth } from '@/hooks/public/useSession';
import { formatDateTime, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { OrderStatus } from '@/types/public';

const PER_PAGE = 10;
const QUERY_DEFAULTS = { status: 'all', page: '1' };
const breadcrumb = [{ label: 'Home', href: '/' }, { label: 'Pesanan Saya' }];

export default function OrdersIndex() {
    const { isAuthenticated } = useRequireAuth();
    const [params, setParams] = useQueryParams(QUERY_DEFAULTS);
    const status = params.status === 'all' ? undefined : (params.status as OrderStatus);
    const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
    const orders = useOrders({ status, page, per_page: PER_PAGE });
    const listRef = useRef<HTMLUListElement>(null);
    useStaggerIn(listRef, orders.isPlaceholderData ? '' : (orders.data?.orders.map((order) => order.id).join(',') ?? ''));

    return (
        <PurchasePageShell
            title={PURCHASE_COPY.ordersTitle}
            description="Riwayat pesanan beserta status pembayarannya."
            breadcrumb={breadcrumb}
        >
            <FilterChips
                label="Filter status pesanan"
                options={ORDER_FILTER_OPTIONS}
                value={params.status}
                onChange={(value) => setParams({ status: value, page: '1' })}
            />

            {(!isAuthenticated || orders.isPending) && !orders.isError && (
                <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat pesanan">
                    {[0, 1, 2].map((index) => (
                        <Skeleton key={index} className="h-28 w-full" />
                    ))}
                </div>
            )}

            {orders.isError && (
                <EmptyState
                    title="Pesanan tidak dapat dimuat"
                    description={orders.error.message}
                    actions={
                        <Button onClick={() => orders.refetch()} className="text-white">
                            Coba lagi
                        </Button>
                    }
                />
            )}

            {orders.data && orders.data.orders.length === 0 && (
                <EmptyState
                    title={status ? 'Tidak ada pesanan dengan status ini' : PURCHASE_COPY.emptyOrdersTitle}
                    description={status ? 'Coba pilih status lain.' : PURCHASE_COPY.emptyOrdersDescription}
                    actions={
                        status ? (
                            <Button variant="outline" onClick={() => setParams({ status: 'all', page: '1' })}>
                                Reset filter
                            </Button>
                        ) : (
                            <Link href="/store" className={cn(buttonVariants(), 'gap-2 text-white')}>
                                <ShoppingBag className="size-4" aria-hidden="true" />
                                Jelajahi toko
                            </Link>
                        )
                    }
                />
            )}

            {orders.data && orders.data.orders.length > 0 && (
                <>
                    <ul ref={listRef} className={cn('flex flex-col gap-4 transition-opacity', orders.isPlaceholderData && 'opacity-60')}>
                        {orders.data.orders.map((order) => (
                            <li key={order.id}>
                                <Link
                                    href={`/orders/${order.id}`}
                                    className="group flex flex-col gap-3 rounded-md border border-border bg-card p-5 transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 flex-col gap-1.5">
                                        <p className="font-bold text-foreground group-hover:text-primary">{order.order_number}</p>
                                        <p className="text-sm text-muted-foreground/85">
                                            {formatDateTime(order.created_at)}
                                            {order.item_count !== null && ` · ${order.item_count} item`}
                                        </p>
                                    </div>
                                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                                        <OrderStatusBadge status={order.status} />
                                        <p className="font-extrabold text-foreground">{formatPrice(order.total_amount)}</p>
                                        <ChevronRight className="hidden size-5 text-muted-foreground/60 sm:block" aria-hidden="true" />
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    <PaginationNav
                        currentPage={orders.data.meta.current_page}
                        totalPages={orders.data.meta.last_page}
                        onPageChange={(next) => setParams({ page: String(next) })}
                    />
                </>
            )}
        </PurchasePageShell>
    );
}
