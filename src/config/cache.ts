// 캐시 공통 값. 페이지 segment 설정(`export const revalidate`)은 리터럴 숫자로 적는다.

// 6개월. 목록·시리즈·태그·사이트맵 HTML은 이 기간 동안 캐시되며, 글 저장 때
// /api/revalidate/post가 POST_LIST_TAG와 경로를 비워 즉시 갱신한다.
export const SIX_MONTHS = 15552000;

// 목록 데이터(카테고리·주제·시리즈 트리, 태그 목록·태그별 글, 최근·인기 글)에 붙이는 캐시 태그.
// /api/revalidate/post가 글이 바뀔 때 revalidateTag(POST_LIST_TAG)로 한 번에 비운다.
export const POST_LIST_TAG = "post-lists";
