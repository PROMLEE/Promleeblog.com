import { cache } from "react";
import { PostService } from "@/config/apis";
import { isNotFoundError } from "@/config/apis/axios";

// metadata와 page가 같은 요청에서 한 번만 시리즈 목록을 조회하도록 공유한다.
export const loadSeriesList = cache(async (subjecturl: string) => {
  try {
    return await PostService().getSeriesList({ subjecturl });
  } catch (error) {
    // 없는 주제 주소면 API가 404를 돌려주므로 null을 반환하고 page에서 404 처리한다.
    if (isNotFoundError(error)) return null;
    throw error;
  }
});
