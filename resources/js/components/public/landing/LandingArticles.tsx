import { useRef } from 'react';
import { ArticleCard } from '@/components/public/articles/ArticleCard';
import { EmptyState } from '@/components/public/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { FeaturedArticleCard } from '@/components/public/articles/FeaturedArticleCard';
import { LANDING_ARTICLES } from '@/contants/public/landing';
import { useArticles } from '@/hooks/public/useArticles';
import { useReveal } from '@/hooks/public/useReveal';
import { cn } from '@/lib/utils';
import { Container } from '../layout/Container';
import { SectionHeader } from './SectionHeader';

export function LandingArticles() {
    const sectionRef = useRef<HTMLElement>(null);
    useReveal(sectionRef);

    const articlesQuery = useArticles({});
    const [featured, ...others] = articlesQuery.data ?? [];
    const sideArticles = others.slice(0, LANDING_ARTICLES.sideLimit);

    return (
        <section ref={sectionRef} className="bg-secondary py-16 lg:py-24">
            <Container className="flex flex-col gap-10">
                <SectionHeader
                    title={LANDING_ARTICLES.title}
                    accent={LANDING_ARTICLES.accent}
                    action={LANDING_ARTICLES.viewAll}
                />
                {articlesQuery.isPending && (
                    <div className="grid gap-10 lg:grid-cols-3" aria-busy="true" aria-label="Memuat artikel">
                        <Skeleton className="aspect-video w-full rounded-xl lg:col-span-2" />
                        <div className="flex flex-col gap-6">
                            {[0, 1, 2].map((index) => (
                                <Skeleton key={index} className="h-24 w-full rounded-lg" />
                            ))}
                        </div>
                    </div>
                )}

                {articlesQuery.isError && <EmptyState title="Articles could not be loaded" description={articlesQuery.error.message} />}

                {articlesQuery.isSuccess && !featured && (
                    <EmptyState title="No articles yet" description="Published articles will appear here." />
                )}

                {featured && (
                    <div className={cn('grid gap-10', sideArticles.length > 0 && 'lg:grid-cols-3')}>
                        <div data-reveal className={cn(sideArticles.length > 0 && 'lg:col-span-2')}>
                            <FeaturedArticleCard article={featured} variant="stacked" />
                        </div>
                        {sideArticles.length > 0 && (
                            <ul className="flex flex-col gap-6">
                                {sideArticles.map((article) => (
                                    <li key={article.id} data-reveal>
                                        <ArticleCard article={article} variant="compact" />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </Container>
        </section>
    );
}