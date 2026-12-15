import { MainService } from "@/config/apis";

type SeriesOfPost = MainResponse.GetSeriesFromPostId["data"];

// One request per post id per page session. LeftSidebar and the mobile series
// blocks both read through here, so the series API is hit once, not once each.
const cache = new Map<string, Promise<SeriesOfPost>>();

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
