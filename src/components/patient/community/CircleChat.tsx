import { useEffect, useRef, useState } from "react";
import { Loader2, SendHorizontal } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cleanMessageBody } from "@/lib/community";
import { cn } from "@/lib/utils";
import { initialsOf } from "@/services/avatarService";
import type { CommunityMessage } from "@/types/community";

const TONES = ["bg-tile-rose", "bg-tile-leaf", "bg-tile-marigold", "bg-tile-lilac"];
/** The same person is the same colour every time. */
const toneOf = (id: string) => TONES[[...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TONES.length];

export const MemberDot = ({ id, name, className }: { id: string; name: string; className?: string }) => (
  <span aria-hidden className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-caption1 font-bold text-foreground", toneOf(id), className)}>
    {initialsOf(name)}
  </span>
);

const dayOf = (iso: string) => {
  const date = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? "Today" : days === 1 ? "Yesterday" : date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
};
export const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** One circle's conversation. Fills whatever height it is given. */
export function CircleChat({
  circle,
  messages,
  state,
  userId,
  onSend,
  onRetry,
}: {
  circle: string;
  messages: CommunityMessage[];
  state: "loading" | "ready" | "failed";
  userId: string | null;
  onSend: (draft: string) => Promise<boolean>;
  onRetry: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const pane = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Moves the pane only; `scrollIntoView` would drag the page along with it.
    if (pane.current) pane.current.scrollTop = pane.current.scrollHeight;
  }, [messages]);

  const send = async () => {
    if (!cleanMessageBody(draft) || sending) return;
    setSending(true);
    if (await onSend(draft)) setDraft("");
    setSending(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={pane} role="log" aria-label={`Conversation in ${circle}`} tabIndex={0} className="scroll-area min-h-0 flex-1 overflow-y-auto px-5 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        {state === "loading" ? (
          <p role="status" className="flex h-full items-center justify-center gap-2 text-footnote text-foreground-secondary">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Opening the conversation
          </p>
        ) : state === "failed" ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="text-subhead">The conversation didn't load.</p>
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : messages.length === 0 ? (
          <p className="flex h-full items-center justify-center text-center text-subhead text-foreground-secondary">Nobody has written yet. Say hello.</p>
        ) : (
          <ol className="flex min-h-full flex-col justify-end">
            {messages.map((message, index) => {
              const mine = message.authorId === userId;
              const before = messages[index - 1];
              const newDay = !before || dayOf(before.createdAt) !== dayOf(message.createdAt);
              const follows = !newDay && before.authorId === message.authorId && before.authorName === message.authorName;
              return (
                <li key={message.id}>
                  {newDay && <p className="py-4 text-center text-caption1 text-foreground-secondary">{dayOf(message.createdAt)}</p>}
                  <div className={cn("flex items-end gap-2", follows ? "mt-1" : "mt-4", newDay && "mt-0", mine && "justify-end")}>
                    {!mine && (follows ? <span className="w-9 shrink-0" /> : <MemberDot id={message.authorName} name={message.authorName} className="self-start" />)}
                    <div className={cn("max-w-[80%] rounded-3xl px-4 py-2.5", mine ? "rounded-br-lg bg-night text-night-foreground" : "rounded-tl-lg bg-secondary")}>
                      {!mine && !follows && <p className="text-footnote font-bold">{message.authorName}</p>}
                      <p className="whitespace-pre-wrap break-words text-subhead">{message.body}</p>
                      <p className={cn("mt-0.5 text-caption1", mine ? "text-night-foreground/75" : "text-foreground-secondary")}>{clock(message.createdAt)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      <form
        className="flex items-end gap-2 border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <Textarea
          rows={1}
          value={draft}
          maxLength={2000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          aria-label={`Message ${circle}`}
          placeholder="Write to the circle"
          className="max-h-32 min-h-11 flex-1 resize-none rounded-3xl border-transparent bg-secondary px-4 py-2.5"
        />
        <Button type="submit" size="icon" className="h-11 w-11 shrink-0 rounded-full" disabled={!cleanMessageBody(draft) || sending} aria-label="Send">
          {sending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
        </Button>
      </form>
    </div>
  );
}
