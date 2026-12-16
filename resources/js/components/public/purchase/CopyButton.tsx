import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

type CopyButtonProps = {
    value: string;
    label: string;
};

export function CopyButton({ value, label }: CopyButtonProps) {
    const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

    useEffect(() => {
        if (state === 'idle') {
            return;
        }

        const timer = window.setTimeout(() => setState('idle'), 2000);

        return () => window.clearTimeout(timer);
    }, [state]);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setState('copied');
        } catch {
            // Clipboard API tidak tersedia (mis. konteks non-HTTPS); nomor tetap terlihat untuk disalin manual.
            setState('failed');
        }
    };

    return (
        <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={`Salin ${label}`} className="gap-1.5">
            {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            <span aria-live="polite">{state === 'copied' ? 'Tersalin' : state === 'failed' ? 'Salin manual' : 'Salin'}</span>
        </Button>
    );
}
