/**
 * "Reply" flow: the person who received a surprise taps Reply, signs in, and lands on the
 * new-surprise form pre-filled for the original sender. The context travels through
 * localStorage because the Google sign-in leaves and re-enters the site.
 */
const CTX_KEY = "reply:ctx";
const PENDING_KEY = "reply:pending";
const MAX_AGE = 60 * 60 * 1000; // 1 hour

export interface ReplyContext {
  /** the original sender: the person the reply is for */
  name: string;
  gender: "male" | "female" | null;
  /** the original receiver: signs the reply */
  from: string;
  at: number;
}

export function startReply(ctx: Omit<ReplyContext, "at">) {
  try {
    localStorage.setItem(CTX_KEY, JSON.stringify({ ...ctx, at: Date.now() }));
    localStorage.setItem(PENDING_KEY, "1");
  } catch {
    /* storage blocked: the reply just opens an empty form */
  }
}

export function readReply(): ReplyContext | null {
  try {
    const raw = localStorage.getItem(CTX_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as ReplyContext;
    if (!c || typeof c.name !== "string" || Date.now() - c.at > MAX_AGE) {
      clearReply();
      return null;
    }
    return c;
  } catch {
    return null;
  }
}

/** true once: used by the dashboard to forward a fresh sign-in to the form */
export function takePendingReply(): boolean {
  try {
    const p = localStorage.getItem(PENDING_KEY);
    localStorage.removeItem(PENDING_KEY);
    return p === "1" && !!readReply();
  } catch {
    return false;
  }
}

export function clearReply() {
  try {
    localStorage.removeItem(CTX_KEY);
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}
