import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ShortSeries from "@/components/resources/ShortSeries";
import { TEASER } from "@/lib/youtubeShorts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("switches seasons and episodes through a single on-demand player", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  const { container } = render(<ShortSeries teaser={TEASER} seasons={[
    { id: "first", title: "Season 1", episodes: [
      { id: "aaaaaaaaaaa", title: "First topic", embeddable: true },
      { id: "bbbbbbbbbbb", title: "Second topic", embeddable: true },
    ] },
    { id: "second", title: "Season 2", episodes: [
      { id: "ccccccccccc", title: "Third topic", embeddable: true },
    ] },
  ]} />);
  const sidebar = within(screen.getByRole("navigation", { name: "Seasons and episodes" }));

  expect(container.querySelectorAll("iframe")).toHaveLength(0);
  fireEvent.click(sidebar.getByRole("button", { name: /Second topic/ }));
  expect(container.querySelectorAll("iframe")).toHaveLength(1);
  expect(container.querySelector("iframe")?.getAttribute("src")).toContain("/bbbbbbbbbbb?");
  fireEvent.click(sidebar.getByRole("button", { name: "Season 2" }));
  expect(sidebar.queryByRole("button", { name: /First topic/ })).toBeNull();
  fireEvent.click(sidebar.getByRole("button", { name: /Third topic/ }));
  expect(container.querySelectorAll("iframe")).toHaveLength(1);
  expect(container.querySelector("iframe")?.getAttribute("src")).toContain("/ccccccccccc?");
  expect(sidebar.getByRole("button", { name: /Third topic/ }).getAttribute("aria-current")).toBe("true");
});

it("shows the verified teaser without inventing seasons when no catalogue is available", () => {
  render(<ShortSeries teaser={TEASER} seasons={[]} />);
  expect(screen.getByText("Season playlists will appear here when available.")).toBeTruthy();
  expect(screen.getByRole("heading", { name: TEASER.title })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Watch directly on YouTube" }).getAttribute("href")).toBe(`https://www.youtube.com/shorts/${TEASER.id}`);
  expect(screen.queryByRole("button", { name: "Browse seasons & episodes" })).toBeNull();
});

it("keeps mobile season rows visible apart from episodes and returns to the player on selection", () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
  const scroll = vi.fn();
  const { container } = render(<ShortSeries teaser={TEASER} seasons={Array.from({ length: 7 }, (_, index) => ({
    id: `season-${index}`,
    title: `Season ${index + 1}`,
    episodes: [{ id: `video00000${index}`, title: `Topic ${index + 1}`, embeddable: true }],
  }))} />);
  const player = screen.getByRole("region", { name: "Topic 1" });
  player.scrollIntoView = scroll;
  const browser = screen.getByRole("navigation", { name: "Browse seasons and episodes" });
  const mobile = within(browser);
  const toggle = mobile.getByRole("button", { name: "Browse seasons & episodes" });

  expect(player.compareDocumentPosition(browser) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  const rows = within(mobile.getByRole("list", { name: "Seasons" }));
  expect(rows.getAllByRole("button", { expanded: false })).toHaveLength(7);
  expect(mobile.queryByRole("list", { name: /Episodes in/ })).toBeNull();
  fireEvent.click(rows.getByRole("button", { name: "Season 7" }));
  expect(rows.getAllByRole("button", { expanded: false })).toHaveLength(6);
  expect(rows.getByRole("button", { name: "Season 7", expanded: true })).toBeTruthy();
  const episodes = within(mobile.getByRole("list", { name: "Episodes in Season 7" }));
  fireEvent.click(episodes.getByRole("button", { name: /Topic 7/ }));
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Topic 7" }));
  expect(scroll).toHaveBeenCalledOnce();
  expect(container.querySelectorAll("iframe")).toHaveLength(1);
  fireEvent.click(toggle);
  expect(rows.getByRole("button", { name: "Season 7", expanded: true })).toBeTruthy();
  expect(mobile.getByRole("button", { name: /Topic 7/, current: true })).toBeTruthy();
});

it("opens to the current episode after playback starts directly from the player", () => {
  render(<ShortSeries teaser={TEASER} seasons={[{
    id: "first",
    title: "Season 1",
    episodes: [{ id: "aaaaaaaaaaa", title: "First topic", embeddable: true }],
  }]} />);
  fireEvent.click(screen.getByRole("button", { name: "Play First topic" }));
  const mobile = within(screen.getByRole("navigation", { name: "Browse seasons and episodes" }));
  fireEvent.click(mobile.getByRole("button", { name: "Browse seasons & episodes" }));
  expect(mobile.getByRole("button", { name: "Season 1", expanded: true })).toBeTruthy();
  expect(mobile.getByRole("button", { name: /First topic/, current: true })).toBeTruthy();
});
