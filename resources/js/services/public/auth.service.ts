import { apiRequest } from '@/lib/customer-api';
import { postJson } from '@/lib/api';
import type { ApiResponse } from '@/types';
import type { AuthResult, AuthUser, LoginPayload, RegisterPayload } from '@/types/public';

export const authService = {
    async login(payload: LoginPayload): Promise<AuthResult> {
        const response = await postJson<ApiResponse<AuthResult>>('/api/auth/login', payload);

        return response.data;
    },

    async register(payload: RegisterPayload): Promise<void> {
        await postJson<ApiResponse<unknown>>('/api/auth/register', payload);
    },

    async me(signal?: AbortSignal): Promise<AuthUser> {
        const response = await apiRequest<AuthUser>('/api/auth/me', { signal });

        return response.data;
    },

    async logout(): Promise<void> {
        await apiRequest<null>('/api/auth/logout', { method: 'POST' });
    },
};
