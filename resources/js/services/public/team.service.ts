import { fetchList } from '@/lib/api';
import { buildUrl } from '@/lib/url';
import type { ListResult, TeamMember } from '@/types/public';

export const teamService = {
    list(perPage = 24): Promise<ListResult<TeamMember>> {
        return fetchList<TeamMember>(buildUrl('/api/team-members', { per_page: perPage }));
    },
};
