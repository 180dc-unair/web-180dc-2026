import { CalendarDays, Handshake, Target, Users, type LucideIcon } from 'lucide-react';
import aboutTeam from '@/assets/landing/about-team.jpg';
import impactPreview from '@/assets/landing/impact-preview.png';
import type { NavLink } from '@/types/public';

/**
 * Hanya teks salinan dan gambar statis. Seluruh data dinamis (layanan, produk, klien, artikel, tim,
 * event) dibaca dari API; tidak ada data cadangan yang disimpan di sini.
 */

export const LANDING_HERO = {
    accentWord: 'Social',
    titleLines: ['Accelerating Social', 'Impact Through'],
    titleTail: 'THE',
    badge: '#180WAY',
    description:
        'Empowering social enterprises with student-led consulting excellence. We bridge the gap between academic theory and real-world impact.',
    primaryCta: { label: 'Get Started', href: '/services' } satisfies NavLink,
    secondaryCta: { label: 'Learn More', href: '/about' } satisfies NavLink,
};

/** Angka statistik dihitung dari `meta.total` pada API; di sini hanya label dan ikon. */
export const LANDING_STATS: { key: 'services' | 'partners' | 'team' | 'events'; label: string; icon: LucideIcon }[] = [
    { key: 'services', label: 'Services', icon: Target },
    { key: 'partners', label: 'Partners', icon: Handshake },
    { key: 'team', label: 'Team Members', icon: Users },
    { key: 'events', label: 'Events', icon: CalendarDays },
];

export const LANDING_CTA = {
    title: 'Ready to Start Your Journey?',
    accent: 'Your Journey?',
    description:
        "Whether you're a student looking to make an impact or a social enterprise seeking growth, we're here to help.",
    primaryCta: { label: 'Explore Services', href: '/services' } satisfies NavLink,
    secondaryCta: { label: 'Meet the Team', href: '/about#team' } satisfies NavLink,
};

export const LANDING_ABOUT = {
    title: 'Leading the Future of Social Consulting',
    accent: 'Social Consulting',
    description:
        '180 Degrees Consulting UNAIR provides high-quality consulting services to non-profits and social enterprises. Our teams consist of the brightest students trained to tackle complex business challenges with innovative solutions.',
    image: aboutTeam,
    imageAlt: 'Anggota 180DC UNAIR berdiskusi di depan papan tulis',
};

export const LANDING_IMPACT = {
    title: 'Our Impact & Achievements',
    accent: '& Achievements',
    items: [
        {
            title: 'Global Excellence Awards',
            description: 'Recognized as the top-performing branch in Southeast Asia for three consecutive years.',
        },
        {
            title: 'Measurable Social Growth',
            description: 'Helped local enterprises increase operational efficiency by an average of 35%.',
        },
        {
            title: 'Strategic Partnerships',
            description: 'Connected 20+ clients with global funding agencies and corporate CSR programs.',
        },
    ],
    image: impactPreview,
    imageAlt: 'Maximizing impact, driving growth',
};

export const LANDING_SERVICES = {
    title: 'Our Consulting Services',
    accent: 'Services',
    limit: 3,
    viewAll: { label: 'All Services', href: '/services' } satisfies NavLink,
};

export const LANDING_TOOLKIT = {
    title: 'Toolkit & Digital Assets',
    accent: 'Digital Assets',
    /** Produk yang diminta dari backend per halaman; carousel menampilkan 4 per slide. */
    pageSize: 12,
    viewAll: { label: 'View All Products', href: '/store' } satisfies NavLink,
};

export const LANDING_PARTNERS = {
    badge: 'Trusted By',
    limit: 12,
};

export const LANDING_ARTICLES = {
    title: 'Latest Articles & Perspectives',
    accent: '& Perspectives',
    viewAll: { label: 'View All', href: '/articles' } satisfies NavLink,
    sideLimit: 3,
};
