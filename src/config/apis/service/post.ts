import { CustomFetch, getParams } from "../axios";
import { POST_LIST_TAG, SIX_MONTHS } from "@/config/cache";

// 글 본문/메타는 180일 캐시하고, /api/revalidate/post가 revalidateTag("post-<id>")로 즉시 비운다.
const POST_CACHE_REVALIDATE = 15552000;
const postCacheTags = (postId: string) => [
  `post-${postId.split("-")[0]}`,
  "posts",
];

export const PostService = () => {
  const url = "/post";

  /**
   * Category List 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/categorylist/route.ts
   */
  const getCategoryList = async () => {
    // const response = (await API.get(
    //   `${url}/categorylist`,
    // )) as PostResponse.GetCategoryList;
    const response = (
      await CustomFetch(`${url}/categorylist`, {
        method: "GET",
        next: { revalidate: SIX_MONTHS, tags: [POST_LIST_TAG] },
      })
    ).body as PostResponse.GetCategoryList;
    return response.data;
  };

  /**
   * Subject List 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/subjectlist/route.ts
   */
  const getSubjectList = async (params: PostRequest.GetSubjectList) => {
    const response = (
      await CustomFetch(`${url}/subjectlist${getParams(params)}`, {
        method: "GET",
        next: { revalidate: SIX_MONTHS, tags: [POST_LIST_TAG] },
      })
    ).body as PostResponse.GetSubjectList;
    return response.data;
  };

  /**
   * Series List 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/serieslist/route.ts
   */
  const getSeriesList = async (params: PostRequest.GetSeriesList) => {
    const response = (
      await CustomFetch(`${url}/serieslist${getParams(params)}`, {
        method: "GET",
        next: { revalidate: SIX_MONTHS, tags: [POST_LIST_TAG] },
      })
    ).body as PostResponse.GetSeriesList;
    return response.data;
  };

  /**
   * Nav 조회 (카테고리·주제 이름/URL만)
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/nav/route.ts
   */
  const getNav = async () => {
    const response = (
      await CustomFetch(`${url}/nav`, {
        method: "GET",
        next: { revalidate: SIX_MONTHS, tags: [POST_LIST_TAG] },
      })
    ).body as PostResponse.GetNav;
    return response.data;
  };

  /**
   * Links 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/links/route.ts
   */
  const getLinks = async () => {
    const response = (
      await CustomFetch(`${url}/links`, {
        method: "GET",
        next: { revalidate: SIX_MONTHS, tags: [POST_LIST_TAG] },
      })
    ).body as PostResponse.GetLinks; // 6개월. 글 변경 시 POST_LIST_TAG로 즉시 비운다
    return response.data;
  };

  /**
   * View increment
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/view/route.ts
   */
  const viewIncrement = async (body: PostRequest.PatchView) => {
    const response = (
      await CustomFetch(`${url}/view`, {
        method: "PATCH",
        body,
      })
    ).body as Shared.SuccessResponse;
    return response.data;
  };

  /**
   * Post detail 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/route.ts
   */
  const getPost = async (params: PostRequest.PatchView) => {
    const response = (
      await CustomFetch(`${url}${getParams(params)}`, {
        method: "GET",
        next: {
          revalidate: POST_CACHE_REVALIDATE,
          tags: postCacheTags(params.post_id),
        },
      })
    ).body as PostResponse.GetPost;
    return response.data;
  };
  /**
   * Post meta 조회
   * @api-doc: https://github.com/PROMLEE/Promleeblog.com/blob/test/src/app/api/post/route.ts
   */
  const getPostMeta = async (params: PostRequest.PatchView) => {
    const response = (
      await CustomFetch(`${url}/meta${getParams(params)}`, {
        method: "GET",
        next: {
          revalidate: POST_CACHE_REVALIDATE,
          tags: postCacheTags(params.post_id),
        },
      })
    ).body as PostResponse.GetPostMeta;
    return response.data;
  };
  return {
    getCategoryList,
    getSubjectList,
    getSeriesList,
    getNav,
    getLinks,
    viewIncrement,
    getPost,
    getPostMeta,
  };
};
