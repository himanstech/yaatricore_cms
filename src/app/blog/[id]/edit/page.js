import BlogEditorView from '@/components/blog/BlogEditorView';

export default async function EditBlogPage({ params }) {
  const { id } = await params;
  return <BlogEditorView editBlogId={id} />;
}
