import { Link } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import { AboutEvents } from "@/components/public/about/AboutEvents";
import { AboutGlobal } from "@/components/public/about/AboutGlobal";
import { AboutMission } from "@/components/public/about/AboutMission";
import { AboutTeam } from "@/components/public/about/AboutTeam";
import { AboutWho } from "@/components/public/about/AboutWho";
import { ImmersiveHero } from "@/components/public/effects/ImmersiveHero";
import { TiltedMarquee } from "@/components/public/effects/TiltedMarquee";
import { LandingPartners } from "@/components/public/landing/LandingPartners";
import { LandingServices } from "@/components/public/landing/LandingServices";
import { LandingStats } from "@/components/public/landing/LandingStats";
import { PublicLayout } from "@/components/public/layout/PublicLayout";
import { PageCta } from "@/components/public/PageCta";
import { ProcessSteps } from "@/components/public/services/ProcessSteps";
import { buttonVariants } from "@/components/ui/button";
import { ABOUT_CTA, ABOUT_HERO, ABOUT_MARQUEE, ABOUT_PROCESS } from "@/contants/public/about";
import { cn } from "@/lib/utils";

export default function AboutIndex() {
    return (
        <PublicLayout
            title="About"
            description="Kenali 180 Degrees Consulting UNAIR: misi, nilai, tim, dan jejaring global 180 Degrees Consulting di Surabaya, Jawa Timur."
        >
            <ImmersiveHero
                {...ABOUT_HERO}
                tone="secondary"
                globe
                wave="text-primary"
                actions={
                    <>
                        <a
                            href="#team"
                            className={cn(
                                buttonVariants(),
                                "group h-12 gap-2 rounded-full px-9 text-sm font-semibold text-white shadow-lg shadow-primary/40 hover:bg-primary/90",
                            )}
                        >
                            Meet the Team
                            <ArrowRight
                                className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                                aria-hidden="true"
                            />
                        </a>
                        <Link
                            href="/services"
                            className={cn(
                                buttonVariants({ variant: "outline" }),
                                "ab ab--hover h-12 rounded-full border-white/40 bg-white/5 px-9 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/10 hover:text-white",
                            )}
                        >
                            Our Services
                        </Link>
                    </>
                }
            />

            <LandingStats />
            <AboutWho />
            <AboutGlobal />
            <TiltedMarquee items={ABOUT_MARQUEE} />
            <AboutMission />
            <ProcessSteps
                title={ABOUT_PROCESS.title}
                accent={ABOUT_PROCESS.accent}
                steps={ABOUT_PROCESS.steps}
                tone="dark"
            />
            <AboutTeam />
            <LandingServices />
            <AboutEvents />
            <LandingPartners />
            <PageCta {...ABOUT_CTA} />
        </PublicLayout>
    );
}
