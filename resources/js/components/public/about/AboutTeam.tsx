import { useRef } from "react";
import { EmptyState } from "@/components/public/EmptyState";
import { SectionHeader } from "@/components/public/landing/SectionHeader";
import { Container } from "@/components/public/layout/Container";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ABOUT_SECTIONS } from "@/contants/public/about";
import { useReveal } from "@/hooks/public/useReveal";
import { useTeamMembers } from "@/hooks/public/useTeam";
import { TeamHierarchy } from "./TeamHierarchy";

export function AboutTeam() {
    const ref = useRef<HTMLElement>(null);
    useReveal(ref);

    const team = useTeamMembers(100);

    return (
        <section
            ref={ref}
            id="team"
            className="relative isolate scroll-mt-36 overflow-hidden bg-background py-16 lg:py-24"
        >
            <div
                aria-hidden="true"
                className="bg-dots-dark fade-bottom absolute inset-0 -z-10 opacity-30"
            />

            <Container className="flex flex-col gap-12">
                <SectionHeader
                    title={ABOUT_SECTIONS.team.title}
                    accent={ABOUT_SECTIONS.team.accent}
                />

                {team.isPending && (
                    <div
                        className="flex flex-col items-center gap-6"
                        aria-busy="true"
                        aria-label="Memuat tim"
                    >
                        <Skeleton className="h-52 w-full max-w-2xl rounded-3xl" />
                        <Skeleton className="h-40 w-full max-w-xl rounded-3xl" />
                    </div>
                )}

                {team.isError && (
                    <EmptyState
                        title="Team could not be loaded"
                        description={team.error.message}
                        actions={
                            <Button
                                onClick={() => team.refetch()}
                                className="text-white"
                            >
                                Try again
                            </Button>
                        }
                    />
                )}

                {team.isSuccess && team.data.items.length === 0 && (
                    <EmptyState
                        title="No team members yet"
                        description="Team members will appear here once they are added."
                    />
                )}

                {team.isSuccess && team.data.items.length > 0 && (
                    <TeamHierarchy members={team.data.items} />
                )}
            </Container>
        </section>
    );
}
