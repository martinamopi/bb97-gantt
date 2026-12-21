import { getConfig } from "./config";

const API = "https://api.trello.com/1";

async function trello<T>(path: string, token: string, params: Record<string, string> = {}) {
  const { apiKey } = getConfig();
  const qs = new URLSearchParams({ ...params, key: apiKey, token });
  const res = await fetch(`${API}${path}?${qs}`, { cache: "no-store" });
  if (!res.ok) {
    const err = new Error(`Trello ${res.status}`) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

export type TrelloMember = { id: string; username: string; fullName: string };

export async function getMe(token: string) {
  return trello<TrelloMember>("/members/me", token, { fields: "username,fullName" });
}

export async function isBoardMember(token: string, memberId: string) {
  const { boardId } = getConfig();
  const members = await trello<{ id: string }[]>(`/boards/${boardId}/members`, token, {
    fields: "id",
  });
  return members.some((m) => m.id === memberId);
}

export type GanttLabel = { id: string; name: string; color: string | null };
export type GanttCard = {
  id: string;
  name: string;
  url: string;
  listId: string;
  start: string | null;
  due: string | null;
  done: boolean;
  labels: GanttLabel[];
  pos: number;
};
export type GanttList = { id: string; name: string; pos: number };
export type BoardData = { name: string; url: string; lists: GanttList[]; cards: GanttCard[] };

type RawCard = {
  id: string;
  name: string;
  shortUrl: string;
  idList: string;
  start: string | null;
  due: string | null;
  dueComplete: boolean;
  labels: GanttLabel[];
  pos: number;
};

export async function getBoard(token: string): Promise<BoardData> {
  const { boardId } = getConfig();
  const [board, lists, cards] = await Promise.all([
    trello<{ name: string; url: string }>(`/boards/${boardId}`, token, { fields: "name,url" }),
    trello<GanttList[]>(`/boards/${boardId}/lists`, token, { filter: "open", fields: "name,pos" }),
    trello<RawCard[]>(`/boards/${boardId}/cards`, token, {
      filter: "open",
      fields: "name,shortUrl,idList,start,due,dueComplete,labels,pos",
    }),
  ]);
  return {
    name: board.name,
    url: board.url,
    lists: lists.sort((a, b) => a.pos - b.pos),
    cards: cards.map((c) => ({
      id: c.id,
      name: c.name,
      url: c.shortUrl,
      listId: c.idList,
      start: c.start,
      due: c.due,
      done: c.dueComplete,
      labels: (c.labels ?? []).map((l) => ({ id: l.id, name: l.name, color: l.color })),
      pos: c.pos,
    })),
  };
}
