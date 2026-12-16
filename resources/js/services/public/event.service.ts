import { fetchList } from '@/lib/api';
import { buildUrl } from '@/lib/url';
import type { EventItem, ListResult } from '@/types/public';

export const eventService = {
    list(perPage = 12): Promise<ListResult<EventItem>> {
        return fetchList<EventItem>(buildUrl('/api/events', { per_page: perPage, sort: 'start_at', direction: 'asc' }));
    },
};
