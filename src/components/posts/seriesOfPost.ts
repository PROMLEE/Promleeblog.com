import { MainService } from "@/config/apis";
import type { Locale } from "@/lib/i18n/routing";

type SeriesOfPost = MainResponse.GetSeriesFromPostId["data"];

// One request per post id per page session. LeftSidebar and the mobile series
// blocks both read through here, so the series API is hit once, not once each.
const cache = new Map<string, Promise<SeriesOfPost>>();

// ko shows the Korean title. Other locales use the published translation
// title, then the English name, then the Korean title as a last resort.
export function seriesPostTitle(
  post: MainResponse.SimplePostType,
  locale: Locale,
) {
  if (locale === "ko") return post.nameko;
  return post.titles?.[locale] || post.name || post.nameko;
}

export function getSeriesOfPost(postid: string): Promise<SeriesOfPost> {
  let hit = cache.get(postid);
  if (!hit) {
    hit = MainService()
      .getSeriesFromPostId({ postid })
      .catch((error) => {
        cache.delete(postid);
        throw error;
      });
    cache.set(postid, hit);
  }
  return hit;
}
