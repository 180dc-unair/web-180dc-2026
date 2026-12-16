import { useLayoutEffect, useMemo, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { GlowCard } from "@/components/public/effects/GlowCard";
import { useReveal } from "@/hooks/public/useReveal";
import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/public";

type Tier = {
    key: string;
    title: string;
    members: TeamMember[];
};

/**
 * Mengelompokkan anggota menurut level (pangkat terkecil di atas). Level berasal dari data anggota,
 * jadi level baru dari admin otomatis muncul; level tanpa anggota tidak ditampilkan dan anggota
 * tanpa level ditaruh paling bawah.
 */
function buildTiers(members: TeamMember[]): Tier[] {
    const groups = new Map<
        string,
        { rank: number; title: string; members: TeamMember[] }
    >();

    members.forEach((member) => {
        const key = member.level?.id ?? "none";
        const group = groups.get(key) ?? {
            rank: member.level?.rank ?? Number.MAX_SAFE_INTEGER,
            title: member.level?.name ?? "Team",
            members: [],
        };
        group.members.push(member);
        groups.set(key, group);
    });

    return [...groups.entries()]
        .sort(([, a], [, b]) => a.rank - b.rank)
        .map(([key, group]) => ({
            key,
            title: group.title,
            members: group.members,
        }));
}

function Avatar({
    member,
    className,
}: {
    member: TeamMember;
    className?: string;
}) {
    return (
        <div
            className={cn("shrink-0 overflow-hidden bg-primary/10", className)}
        >
            {member.image ? (
                <img
                    src={member.image.url}
                    alt={`Foto ${member.name}`}
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
            ) : (
                <div className="flex size-full items-center justify-center text-3xl font-extrabold text-primary">
                    {getInitials(member.name)}
                </div>
            )}
        </div>
    );
}

/** Departemen hanya ditulis bila belum termuat di jabatan ("Director of Marketing" + "Marketing" tidak diulang). */
function departmentLine(member: TeamMember): string | null {
    const position = member.position?.trim() ?? "";
    const department = member.department?.trim() ?? "";

    return department &&
        !position.toLowerCase().includes(department.toLowerCase())
        ? department
        : null;
}

function SocialLinks({
    member,
    className,
}: {
    member: TeamMember;
    className?: string;
}) {
    const links = [
        member.linkedin_url && { label: "LinkedIn", href: member.linkedin_url },
        member.instagram_url && {
            label: "Instagram",
            href: member.instagram_url,
        },
    ].filter(Boolean) as { label: string; href: string }[];

    if (links.length === 0) {
        return null;
    }

    return (
        <p
            className={cn(
                "flex gap-4 text-sm font-semibold text-primary",
                className,
            )}
        >
            {links.map((link) => (
                <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                >
                    {link.label}
                </a>
            ))}
        </p>
    );
}

/** Kartu horizontal untuk dua level teratas: foto besar di kiri, identitas di kanan. */
function LeaderCard({ member, lead }: { member: TeamMember; lead: boolean }) {
    const department = departmentLine(member);

    return (
        <GlowCard
            className={cn(
                "ab--light group flex w-full items-center gap-5 rounded-3xl border border-border bg-card p-4 shadow-lg sm:gap-7 sm:p-5",
                lead ? "max-w-2xl shadow-xl" : "max-w-xl",
            )}
        >
            <Avatar
                member={member}
                className={cn(
                    "rounded-2xl",
                    lead ? "size-28 sm:size-48" : "size-24 sm:size-36",
                )}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 pr-1 sm:pr-4">
                <h4
                    className={cn(
                        "leading-tight font-extrabold text-foreground",
                        lead ? "text-xl sm:text-3xl" : "text-lg sm:text-2xl",
                    )}
                >
                    {member.name}
                </h4>
                {member.position && (
                    <p className="font-bold text-primary">{member.position}</p>
                )}
                {department && (
                    <p className="text-sm text-muted-foreground/85">
                        {department}
                    </p>
                )}
                {lead && member.bio && (
                    <p className="line-clamp-3 pt-1 text-sm leading-6 text-muted-foreground/90">
                        {member.bio}
                    </p>
                )}
                <SocialLinks member={member} className="pt-1" />
            </div>
        </GlowCard>
    );
}

function ManagerCard({ member }: { member: TeamMember }) {
    const department = departmentLine(member);

    return (
        <GlowCard className="ab--light group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-transform hover:-translate-y-1 motion-reduce:transition-none">
            <Avatar member={member} className="aspect-[4/3] w-full" />
            <div className="flex flex-1 flex-col gap-1 p-5 text-center">
                <h4 className="text-lg font-bold text-foreground">
                    {member.name}
                </h4>
                {member.position && (
                    <p className="text-sm font-semibold text-primary">
                        {member.position}
                    </p>
                )}
                {department && (
                    <p className="text-sm text-muted-foreground/85">
                        {department}
                    </p>
                )}
                <SocialLinks member={member} className="justify-center pt-2" />
            </div>
        </GlowCard>
    );
}

function CompactCard({ member }: { member: TeamMember }) {
    const department = departmentLine(member);

    return (
        <GlowCard className="ab--light group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <Avatar member={member} className="size-16 rounded-full" />
            <div className="min-w-0">
                <h4 className="truncate font-bold text-foreground">
                    {member.name}
                </h4>
                {member.position && (
                    <p className="line-clamp-2 text-sm font-semibold text-primary">
                        {member.position}
                    </p>
                )}
                {department && (
                    <p className="line-clamp-1 text-sm text-muted-foreground/85">
                        {department}
                    </p>
                )}
            </div>
        </GlowCard>
    );
}

/** Garis penghubung antar level; tergambar dari atas ke bawah saat tampil (tanpa animasi pada reduced motion). */
function Connector() {
    const ref = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const element = ref.current;

        if (
            !element ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            return;
        }

        const context = gsap.context(() => {
            gsap.fromTo(
                element,
                { scaleY: 0 },
                {
                    scaleY: 1,
                    duration: 0.8,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: element,
                        start: "top 92%",
                        once: true,
                    },
                },
            );
        });

        return () => context.revert();
    }, []);

    return (
        <span
            ref={ref}
            aria-hidden="true"
            className="my-7 block h-14 w-0.5 origin-top rounded-full bg-linear-to-b from-primary to-primary/10"
        />
    );
}

function TierSection({
    tier,
    index,
    total,
}: {
    tier: Tier;
    index: number;
    total: number;
}) {
    const ref = useRef<HTMLElement>(null);
    useReveal(ref);

    const leaders = index < 2;
    const compact = !leaders && index === total - 1 && total > 3;

    return (
        <section
            ref={ref}
            aria-labelledby={`tier-${tier.key}`}
            className="flex w-full flex-col items-center"
        >
            {index > 0 && <Connector />}
            <h3
                id={`tier-${tier.key}`}
                data-reveal
                className="mb-6 text-2xl font-extrabold tracking-tight text-foreground"
            >
                {tier.title}
            </h3>
            <ul
                className={cn(
                    "w-full gap-6",
                    leaders
                        ? "flex flex-wrap justify-center"
                        : compact
                          ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
                )}
            >
                {tier.members.map((member) => (
                    <li
                        key={member.id}
                        data-reveal
                        className={cn(
                            leaders && "flex w-full justify-center",
                            !leaders && "h-full",
                        )}
                    >
                        {leaders ? (
                            <LeaderCard member={member} lead={index === 0} />
                        ) : compact ? (
                            <CompactCard member={member} />
                        ) : (
                            <ManagerCard member={member} />
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}

export function TeamHierarchy({ members }: { members: TeamMember[] }) {
    const tiers = useMemo(() => buildTiers(members), [members]);

    return (
        <div className="flex flex-col items-center">
            {tiers.map((tier, index) => (
                <TierSection
                    key={tier.key}
                    tier={tier}
                    index={index}
                    total={tiers.length}
                />
            ))}
        </div>
    );
}
