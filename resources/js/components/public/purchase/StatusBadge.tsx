import { Badge } from '@/components/ui/badge';
import {
    ORDER_STATUS_LABELS,
    ORDER_STATUS_TONES,
    PAYMENT_STATUS_LABELS,
    PAYMENT_STATUS_TONES,
    STATUS_TONE_CLASSNAMES,
} from '@/contants/public/purchase';
import { cn } from '@/lib/utils';
import type { OrderStatus, PaymentStatus } from '@/types/public';

const badgeClassName = 'h-6 px-2.5 text-xs font-semibold';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
    const tone = ORDER_STATUS_TONES[status] ?? 'neutral';

    return <Badge className={cn(badgeClassName, STATUS_TONE_CLASSNAMES[tone])}>{ORDER_STATUS_LABELS[status] ?? status}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
    const tone = PAYMENT_STATUS_TONES[status] ?? 'neutral';

    return <Badge className={cn(badgeClassName, STATUS_TONE_CLASSNAMES[tone])}>{PAYMENT_STATUS_LABELS[status] ?? status}</Badge>;
}
