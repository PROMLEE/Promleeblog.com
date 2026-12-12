import Link from "next/link";
import { Metadata } from "next";
import { GenerateMeta } from "@/lib/PostUtils/GenerateMeta_category";
import { PostService } from "@/config/apis";
import AdComponent from "@/components/ads/adsense";
import { notFound } from "next/navigation";
import { isNotFoundError } from "@/config/apis/axios";

type Props = { params: Promise<{ category: string }> };

// 없는 카테고리 주소면 API가 404를 돌려주므로 404 페이지를 보여준다.
const loadSubjectList = async (categoryurl: string) => {
  try {
    return await PostService().getSubjectList({ categoryurl });
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    throw error;
  }
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const subjectlist = await loadSubjectList(params.category);
  const source: PostResponse.GetSeriesList["data"] = {
    nameko: subjectlist.nameko,
    Series: [],
  };
  return GenerateMeta({ meta: source, params });
}

const Category = async (props: Props) => {
  const params = await props.params;
  const subjectlist = await loadSubjectList(params.category);
  return (
    <div>
      <div className={"category"}>{subjectlist.nameko}</div>
      {subjectlist.Subject &&
        subjectlist.Subject.map(
          (
            subject: PostResponse.GetSubjectList["data"]["Subject"][0],
            idx: number,
          ) => (
            <Link
              key={idx}
              href={`/blog/${params.category}/${subject.url}`}
              className={"subject hover:subject text-white"}
            >
              {subject.nameko}
            </Link>
          ),
        )}
      <AdComponent adSlot="9354906951" adFormat="autorelaxed" />
    </div>
  );
};
export default Category;
