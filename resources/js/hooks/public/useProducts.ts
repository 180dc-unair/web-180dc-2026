import { useQuery } from '@tanstack/react-query';
import { productService } from '@/services/public/product.service';

export const productKeys = {
    all: ['products'] as const,
    list: () => [...productKeys.all, 'list'] as const,
    page: (perPage: number, page: number) => [...productKeys.all, 'page', perPage, page] as const,
    detail: (slug: string) => [...productKeys.all, 'detail', slug] as const,
    categories: () => [...productKeys.all, 'categories'] as const,
};

export function useProducts() {
    return useQuery({
        queryKey: productKeys.list(),
        queryFn: () => productService.list(),
    });
}

/** Satu halaman produk dari backend; dipakai carousel di landing. */
export function useProductPage(perPage: number, page = 1) {
    return useQuery({
        queryKey: productKeys.page(perPage, page),
        queryFn: () => productService.listPage(perPage, page),
        staleTime: 1000 * 60,
    });
}

export function useProduct(slug: string) {
    return useQuery({
        queryKey: productKeys.detail(slug),
        queryFn: () => productService.show(slug),
    });
}

export function useProductCategories() {
    return useQuery({
        queryKey: productKeys.categories(),
        queryFn: () => productService.listCategories(),
        staleTime: 1000 * 60 * 5,
    });
}
