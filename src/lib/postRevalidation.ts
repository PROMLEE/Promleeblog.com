import "server-only";

// 로컬 수정 API가 DB 저장 뒤 운영 서버의 /api/revalidate/post를 호출한다.
// REVALIDATION_URL이 없으면 아무것도 하지 않는다. 실패하면 throw한다.
export async function requestPostRevalidation(postId: bigint | string) {
  const revalidationUrl = process.env.REVALIDATION_URL;
  if (!revalidationUrl) return;
  const token = process.env.REVALIDATION_TOKEN;
  if (!token) throw new Error("REVALIDATION_TOKEN is not configured");
  const response = await fetch(revalidationUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ post_id: postId.toString() }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) {
    throw new Error(`Revalidation returned ${response.status}`);
  }
}
