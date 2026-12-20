import { youtubeVideoId } from "./tube";

export const tubeCategories = ["All", "Gaming", "Technology", "Science", "Learning", "Sports", "Music", "Creativity"] as const;
export type TubeCategory = typeof tubeCategories[number];
export type TubeVideo = {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  category: Exclude<TubeCategory, "All">;
  published: string;
  views?: number;
  fullLength?: boolean;
  isShort?: boolean;
};
export type TubeFeed = { updatedAt: string | null; videos: TubeVideo[] };

export function validateTubeFeed(value: unknown): TubeFeed {
  const feed = value as Partial<TubeFeed> | null;
  if (!feed || !Array.isArray(feed.videos)) return { updatedAt: null, videos: [] };
  const videos = feed.videos.filter((v): v is TubeVideo =>
    !!v && typeof v.id === "string" && youtubeVideoId(v.id) === v.id &&
    typeof v.title === "string" && typeof v.channel === "string" &&
    typeof v.channelId === "string" && tubeCategories.slice(1).includes(v.category) &&
    typeof v.published === "string" && Number.isFinite(Date.parse(v.published)));
  return {
    updatedAt: typeof feed.updatedAt === "string" && Number.isFinite(Date.parse(feed.updatedAt)) ? feed.updatedAt : null,
    videos: [...new Map(videos.map(v => [v.id, v])).values()],
  };
}

export function filterTubeVideos(videos: TubeVideo[], query: string, category: TubeCategory, sort: "latest" | "popular" = "latest") {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return videos.filter(v => {
    if (category !== "All" && v.category !== category) return false;
    const searchable = [v.title, v.channel, v.category].join(" ").toLowerCase();
    return terms.every(term => searchable.includes(term));
  }).sort((a, b) => sort === "popular"
    ? (b.views ?? -1) - (a.views ?? -1) || Date.parse(b.published) - Date.parse(a.published)
    : Date.parse(b.published) - Date.parse(a.published));
}
export const tubeThumbnail = (id: string) => "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg";
