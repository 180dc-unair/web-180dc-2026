import type { PropsWithChildren } from 'react';
import { Head } from '@inertiajs/react';
import { formatPageTitle, SITE_NAME } from '@/lib/seo';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

type PublicLayoutProps = PropsWithChildren<{
    title: string;
    description?: string;
    noindex?: boolean;
    type?: 'website' | 'article';
}>;

export function PublicLayout({ title, description, noindex = false, type = 'website', children }: PublicLayoutProps) {
    return (
        <>
            <Head title={title}>
                {description && <meta name="description" content={description} />}
                <meta property="og:site_name" content={SITE_NAME} />
                <meta property="og:type" content={type} />
                <meta property="og:title" content={formatPageTitle(title)} />
                {description && <meta property="og:description" content={description} />}
                <meta name="twitter:card" content="summary" />
                {noindex && <meta name="robots" content="noindex, nofollow" />}
            </Head>
            <div className="flex min-h-screen flex-col bg-background text-muted-foreground">
                <SiteHeader />
                <main className="flex-1">{children}</main>
                <SiteFooter />
            </div>
        </>
    );
}
