import type { Metadata } from "next";
import { StickyBreadcrumbs } from "@/components/navigation/Breadcrumbs";
import ShortSeries from "@/components/resources/ShortSeries";
import Container from "@/components/ui/Container";
import { getShortSeasons, TEASER } from "@/lib/youtubeShorts";

export const metadata: Metadata = {
  title: "Share Market Basics — Short Videos",
  description: "Browse short videos on share market basics from MechWealth Trading Academy by season and episode.",
  alternates: { canonical: "/resources/short-videos" },
};

export const revalidate = 1800;

export default async function ShortVideosPage() {
  const seasons = await getShortSeasons();

  return (
    <main id="main" className="min-h-screen pt-16">
      <StickyBreadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Resources", href: "/resources" },
        { label: "Short Videos" },
      ]} />
      <Container className="pb-24 pt-10 sm:pt-12">
        <header className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold-400">Short Videos</p>
          <h1 className="mt-4 font-display text-5xl leading-tight text-cream-100 sm:text-7xl">Share market basics.</h1>
          <p className="mt-5 max-w-xl leading-relaxed text-copy-secondary">
            {seasons.length > 0 ? "Choose a season and watch its published episodes in order." : "Watch the introduction to the share market basics series."}
          </p>
        </header>

        <ShortSeries seasons={seasons} teaser={TEASER} />
      </Container>
    </main>
  );
}
