import { notFound } from "next/navigation";
import BlogEditor from "@/components/admin/blogs/BlogEditor";

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <BlogEditor postId={Number(id)} />;
}
