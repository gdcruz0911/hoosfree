import Scheduler from "./scheduler";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const eventId = typeof params.event === "string" ? params.event : "";
  const initialView =
    typeof params.view === "string" ? params.view : "availability";
  return (
    <Scheduler key={eventId} eventId={eventId} initialView={initialView} />
  );
}
