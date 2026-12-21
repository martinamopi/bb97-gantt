export function getConfig() {
  const apiKey = process.env.TRELLO_API_KEY;
  const boardId = process.env.TRELLO_BOARD_ID;
  const secret = process.env.SESSION_SECRET;
  if (!apiKey || !boardId || !secret) {
    throw new Error(
      "Variables manquantes : TRELLO_API_KEY, TRELLO_BOARD_ID et SESSION_SECRET sont obligatoires.",
    );
  }
  if (secret.length < 32) {
    throw new Error("SESSION_SECRET doit faire au moins 32 caractères.");
  }
  const allowed = (process.env.ALLOWED_TRELLO_USERNAMES ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return { apiKey, boardId, secret, allowed };
}

export type Milestone = { date: string; label: string };

export function getMilestones(): Milestone[] {
  return (process.env.GANTT_MILESTONES ?? "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [date, ...rest] = s.split("|");
      return { date: date.trim(), label: rest.join("|").trim() || date.trim() };
    })
    .filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date));
}
