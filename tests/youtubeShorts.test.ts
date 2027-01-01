import { afterEach, describe, expect, it, vi } from "vitest";
import { getShortSeasons, TEASER } from "@/lib/youtubeShorts";

const channelId = "UC8CILUW0J6jHun3Knox3X5A";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("YouTube Shorts catalogue", () => {
  it("keeps the verified teaser available without API credentials", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getShortSeasons()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(TEASER.id).toBe("tggY_I-TkwE");
  });

  it("uses only public uploads from the confirmed channel, in playlist order", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "test-key");
    vi.stubEnv("YOUTUBE_SHORTS_PLAYLIST_ID", "test-playlist");
    const first = "aaaaaaaaaaa";
    const second = "bbbbbbbbbbb";
    const privateVideo = "ccccccccccc";
    const otherChannel = "ddddddddddd";
    const makeVideo = (id: string, owner: string, privacyStatus: string, embeddable: boolean) => ({
      id, snippet: { channelId: owner, title: id }, status: { privacyStatus, embeddable },
    });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ items: [makePlaylist("test-playlist", "Pilot season", "")] }))
      .mockResolvedValueOnce(Response.json({ nextPageToken: "page-2", items: [TEASER.id, first, privateVideo, otherChannel].map(videoId => ({ contentDetails: { videoId } })) }))
      .mockResolvedValueOnce(Response.json({ items: [makeVideo(otherChannel, "other-channel", "public", true), makeVideo(privateVideo, channelId, "private", true), makeVideo(first, channelId, "public", true)] }))
      .mockResolvedValueOnce(Response.json({ items: [first, second].map(videoId => ({ contentDetails: { videoId } })) }))
      .mockResolvedValueOnce(Response.json({ items: [makeVideo(second, channelId, "public", false)] }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await getShortSeasons()).toEqual([{ id: "test-playlist", title: "Pilot season", episodes: [
      { id: first, title: first, embeddable: true },
      { id: second, title: second, embeddable: false },
    ] }]);
    expect(fetchMock).toHaveBeenCalledTimes(5);
    for (const [url, options] of fetchMock.mock.calls) {
      expect(url.origin).toBe("https://youtube.googleapis.com");
      expect(url.searchParams.has("key")).toBe(false);
      expect(options.headers).toEqual({ "x-goog-api-key": "test-key" });
      expect(options.next.revalidate).toBe(1800);
    }
  });

  it("discovers a newly marked season on refresh without changing configuration", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "test-key");
    vi.stubEnv("YOUTUBE_SHORTS_PLAYLIST_ID", "");
    const playlists = [
      makePlaylist("season-2", "Season 2", "MECHWEALTH:SHORTS"),
      makePlaylist("unmarked", "Trading archive", "Other videos"),
      makePlaylist("unlisted", "Season 3", "MECHWEALTH:SHORTS", "unlisted"),
    ];
    const fetchMock = vi.fn(async (url: URL) => {
      if (url.pathname.endsWith("/playlists")) return Response.json({ items: playlists });
      if (url.pathname.endsWith("/playlistItems")) {
        const playlistId = url.searchParams.get("playlistId");
        expect(["season-2", "season-10"]).toContain(playlistId);
        const videoId = playlistId === "season-2" ? "aaaaaaaaaaa" : "bbbbbbbbbbb";
        return Response.json({ items: [{ contentDetails: { videoId } }] });
      }
      const id = url.searchParams.get("id");
      return Response.json({ items: [{ id, snippet: { channelId, title: id }, status: { privacyStatus: "public", embeddable: true } }] });
    });
    vi.stubGlobal("fetch", fetchMock);

    expect((await getShortSeasons()).map(({ title }) => title)).toEqual(["Season 2"]);
    playlists.unshift(makePlaylist("season-10", "Season 10", "New episodes\nMECHWEALTH:SHORTS"));
    expect((await getShortSeasons()).map(({ title }) => title)).toEqual(["Season 2", "Season 10"]);
  });
});

function makePlaylist(id: string, title: string, description: string, privacyStatus = "public") {
  return { id, snippet: { title, description, channelId }, status: { privacyStatus } };
}
