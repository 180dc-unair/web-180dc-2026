import { Briefcase, Building2, FolderKanban, GraduationCap, Globe, HeartHandshake, Sprout, Store, Users, type LucideIcon } from 'lucide-react';
import type { NavLink } from '@/types/public';

// Teks statis di halaman About bersumber dari UNAIR News, "180DC UNAIR, Wadahi Bakat Minat Mahasiswa di Bidang Konsultan".
// Angka jaringan global adalah angka yang dilaporkan artikel tersebut, bukan data internal cabang.
// Atribusi sumber sengaja tidak ditampilkan di halaman (keputusan pemilik).

export const ABOUT_HERO = {
    title: 'About 180DC UNAIR',
    accent: '180DC UNAIR',
    tagline: 'lead integrity, conquer complexity',
    description:
        'The Universitas Airlangga branch of 180 Degrees Consulting: a student-led consultancy providing pro-bono support to non-profits, social organizations, MSMEs, and social enterprises.',
};

export const ABOUT_WHO = {
    title: 'Who We Are',
    accent: 'We Are',
    paragraphs: [
        '180 Degrees Consulting (180DC) is described as the largest student-run consultancy in the world, focused on pro-bono consulting for non-profits, social organizations, MSMEs (UMKM), and social enterprises.',
        '180DC UNAIR was initiated by Reza Nafi Rizqi Musyaffa, a management student at the Faculty of Economics and Business. Many UNAIR students were interested in consulting but had no environment to support them, so the team set out to build one in Surabaya, the second-largest economic center in Indonesia.',
    ],
};

/** `focus` hanya mengarahkan kamera globe 3D saat scroll; tidak mengklaim lokasi cabang. */
export type NetworkItem = {
    value: string;
    label: string;
    caption: string;
    icon: LucideIcon;
    focus: { latitude: number; longitude: number; zoom?: number };
};

export const ABOUT_NETWORK = {
    title: 'The 180DC Network',
    accent: 'Network',
    items: [
        { value: '175+', label: 'Branches', caption: 'Student-run consultancies, with 180DC UNAIR in Surabaya as one of them.', icon: Building2, focus: { latitude: -7.25, longitude: 112.75, zoom: 1.12 } },
        { value: '35+', label: 'Countries', caption: 'One network of students working across borders on the same mission.', icon: Globe, focus: { latitude: 25, longitude: 20 } },
        { value: '7,800+', label: 'Projects', caption: 'Pro-bono consulting for non-profits, social organizations, MSMEs, and social enterprises.', icon: FolderKanban, focus: { latitude: 18, longitude: -80 } },
        { value: '60,000+', label: 'Impact leaders trained', caption: 'Students trained to structure problems, analyze, and communicate with clients.', icon: GraduationCap, focus: { latitude: 8, longitude: 118, zoom: 1.08 } },
    ] satisfies NetworkItem[],
};

export const ABOUT_MISSION = {
    title: 'Our Mission',
    accent: 'Mission',
    items: [
        { title: 'Help MSMEs grow', description: 'Support small businesses to develop, in the hope of reducing poverty.', icon: Sprout },
        { title: 'Build a home for consulting talent', description: 'Give students interested in consulting a place to learn, practice, and grow together.', icon: Users },
        { title: 'Bridge to the professional world', description: 'Connect students with consulting firms and the wider 180DC alumni network.', icon: Briefcase },
    ],
};

export const ABOUT_PROCESS = {
    title: 'How We Work',
    accent: 'We Work',
    steps: [
        { title: 'Train', description: 'Student consultants receive training in structuring problems, analysis, and client communication.' },
        { title: 'Deliver', description: 'Teams invest time and effort in a client’s real consulting project and produce practical recommendations.' },
        { title: 'Learn', description: 'When a project ends, client feedback is used to retrain consultants for the next cohort.' },
    ],
};

/** Frasa pita marquee: moto resmi dan tiga langkah kerja yang sudah ada di halaman ini. */
export const ABOUT_MARQUEE = ['Lead integrity', 'Conquer complexity', 'Train', 'Deliver', 'Learn'];

export const ABOUT_SECTIONS = {
    team: { title: 'Meet the Team', accent: 'the Team' },
    events: { title: 'Upcoming Events', accent: 'Events' },
};

export const ABOUT_CTA = {
    title: 'Explore What We Can Do For You',
    accent: 'Do For You',
    description: 'Browse our consulting services or pick up a toolkit from the store.',
    primaryCta: { label: 'Our Services', href: '/services' } satisfies NavLink,
    secondaryCta: { label: 'Visit the Store', href: '/store' } satisfies NavLink,
};

export const SERVICES_HERO = {
    title: 'Consulting Services',
    accent: 'Services',
    tagline: 'practical, pro-bono, student-led',
    description:
        'From strategy to operations, research, and marketing: structured support for non-profits, social organizations, MSMEs, and social enterprises.',
};

/** Cadangan pita marquee Services saat kategori dari API belum tiba; kata-katanya diambil dari tagline hero. */
export const SERVICES_MARQUEE_FALLBACK = ['Practical', 'Pro-bono', 'Student-led'];

/** Sasaran layanan sebagaimana dinyatakan pada deskripsi resmi 180DC UNAIR dan UNAIR News. */
export const SERVICES_AUDIENCE = {
    title: 'Who We Support',
    accent: 'Support',
    items: [
        { title: 'Non-profits', description: 'Pro-bono consulting for mission-driven organizations.', icon: HeartHandshake },
        { title: 'Social organizations', description: 'Structured, practical recommendations from trained student consultants.', icon: Users },
        { title: 'MSMEs (UMKM)', description: 'Support for small businesses to develop, in the hope of reducing poverty.', icon: Store },
        { title: 'Social enterprises', description: 'Bridging academic theory and real-world impact.', icon: Sprout },
    ] satisfies { title: string; description: string; icon: LucideIcon }[],
};

export const SERVICES_PROCESS = {
    title: 'How an Engagement Works',
    accent: 'Engagement Works',
    steps: ABOUT_PROCESS.steps,
};

export const SERVICES_CTA = {
    title: 'Ready to Make an Impact?',
    accent: 'Make an Impact?',
    description: 'Pick up a toolkit from our store, or get to know the students behind 180DC UNAIR.',
    primaryCta: { label: 'Browse the Store', href: '/store' } satisfies NavLink,
    secondaryCta: { label: 'Meet the Team', href: '/about#team' } satisfies NavLink,
};
