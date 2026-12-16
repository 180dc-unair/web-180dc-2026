import { useQuery } from '@tanstack/react-query';
import { eventService } from '@/services/public/event.service';

export function useEvents(perPage = 12) {
    return useQuery({
        queryKey: ['events', 'list', perPage],
        queryFn: () => eventService.list(perPage),
        staleTime: 1000 * 60 * 5,
    });
}
