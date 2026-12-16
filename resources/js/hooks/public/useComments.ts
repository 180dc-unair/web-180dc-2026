import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { commentService } from '@/services/public/comment.service';

export const commentKeys = {
    list: (slug: string) => ['comments', slug] as const,
};

export function useArticleComments(slug: string) {
    return useQuery({
        queryKey: commentKeys.list(slug),
        queryFn: () => commentService.list(slug),
    });
}

/**
 * Setiap mutasi membaca ulang daftar dari server; komentar tidak pernah ditambahkan secara lokal.
 */
function useCommentMutation<TVariables, TResult>(slug: string, mutationFn: (variables: TVariables) => Promise<TResult>) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn,
        onSettled: () => queryClient.invalidateQueries({ queryKey: commentKeys.list(slug) }),
    });
}

export function useCreateComment(slug: string) {
    return useCommentMutation(slug, ({ content, parentId }: { content: string; parentId?: string }) =>
        commentService.create(slug, content, parentId),
    );
}

export function useUpdateComment(slug: string) {
    return useCommentMutation(slug, ({ commentId, content }: { commentId: string; content: string }) =>
        commentService.update(commentId, content),
    );
}

export function useDeleteComment(slug: string) {
    return useCommentMutation(slug, (commentId: string) => commentService.remove(commentId));
}
