import { fetchJson } from '@/lib/api';
import { apiRequest } from '@/lib/customer-api';
import type { ApiResponse } from '@/types';
import type { ArticleCommentItem } from '@/types/public';

export const commentService = {
    /** Publik: hanya komentar yang disetujui, lengkap dengan balasannya. */
    async list(slug: string): Promise<ArticleCommentItem[]> {
        const response = await fetchJson<ApiResponse<ArticleCommentItem[]>>(`/api/articles/${encodeURIComponent(slug)}/comments`);

        return response.data;
    },

    async create(slug: string, content: string, parentId?: string): Promise<ArticleCommentItem> {
        const response = await apiRequest<ArticleCommentItem>(`/api/articles/${encodeURIComponent(slug)}/comments`, {
            method: 'POST',
            body: { content, parent_id: parentId },
        });

        return response.data;
    },

    async update(commentId: string, content: string): Promise<ArticleCommentItem> {
        const response = await apiRequest<ArticleCommentItem>(`/api/article-comments/${encodeURIComponent(commentId)}`, {
            method: 'PATCH',
            body: { content },
        });

        return response.data;
    },

    async remove(commentId: string): Promise<void> {
        await apiRequest<null>(`/api/article-comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' });
    },
};
