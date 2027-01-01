import "server-only";

const CHANNEL_ID = "UC8CILUW0J6jHun3Knox3X5A";
const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;
const API_ORIGIN = "https://youtube.googleapis.com/youtube/v3/";
const SEASON_MARKER = "MECHWEALTH:SHORTS";

export type ShortVideo = { id: string; title: string; embeddable: boolean };
export type ShortSeason = { id: string; title: string; episodes: ShortVideo[] };

export const TEASER: ShortVideo = {
  id: "tggY_I-TkwE",
  title: "Nifty? IPO? Demat? Stop Nodding. Start Knowing.",
  embeddable: true,
};

type YouTubePage<T> = {
  nextPageToken?: string;
  items: T[];
};

type Playlist = {
  id: string;
  snippet?: { channelId?: string; title?: string; description?: string };
  status?: { privacyStatus?: string };
};

type VideosResponse = {
  items: {
    id: string;
    snippet?: { channelId?: string; title?: string };
    status?: { privacyStatus?: string; embeddable?: boolean };
  }[];
};

async function readYouTube<T>(endpoint: "playlists" | "playlistItems" | "videos", key: string, params: Record<string, string>): Promise<T> {
  const url = new URL(endpoint, API_ORIGIN);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {
    headers: { "x-goog-api-key": key },
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`YouTube returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

async function* readPages<T>(endpoint: "playlists" | "playlistItems", key: string, params: Record<string, string>) {
  const seenTokens = new Set<string>();
  let pageToken: string | undefined;
  do {
    const page: YouTubePage<T> = await readYouTube(endpoint, key, {
      ...params, maxResults: "50", ...(pageToken ? { pageToken } : {}),
    });
    yield page.items;
    pageToken = page.nextPageToken;
    if (pageToken && seenTokens.has(pageToken)) throw new Error("Repeated YouTube page token");
    if (pageToken) seenTokens.add(pageToken);
  } while (pageToken);
}

async function getPlaylistVideos(key: string, playlistId: string): Promise<ShortVideo[]> {
  const orderedIds = new Set<string>();
  const videos = new Map<string, ShortVideo>();
  for await (const page of readPages<{ contentDetails?: { videoId?: string } }>("playlistItems", key, {
    part: "contentDetails", playlistId, fields: "nextPageToken,items(contentDetails/videoId)",
  })) {
    const ids = page.flatMap((item) => {
      const id = item.contentDetails?.videoId;
      if (!id || id === TEASER.id || !VIDEO_ID.test(id) || orderedIds.has(id)) return [];
      orderedIds.add(id);
      return [id];
    });
    if (!ids.length) continue;
    const details: VideosResponse = await readYouTube("videos", key, {
      part: "snippet,status", id: ids.join(","),
      fields: "items(id,snippet(channelId,title),status(privacyStatus,embeddable))",
    });
    for (const video of details.items) {
      const title = video.snippet?.title?.trim();
      if (title && video.snippet?.channelId === CHANNEL_ID && video.status?.privacyStatus === "public" && orderedIds.has(video.id)) {
        videos.set(video.id, { id: video.id, title, embeddable: video.status.embeddable === true });
      }
    }
  }
  return [...orderedIds].flatMap((id) => {
    const video = videos.get(id);
    return video ? [video] : [];
  });
}

/** Discover only public playlists that the owner explicitly marks for the website. */
export async function getShortSeasons(): Promise<ShortSeason[]> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  const pilotPlaylist = process.env.YOUTUBE_SHORTS_PLAYLIST_ID?.trim();
  if (!key) return [];

  try {
    const approved = new Map<string, string>();
    for await (const page of readPages<Playlist>("playlists", key, {
      part: "snippet,status", channelId: CHANNEL_ID,
      fields: "nextPageToken,items(id,snippet(channelId,title,description),status/privacyStatus)",
    })) {
      for (const playlist of page) {
        const title = playlist.snippet?.title?.trim();
        const marked = playlist.snippet?.description?.split(/\r?\n/).some((line) => line.trim() === SEASON_MARKER);
        if (title && playlist.snippet?.channelId === CHANNEL_ID && playlist.status?.privacyStatus === "public" && (marked || playlist.id === pilotPlaylist)) {
          approved.set(playlist.id, title);
        }
      }
    }
    const seasons = await Promise.all([...approved].map(async ([id, title]) => ({
      id, title, episodes: await getPlaylistVideos(key, id),
    })));
    return seasons.filter((season) => season.episodes.length > 0)
      .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
  } catch {
    // Keep the verified teaser available during provider or configuration failures.
    console.warn("The YouTube Shorts catalogue could not be refreshed.");
    return [];
  }
}
