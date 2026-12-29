import EventDetailView from '@/components/events/EventDetailView';

export default async function EventDetailPage({ params }) {
  const { id } = await params;
  return <EventDetailView eventId={id} />;
}
