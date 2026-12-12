import { createFileRoute } from "@tanstack/react-router";

import { MeetingPage } from "@/modules/meetings/pages/meeting-page";

const MeetingRoute = () => {
  const { id } = Route.useParams();
  // Keyed, so moving between meetings starts each page fresh.
  return <MeetingPage key={id} meetingId={id} />;
};

export const Route = createFileRoute("/(app)/meetings/$id")({
  component: MeetingRoute,
});
