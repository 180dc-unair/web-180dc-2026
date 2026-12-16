import { useQuery } from '@tanstack/react-query';
import { clientService } from '@/services/public/client.service';

export function useClients(perPage: number) {
    return useQuery({
        queryKey: ['clients', 'list', perPage],
        queryFn: () => clientService.list(perPage),
        staleTime: 1000 * 60 * 5,
    });
}

/** Klien beserta `meta.total` dari server. */
export function useClientList(perPage: number) {
    return useQuery({
        queryKey: ['clients', 'list-meta', perPage],
        queryFn: () => clientService.listWithMeta(perPage),
        staleTime: 1000 * 60 * 5,
    });
}
