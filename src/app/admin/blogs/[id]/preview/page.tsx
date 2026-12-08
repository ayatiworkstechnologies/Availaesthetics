import { notFound } from "next/navigation";
import BlogPreview from "@/components/admin/blogs/BlogPreview";
export default async function PreviewBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <BlogPreview postId={Number(id)} />;
}
