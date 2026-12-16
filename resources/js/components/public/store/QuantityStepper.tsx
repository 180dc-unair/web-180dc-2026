import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

type QuantityStepperProps = {
    value: number;
    max: number;
    onChange: (value: number) => void;
    disabled?: boolean;
    label?: string;
};

export function QuantityStepper({ value, max, onChange, disabled = false, label = 'jumlah' }: QuantityStepperProps) {
    return (
        <div className="flex h-11 shrink-0 items-center gap-1 rounded-sm border border-muted-foreground/25 px-1.5">
            <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Kurangi ${label}`}
                disabled={disabled || value <= 1}
                onClick={() => onChange(Math.min(Math.max(value - 1, 1), max))}
                className="text-muted-foreground/85"
            >
                <Minus />
            </Button>
            <span aria-live="polite" className="min-w-6 text-center font-semibold text-muted-foreground">
                {value}
            </span>
            <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Tambah ${label}`}
                disabled={disabled || value >= max}
                onClick={() => onChange(Math.min(value + 1, max))}
                className="text-muted-foreground"
            >
                <Plus />
            </Button>
        </div>
    );
}
