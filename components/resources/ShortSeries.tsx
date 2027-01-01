"use client";

import { useEffect, useId, useRef, useState } from "react";
import ShortVideoPlayer from "@/components/resources/ShortVideoPlayer";
import type { ShortSeason, ShortVideo } from "@/lib/youtubeShorts";

export default function ShortSeries({ seasons, teaser }: { seasons: ShortSeason[]; teaser: ShortVideo }) {
  const id = useId();
  const [expandedSeason, setExpandedSeason] = useState<string | null>(seasons[0]?.id ?? null);
  const [selection, setSelection] = useState<{ seasonId: string; videoId: string } | null>(null);
  const [startedVideo, setStartedVideo] = useState<string | null>(null);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browseSeasonId, setBrowseSeasonId] = useState<string | null>(null);
  const playerPanel = useRef<HTMLElement>(null);
  const playerHeading = useRef<HTMLHeadingElement>(null);
  const seasonList = useRef<HTMLUListElement>(null);
  const episodeList = useRef<HTMLOListElement>(null);
  const activeSeason = selection ? seasons.find((season) => season.id === selection.seasonId) : seasons[0];
  const activeVideo = selection
    ? activeSeason?.episodes.find((episode) => episode.id === selection.videoId) ?? teaser
    : activeSeason?.episodes[0] ?? teaser;
  const showingTeaser = activeVideo.id === teaser.id;
  const episodeIndex = activeSeason?.episodes.findIndex((episode) => episode.id === activeVideo.id) ?? -1;
  const previous = activeSeason?.episodes[episodeIndex - 1];
  const next = episodeIndex < 0 ? undefined : activeSeason?.episodes[episodeIndex + 1];
  const browseSeason = seasons.find((season) => season.id === browseSeasonId);
  const loadedEpisode = !showingTeaser && activeVideo.embeddable
    && (selection?.videoId === activeVideo.id || startedVideo === activeVideo.id);

  useEffect(() => {
    if (!browseOpen) return;
    for (const list of [seasonList.current, episodeList.current]) {
      const button = list?.querySelector('[aria-expanded="true"], [aria-current="true"]');
      if (!list || !button) continue;
      const viewport = list.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.top < viewport.top) list.scrollTop += item.top - viewport.top;
      if (item.bottom > viewport.bottom) list.scrollTop += item.bottom - viewport.bottom;
    }
  }, [browseOpen, browseSeasonId, activeVideo.id]);

  function selectEpisode(season: ShortSeason, episode: ShortVideo) {
    setSelection({ seasonId: season.id, videoId: episode.id });
    if (window.matchMedia("(max-width: 63.999rem)").matches) {
      playerPanel.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  return (
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Seasons and episodes" className="hidden rounded-xl border border-white/10 bg-ink-950/60 p-4 lg:block">
        <h2 className="px-2 py-2 font-display text-xl text-cream-100">Seasons</h2>
        {seasons.length === 0 ? (
          <p className="px-2 pb-2 text-sm leading-6 text-copy-secondary">Season playlists will appear here when available.</p>
        ) : (
          <ul className="max-h-64 divide-y divide-white/10 overflow-y-auto overscroll-contain lg:max-h-[min(68dvh,38rem)]">
            {seasons.map((season, index) => {
              const expanded = expandedSeason === season.id;
              const panelId = `${id}-season-${index}`;
              return (
                <li key={season.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setExpandedSeason(expanded ? null : season.id)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-sm font-medium text-cream-100 hover:text-gold-400 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400"
                  >
                    <span className="min-w-0 break-words">{season.title}</span>
                    <span aria-hidden className="text-gold-400">{expanded ? "−" : "+"}</span>
                  </button>
                  <ol id={panelId} hidden={!expanded} className="ml-2 border-l border-white/10 pl-2">
                    {season.episodes.map((episode, episodeIndex) => {
                      const current = activeSeason?.id === season.id && activeVideo.id === episode.id;
                      return (
                        <li key={episode.id}>
                          <button
                            type="button"
                            aria-current={current ? "true" : undefined}
                            onClick={() => selectEpisode(season, episode)}
                            className={`flex min-h-11 w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400 ${current ? "bg-gold-400/10 text-gold-400" : "text-copy-secondary"}`}
                          >
                            <span className="shrink-0 font-mono text-xs leading-5">{String(episodeIndex + 1).padStart(2, "0")}</span>
                            <span className="min-w-0 break-words">{episode.title}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <section ref={playerPanel} aria-labelledby={`${id}-video`} className="min-w-0 scroll-mt-32 overflow-hidden rounded-xl border border-white/10 bg-ink-950/60">
        {activeVideo.embeddable && <ShortVideoPlayer key={activeVideo.id} id={activeVideo.id} title={activeVideo.title} playOnMount={selection?.videoId === activeVideo.id} onStart={() => setStartedVideo(activeVideo.id)} />}
        <div className="p-6 sm:p-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold-400">{showingTeaser ? "Series teaser" : activeSeason?.title}</p>
          <h2 ref={playerHeading} id={`${id}-video`} tabIndex={-1} aria-live="polite" className="mt-3 font-display text-2xl text-cream-100 sm:text-3xl">{activeVideo.title}</h2>
          {!activeVideo.embeddable && <p className="mt-2 text-sm text-copy-secondary">This episode can be watched on YouTube.</p>}
          <a className="mt-3 inline-flex min-h-11 items-center text-sm text-gold-400 underline underline-offset-4" href={`https://www.youtube.com/shorts/${activeVideo.id}`}>Watch directly on YouTube</a>
          {activeSeason && (previous || next) && (
            <div className="mt-4 flex flex-wrap justify-between gap-x-4 border-t border-white/10 pt-2">
              {previous && <button type="button" className="min-h-11 text-sm text-copy-secondary hover:text-gold-400" onClick={() => selectEpisode(activeSeason, previous)}>← Previous episode</button>}
              {next && <button type="button" className="ml-auto min-h-11 text-sm text-gold-400 hover:underline" onClick={() => selectEpisode(activeSeason, next)}>Next episode →</button>}
            </div>
          )}
        </div>
      </section>

      {seasons.length > 0 && (
        <nav aria-label="Browse seasons and episodes" className="min-w-0 rounded-xl border border-white/10 bg-ink-950/60 p-4 lg:hidden">
          <button
            type="button"
            aria-expanded={browseOpen}
            aria-controls={`${id}-mobile-browser`}
            onClick={() => {
              if (!browseOpen) setBrowseSeasonId(loadedEpisode ? activeSeason?.id ?? null : null);
              setBrowseOpen(!browseOpen);
            }}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left font-medium text-cream-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400"
          >
            Browse seasons &amp; episodes
            <span aria-hidden className={`mr-1 size-2 shrink-0 border-b border-r border-gold-400 ${browseOpen ? "rotate-[225deg]" : "rotate-45"}`} />
          </button>
          <div id={`${id}-mobile-browser`} hidden={!browseOpen} className="mt-2 border-t border-white/10">
            <ul ref={seasonList} aria-label="Seasons" className="max-h-[clamp(7rem,36dvh,17.5rem)] divide-y divide-white/10 overflow-y-auto overscroll-contain">
              {seasons.map((season) => {
                const expanded = browseSeasonId === season.id;
                return (
                  <li key={season.id}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`${id}-mobile-episodes`}
                      onClick={() => setBrowseSeasonId(expanded ? null : season.id)}
                      className={`flex h-[calc(3.5rem-1px)] w-full items-center justify-between gap-3 rounded-md px-2 text-left text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400 ${expanded ? "bg-gold-400/10 text-gold-400" : "text-cream-100"}`}
                    >
                      <span className="line-clamp-2 min-w-0 break-words">{season.title}</span>
                      <span aria-hidden className="text-gold-400">{expanded ? "−" : "+"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div id={`${id}-mobile-episodes`} hidden={!browseSeason}>
              {browseSeason && (
                <ol ref={episodeList} key={browseSeason.id} aria-label={`Episodes in ${browseSeason.title}`} className="mt-2 max-h-60 divide-y divide-white/10 overflow-y-auto overscroll-contain border-t border-white/10 pt-2">
                  {browseSeason.episodes.map((episode, index) => {
                    const current = loadedEpisode && activeSeason?.id === browseSeason.id && activeVideo.id === episode.id;
                    return (
                      <li key={episode.id}>
                        <button
                          type="button"
                          aria-current={current ? "true" : undefined}
                          onClick={() => {
                            selectEpisode(browseSeason, episode);
                            setBrowseOpen(false);
                            playerHeading.current?.focus({ preventScroll: true });
                          }}
                          className={`flex min-h-11 w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400 ${current ? "bg-gold-400/10 text-gold-400" : "text-copy-secondary"}`}
                        >
                          <span className="shrink-0 font-mono text-xs leading-5">{String(index + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 break-words">{episode.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}
