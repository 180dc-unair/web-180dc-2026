import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { serviceService, type ServiceListParams } from '@/services/public/service.service';

export const serviceKeys = {
    all: ['services'] as const,
    list: (params: ServiceListParams) => [...serviceKeys.all, 'list', params] as const,
    detail: (slug: string) => [...serviceKeys.all, 'detail', slug] as const,
    categories: () => [...serviceKeys.all, 'categories'] as const,
};

export function useServices(params: ServiceListParams = {}) {
    return useQuery({
        queryKey: serviceKeys.list(params),
        queryFn: () => serviceService.list(params),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60,
    });
}

export function useService(slug: string) {
    return useQuery({
        queryKey: serviceKeys.detail(slug),
        queryFn: () => serviceService.show(slug),
    });
}

export function useServiceCategories() {
    return useQuery({
        queryKey: serviceKeys.categories(),
        queryFn: () => serviceService.listCategories(),
        staleTime: 1000 * 60 * 5,
    });
}
