import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { LoaderCircle, MessageSquare } from 'lucide-react';
import { EmptyState } from '@/components/public/EmptyState';
import { Container } from '@/components/public/layout/Container';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useArticleComments, useCreateComment, useDeleteComment, useUpdateComment } from '@/hooks/public/useComments';
import { useSession } from '@/hooks/public/useSession';
import { formatDate, getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ArticleCommentItem } from '@/types/public';

const MAX_LENGTH = 2000;

type EditorProps = {
    slug: string;
    /** Balasan: id komentar induk. */
    parentId?: string;
    /** Penyuntingan: komentar yang diubah. */
    editing?: ArticleCommentItem;
    placeholder: string;
    submitLabel: string;
    autoFocus?: boolean;
    onDone?: () => void;
    onCancel?: () => void;
};

function CommentEditor({ slug, parentId, editing, placeholder, submitLabel, autoFocus, onDone, onCancel }: EditorProps) {
    const [content, setContent] = useState(editing?.content ?? '');
    const create = useCreateComment(slug);
    const update = useUpdateComment(slug);
    const mutation = editing ? update : create;
    const trimmed = content.trim();
    const label = editing ? 'Edit komentar' : parentId ? 'Tulis balasan' : 'Tulis komentar';

    const submit = () => {
        if (trimmed === '' || mutation.isPending) {
            return;
        }

        const options = {
            onSuccess: () => {
                setContent('');
                onDone?.();
            },
        };

        if (editing) {
            update.mutate({ commentId: editing.id, content: trimmed }, options);
        } else {
            create.mutate({ content: trimmed, parentId }, options);
        }
    };

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
            className="flex flex-col gap-3"
        >
            <label className="sr-only" htmlFor={`editor-${editing?.id ?? parentId ?? 'new'}`}>
                {label}
            </label>
            <Textarea
                id={`editor-${editing?.id ?? parentId ?? 'new'}`}
                value={content}
                onChange={(event) => setContent(event.target.value.slice(0, MAX_LENGTH))}
                onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                        event.preventDefault();
                        submit();
                    }
                }}
                rows={parentId || editing ? 3 : 4}
                placeholder={placeholder}
                autoFocus={autoFocus}
                disabled={mutation.isPending}
                aria-invalid={mutation.isError}
                className="min-h-20 rounded-xl bg-card text-base"
            />
            {mutation.isError && (
                <Alert variant="destructive" role="alert">
                    <AlertDescription>{mutation.error.message}</AlertDescription>
                </Alert>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground/75" aria-live="off">
                    {content.length}/{MAX_LENGTH}
                </span>
                <div className="flex gap-2">
                    {onCancel && (
                        <Button type="button" variant="ghost" onClick={onCancel} disabled={mutation.isPending}>
                            Batal
                        </Button>
                    )}
                    <Button type="submit" disabled={trimmed === '' || mutation.isPending} className="h-10 gap-2 rounded-full px-6 text-white">
                        {mutation.isPending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                        {mutation.isPending ? 'Mengirim…' : submitLabel}
                    </Button>
                </div>
            </div>
        </form>
    );
}

type ItemProps = {
    slug: string;
    comment: ArticleCommentItem;
    canReply: boolean;
};

function CommentItem({ slug, comment, canReply }: ItemProps) {
    const { user } = useSession();
    const [mode, setMode] = useState<'view' | 'edit' | 'reply'>('view');
    const [confirmDelete, setConfirmDelete] = useState(false);
    const remove = useDeleteComment(slug);

    const name = comment.user?.name ?? 'Pengguna dihapus';
    const mine = Boolean(user && comment.user && String(user.id) === String(comment.user.id));
    const canManage = mine || user?.role === 'admin';
    const edited = new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime() > 1000;
    const replies = [...(comment.replies ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));

    return (
        <li className="flex flex-col gap-4">
            <article className="flex gap-4">
                <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-accent-foreground"
                >
                    {getInitials(name)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <header className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <h3 className="font-bold text-foreground">{name}</h3>
                        <time dateTime={comment.created_at} className="text-xs text-muted-foreground/75">
                            {formatDate(comment.created_at)}
                            {edited && ' · diedit'}
                        </time>
                    </header>

                    {mode === 'edit' ? (
                        <CommentEditor
                            slug={slug}
                            editing={comment}
                            placeholder="Edit komentar Anda"
                            submitLabel="Simpan"
                            autoFocus
                            onDone={() => setMode('view')}
                            onCancel={() => setMode('view')}
                        />
                    ) : (
                        <p className="leading-7 break-words whitespace-pre-wrap text-muted-foreground">{comment.content}</p>
                    )}

                    {mode === 'view' && (canReply || canManage) && (
                        <div className="flex flex-wrap gap-4 text-sm font-semibold">
                            {canReply && (
                                <button type="button" onClick={() => setMode('reply')} className="text-primary hover:underline focus-visible:underline">
                                    Balas
                                </button>
                            )}
                            {canManage && (
                                <>
                                    {mine && (
                                        <button type="button" onClick={() => setMode('edit')} className="text-muted-foreground hover:text-primary hover:underline focus-visible:underline">
                                            Edit
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(true)}
                                        disabled={remove.isPending}
                                        className="text-muted-foreground hover:text-destructive hover:underline focus-visible:underline"
                                    >
                                        Hapus
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {remove.isError && (
                        <Alert variant="destructive" role="alert">
                            <AlertDescription>{remove.error.message}</AlertDescription>
                        </Alert>
                    )}

                    {mode === 'reply' && (
                        <div className="mt-2">
                            <CommentEditor
                                slug={slug}
                                parentId={comment.id}
                                placeholder={`Balas ${name}`}
                                submitLabel="Kirim balasan"
                                autoFocus
                                onDone={() => setMode('view')}
                                onCancel={() => setMode('view')}
                            />
                        </div>
                    )}
                </div>
            </article>

            {replies.length > 0 && (
                <ul className="ml-5 flex flex-col gap-5 border-l-2 border-primary/25 pl-5 sm:ml-14">
                    {replies.map((reply) => (
                        <CommentItem key={reply.id} slug={slug} comment={reply} canReply={false} />
                    ))}
                </ul>
            )}

            <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus komentar?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {comment.parent_id ? 'Komentar ini akan dihapus.' : 'Komentar ini beserta seluruh balasannya akan dihapus.'} Tindakan ini tidak dapat dibatalkan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={() => {
                                remove.mutate(comment.id);
                                setConfirmDelete(false);
                            }}
                        >
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </li>
    );
}

export function ArticleComments({ slug }: { slug: string }) {
    const { isAuthenticated } = useSession();
    const comments = useArticleComments(slug);
    const roots = comments.data ?? [];
    const total = roots.reduce((count, comment) => count + 1 + (comment.replies?.length ?? 0), 0);

    return (
        <section aria-labelledby="comments-heading" className="bg-secondary">
            <Container className="flex flex-col gap-8 py-16 lg:py-20">
                <h2 id="comments-heading" className="text-[32px] leading-10.5 font-extrabold text-foreground">
                    Comments{comments.isSuccess && <span className="text-primary"> ({total})</span>}
                </h2>

                {isAuthenticated ? (
                    <div className="ab ab--light rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                        <CommentEditor slug={slug} placeholder="Bagikan pendapat Anda tentang artikel ini…" submitLabel="Kirim komentar" />
                    </div>
                ) : (
                    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
                        <p className="flex items-center gap-3 text-muted-foreground">
                            <MessageSquare className="size-5 text-primary" aria-hidden="true" />
                            Masuk untuk ikut berdiskusi di artikel ini.
                        </p>
                        <Link
                            href={`/login?redirect=${encodeURIComponent(typeof window === 'undefined' ? '/articles' : window.location.pathname)}`}
                            className={cn(buttonVariants(), 'h-11 rounded-full px-7 text-sm font-semibold text-white')}
                        >
                            Sign In
                        </Link>
                    </div>
                )}

                {comments.isPending && (
                    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat komentar">
                        {[0, 1].map((index) => (
                            <div key={index} className="flex gap-4">
                                <Skeleton className="size-11 rounded-full" />
                                <div className="flex flex-1 flex-col gap-2">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-2/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {comments.isError && (
                    <EmptyState
                        title="Komentar tidak dapat dimuat"
                        description={comments.error.message}
                        actions={
                            <Button onClick={() => comments.refetch()} className="text-white">
                                Coba lagi
                            </Button>
                        }
                    />
                )}

                {comments.isSuccess && roots.length === 0 && (
                    <EmptyState title="Belum ada komentar" description="Jadilah yang pertama menanggapi artikel ini." />
                )}

                {roots.length > 0 && (
                    <ul className="flex flex-col gap-8">
                        {roots.map((comment) => (
                            <CommentItem key={comment.id} slug={slug} comment={comment} canReply={isAuthenticated} />
                        ))}
                    </ul>
                )}
            </Container>
        </section>
    );
}
