import BlogDetailView from '@/components/blog/BlogDetailView';

export default async function BlogDetailPage({ params }) {
  const { id } = await params;
  return <BlogDetailView blogId={id} />;
}
