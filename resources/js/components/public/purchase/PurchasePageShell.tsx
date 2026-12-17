import type { PropsWithChildren } from 'react';
import { Container } from '@/components/public/layout/Container';
import { PublicLayout } from '@/components/public/layout/PublicLayout';
import { PageBreadcrumb } from '@/components/public/PageBreadcrumb';
import type { BreadcrumbEntry } from '@/types/public';

type PurchasePageShellProps = PropsWithChildren<{
    title: string;
    heading?: string;
    description?: string;
    metaDescription?: string;
    noindex?: boolean;
    breadcrumb: BreadcrumbEntry[];
}>;

export function PurchasePageShell({
    title,
    heading,
    description,
    metaDescription,
    noindex = true,
    breadcrumb,
    children,
}: PurchasePageShellProps) {
    return (
        <PublicLayout title={title} description={metaDescription ?? description} noindex={noindex}>
            <Container className="flex flex-col gap-8 pt-10 pb-20">
                <PageBreadcrumb items={breadcrumb} />
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{heading ?? title}</h1>
                    {description && <p className="max-w-2xl text-[15px] leading-6.5 text-muted-foreground">{description}</p>}
                </div>
                {children}
            </Container>
        </PublicLayout>
    );
}
