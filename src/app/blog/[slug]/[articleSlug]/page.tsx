import BlogArticlePage, { generateMetadata as generateArticleMetadata } from "../page";

type NestedBlogParams = { slug: string; articleSlug: string };

function articleParams(params: Promise<NestedBlogParams>) {
  return params.then(({ articleSlug }) => ({ slug: articleSlug }));
}

export function generateMetadata({ params }: { params: Promise<NestedBlogParams> }) {
  return generateArticleMetadata({ params: articleParams(params) });
}

export default function NestedBlogArticlePage({ params }: { params: Promise<NestedBlogParams> }) {
  return <BlogArticlePage params={articleParams(params)} />;
}
