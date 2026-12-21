import { redirect } from "next/navigation";
import Gantt from "@/components/Gantt";
import { getMilestones } from "@/lib/config";
import { readSession } from "@/lib/session";
import { getBoard, type BoardData } from "@/lib/trello";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await readSession();
  if (!session) redirect("/login");

  let board: BoardData;
  try {
    board = await getBoard(session.token);
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status === 401 || status === 403 || status === 404) redirect("/login?expired=1");
    throw e;
  }

  return (
    <Gantt
      board={board}
      milestones={getMilestones()}
      user={session.fullName || session.username}
    />
  );
}
