import { useQuery } from '@tanstack/react-query';
import { teamService } from '@/services/public/team.service';

export function useTeamMembers(perPage = 24) {
    return useQuery({
        queryKey: ['team-members', 'list', perPage],
        queryFn: () => teamService.list(perPage),
        staleTime: 1000 * 60 * 5,
    });
}
