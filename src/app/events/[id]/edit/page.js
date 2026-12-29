import EventBuilderView from '@/components/events/EventBuilderView';

export default async function EditEventPage({ params }) {
  const { id } = await params;
  return <EventBuilderView editEventId={id} />;
}
