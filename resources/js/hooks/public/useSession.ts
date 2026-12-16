import { useEffect } from 'react';
import { router } from '@inertiajs/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clearAuth } from '@/lib/auth-storage';
import { authService } from '@/services/public/auth.service';
import { clearCredentials } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export function useSession() {
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);

    return { user, token, isAuthenticated: Boolean(user && token) };
}

/**
 * Memvalidasi token tersimpan ke server saat halaman dimuat. Token yang sudah
 * dicabut atau kedaluwarsa menghasilkan 401, yang membersihkan sesi lokal di apiRequest.
 */
export function useSessionValidation() {
    const { isAuthenticated } = useSession();

    return useQuery({
        queryKey: ['auth', 'me'],
        queryFn: ({ signal }) => authService.me(signal),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 5,
        retry: false,
    });
}

export function useLogout() {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => authService.logout(),
        // Sesi lokal selalu dibersihkan, termasuk bila token sudah tidak berlaku di server.
        onSettled: () => {
            clearAuth();
            dispatch(clearCredentials());
            queryClient.clear();
            router.visit('/');
        },
    });
}

/**
 * Mengarahkan tamu ke halaman login sambil membawa halaman tujuan.
 */
export function useRequireAuth() {
    const session = useSession();

    useEffect(() => {
        if (!session.isAuthenticated) {
            const target = `${window.location.pathname}${window.location.search}`;
            router.visit(`/login?redirect=${encodeURIComponent(target)}`, { replace: true });
        }
    }, [session.isAuthenticated]);

    return session;
}
