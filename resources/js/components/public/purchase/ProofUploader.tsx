import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { ImageUp, LoaderCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PROOF_ACCEPTED_TYPES, PROOF_MAX_BYTES } from '@/contants/public/purchase';
import { useUploadProof } from '@/hooks/public/usePayments';

type ProofUploaderProps = {
    orderId: string;
    paymentId: string;
};

function validateProof(file: File): string | null {
    if (!(PROOF_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
        return 'Format file harus JPG, PNG, atau WebP.';
    }

    if (file.size > PROOF_MAX_BYTES) {
        return 'Ukuran file maksimal 10 MB.';
    }

    return null;
}

export function ProofUploader({ orderId, paymentId }: ProofUploaderProps) {
    const inputId = useId();
    const upload = useUploadProof(orderId);
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);

    // Object URL harus dilepas agar tidak bocor saat file diganti atau komponen dilepas.
    useEffect(() => {
        if (!file) {
            setPreviewUrl(null);

            return;
        }

        const url = URL.createObjectURL(file);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] ?? null;
        upload.reset();

        if (!selected) {
            setFile(null);
            setFileError(null);

            return;
        }

        const problem = validateProof(selected);
        setFileError(problem);
        setFile(problem ? null : selected);
    };

    const errorMessage = fileError ?? (upload.isError ? upload.error.message : null);

    return (
        <div className="flex flex-col gap-3">
            <Label htmlFor={inputId} className="font-semibold text-foreground">
                Unggah bukti transfer
            </Label>
            <input
                id={inputId}
                type="file"
                accept={PROOF_ACCEPTED_TYPES.join(',')}
                onChange={onChange}
                disabled={upload.isPending}
                aria-describedby={`${inputId}-hint`}
                aria-invalid={Boolean(errorMessage)}
                className="block w-full cursor-pointer rounded-md border border-input bg-background text-sm text-muted-foreground file:mr-4 file:cursor-pointer file:border-0 file:bg-primary file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-primary/90"
            />
            <p id={`${inputId}-hint`} className="text-xs text-muted-foreground/85">
                JPG, PNG, atau WebP, maksimal 10 MB. Bukti hanya dapat diunggah sekali.
            </p>

            {previewUrl && (
                <img src={previewUrl} alt="Pratinjau bukti transfer" className="max-h-56 w-fit max-w-full rounded-md border border-border object-contain" />
            )}

            {errorMessage && (
                <Alert variant="destructive" role="alert">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            <Button
                type="button"
                disabled={!file || upload.isPending}
                onClick={() => file && upload.mutate({ paymentId, proof: file })}
                className="h-11 gap-2 self-start text-white hover:bg-primary/90"
            >
                {upload.isPending ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                    <ImageUp className="size-4" aria-hidden="true" />
                )}
                {upload.isPending ? 'Mengunggah…' : upload.isError ? 'Coba unggah lagi' : 'Kirim bukti'}
            </Button>
        </div>
    );
}
