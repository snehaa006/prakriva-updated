import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, ChevronRight, Copy, Maximize2, Minimize2, SquarePen, X } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { buildFollowUps, buildLeadUps, buildProactiveCues, nextUnseenCue, type CueSuggestion } from "@/lib/assistantCues";
import { answerFromRecords, hasRoster } from "@/lib/doctorChatAnswers";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { AnalysisUnavailableError, askChat, askDoctorChat, isAnalysisEnabled, type ChatTurn } from "@/services/analysisService";
import {
  fetchDoctorChatContext,
  fetchPatientChatContext,
  looksLikeRecipeRequest,
  maybeFetchRecipeCandidates,
  type DoctorChatContext,
  type PatientChatContext,
} from "@/services/chatAssistantService";
import { RichText } from "./RichText";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: number;
  /** Questions worth asking next. Only shown under the newest answer. */
  suggestions?: CueSuggestion[];
  /** Answered from the patient records rather than by an AI model. */
  fromRecords?: boolean;
  /** A failure notice rather than a reply: see `buildHistory`. */
  isError?: boolean;
  /** Why it failed. */
  detail?: string;
}

// One transcript per person and per assistant: a single key for the whole
// browser would open the last person's conversation on a shared phone.
const transcriptKey = (mode: "patient" | "doctor", userId: string | null) => `prakriva_assistant_v1_${mode}_${userId ?? "guest"}`;
/** Things already raised and answered, so they aren't offered again. */
const SEEN_KEY = "prakriva_assistant_seen_v1";

const EMPTY_CONTEXT: PatientChatContext = {
  profile: {},
  activePlan: null,
  pantry: { atHome: [], toBuy: [] },
  mealAdherence: { days: [] },
  mealFeedback: [],
  lifestyle: { days: [] },
  screenings: [],
};

const DOCTOR_SUGGESTIONS: CueSuggestion[] = [
  { label: "Summarise my patients", value: "Give me a summary of all my patients, their conditions and adherence" },
  { label: "Plan meals for the second trimester", value: "Suggest an Ayurvedic diet plan for a patient in the second trimester" },
  { label: "What to look for in a screening", value: "What should I look for when reviewing maternal health screenings?" },
  { label: "Nutrition for PCOS", value: "What are the key Ayurvedic nutrition principles for managing PCOS?" },
];

const msgId = () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * The last few turns, oldest first, in the shape Gemini expects.
 *
 * Failure notices were never an answer, so they are left out: replaying them
 * as model turns teaches the conversation that it is broken. Gemini also needs
 * a conversation to start with a user turn.
 */
const buildHistory = (messages: ChatMessage[], limit = 8): ChatTurn[] => {
  const turns = messages
    .filter((m) => !m.isError)
    .slice(-limit)
    .map((m): ChatTurn => ({ role: m.role === "assistant" ? "model" : "user", text: m.text }));
  const firstUser = turns.findIndex((t) => t.role === "user");
  return firstUser === -1 ? [] : turns.slice(firstUser);
};

const readSeen = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** A question to tap, as a row. */
const Ask = ({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="flex min-h-12 w-full items-center justify-between gap-3 py-2.5 text-left text-subhead font-semibold transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
  >
    {label}
    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 opacity-50" />
  </button>
);

function CopyAnswer({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard here. The answer can still be selected by hand.
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="-ml-2 flex min-h-9 items-center gap-1.5 rounded-full px-2 text-caption1 font-semibold text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/** Says what is happening while an answer is on its way. */
function Working() {
  const [step, setStep] = useState("Checking your records");
  useEffect(() => {
    const timer = setTimeout(() => setStep("Writing an answer"), 1400);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="animate-pulse text-subhead text-foreground-secondary motion-reduce:animate-none">
      {step}
    </p>
  );
}

export interface AssistantProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whose questions it answers. */
  mode?: "patient" | "doctor";
}

/**
 * The assistant: a panel beside the page, or the whole screen on a phone.
 *
 * It speaks when spoken to. Anything worth raising (a new health check, water
 * behind its goal) waits on the opening screen instead of popping up over
 * whatever someone was doing.
 */
export default function Assistant({ open, onOpenChange, mode = "patient" }: AssistantProps) {
  const [wide, setWide] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  /** Null until the backend has said whether an AI model is configured. */
  const [connected, setConnected] = useState<boolean | null>(null);
  const [context, setContext] = useState<PatientChatContext | null>(null);
  /** Null until we know who is signed in, so nobody's transcript is guessed at. */
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>(readSeen);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const contextRef = useRef(context);
  contextRef.current = context;
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const sendingRef = useRef(false);
  /** The records on their way, so a question asked first can wait for them. */
  const loadRef = useRef<Promise<PatientChatContext | DoctorChatContext | null> | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const load = (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (!cancelled) setStorageKey(transcriptKey(mode, data.user?.id ?? null));
        if (!data.user) return null;
        return mode === "doctor" ? await fetchDoctorChatContext(data.user.id) : await fetchPatientChatContext(data.user.id);
      } catch (error) {
        console.error("Could not load the assistant's context:", error);
        if (!cancelled) setStorageKey((key) => key ?? transcriptKey(mode, null));
        return null;
      }
    })();
    // Kept apart from the status check, which waits out a sleeping backend's
    // cold start: answers from the records must not wait for that.
    loadRef.current = load;
    void load.then((loaded) => {
      if (!cancelled && loaded) setContext(loaded as PatientChatContext);
    });
    void isAnalysisEnabled().then((enabled) => {
      if (!cancelled) setConnected(enabled);
    });
    return () => {
      cancelled = true;
    };
  }, [open, mode]);

  // Restore the saved conversation, unless a new one has already begun.
  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setMessages((current) => (current.length > 0 ? current : (JSON.parse(saved) as ChatMessage[])));
    } catch {
      // Unreadable: start fresh.
    }
  }, [storageKey]);

  useEffect(() => {
    if (messages.length === 0 || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-100)));
    } catch {
      // Storage is full. The conversation still works, it just won't be kept.
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isLoading, open]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, [open]);

  const cue = useMemo(() => (mode === "patient" ? nextUnseenCue(buildProactiveCues(context), seen) : null), [context, mode, seen]);
  const starters = mode === "doctor" ? DOCTOR_SUGGESTIONS : buildLeadUps(context).filter((q) => !(cue?.id.startsWith("report-") && /health check/.test(q.label)));

  const markSeen = (id: string) => {
    const next = [...seen, id].slice(-40);
    setSeen(next);
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    } catch {
      // It may be offered again. Not worth failing over.
    }
  };

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || sendingRef.current) return;
      sendingRef.current = true;
      const history = buildHistory(messagesRef.current);
      const reply = (message: Omit<ChatMessage, "id" | "role" | "timestamp">) =>
        setMessages((current) => [...current, { id: msgId(), role: "assistant", timestamp: Date.now(), ...message }]);

      setMessages((current) => [...current, { id: msgId(), role: "user", text, timestamp: Date.now() }]);
      setIsLoading(true);
      try {
        if (mode === "doctor") {
          // "Summarise my patients" is answered from the records: instant,
          // exact, and unaffected by AI quota. Asked before they arrive, wait
          // briefly rather than send a data question to the model.
          let records: unknown = contextRef.current;
          if (!hasRoster(records) && loadRef.current) {
            records = await Promise.race([loadRef.current, new Promise<null>((resolve) => setTimeout(() => resolve(null), 10_000))]);
          }
          const known = answerFromRecords(text, records);
          if (known) return reply({ text: known, fromRecords: true });
          const context = (contextRef.current ?? EMPTY_CONTEXT) as unknown as Record<string, unknown>;
          return reply({ text: await askDoctorChat(text, history, context) });
        }

        const context = contextRef.current ?? EMPTY_CONTEXT;
        let recipeCandidates: Awaited<ReturnType<typeof maybeFetchRecipeCandidates>> = [];
        if (looksLikeRecipeRequest(text)) {
          recipeCandidates = await Promise.race([
            maybeFetchRecipeCandidates(text, context.pantry?.atHome ?? [], context.profile?.dietaryPreference),
            new Promise<typeof recipeCandidates>((resolve) => setTimeout(() => resolve([]), 4_000)),
          ]);
        }
        const answer = await askChat(text, history, { ...context, recipeCandidates });
        setConnected(true);
        reply({ text: answer, suggestions: buildFollowUps(text, contextRef.current) });
      } catch (error) {
        console.error("The assistant could not answer:", error);
        reply({
          text:
            error instanceof AnalysisUnavailableError
              ? "The assistant isn't available right now. Please try again shortly."
              : "That question didn't get through. Check your connection and try again.",
          detail: error instanceof Error ? error.message : String(error),
          isError: true,
          suggestions: [{ label: "Try again", value: text }],
        });
      } finally {
        setIsLoading(false);
        sendingRef.current = false;
      }
    },
    [mode],
  );

  const submit = () => {
    if (!draft.trim() || isLoading) return;
    void send(draft);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const startOver = () => {
    if (storageKey) localStorage.removeItem(storageKey);
    setMessages([]);
    inputRef.current?.focus();
  };

  if (!open) return null;

  const newest = messages[messages.length - 1];

  return (
    <section
      role="dialog"
      aria-label="Prakriva Assistant"
      onKeyDown={(event) => event.key === "Escape" && onOpenChange(false)}
      className={cn(
        "fixed inset-0 z-50 flex flex-col overflow-hidden bg-card text-card-foreground shadow-xl",
        "animate-in fade-in-0 duration-panel ease-ios-smooth slide-in-from-bottom-4 md:slide-in-from-bottom-0 md:slide-in-from-right-8",
        // Beside the page on anything wider than a phone, so a question about
        // what's on screen can be asked while looking at it.
        "md:inset-y-3 md:left-auto md:right-3 md:rounded-3xl",
        wide ? "md:w-[min(52rem,calc(100vw-1.5rem))]" : "md:w-[26rem]",
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 px-5 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <h2 className="text-headline">Prakriva Assistant</h2>
        <div className="-mr-2 flex items-center">
          {messages.length > 0 && (
            <Button variant="ghost" size="icon" onClick={startOver} disabled={isLoading} aria-label="Start a new chat" title="New chat">
              <SquarePen />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
            onClick={() => setWide(!wide)}
            aria-label={wide ? "Make the panel narrower" : "Make the panel wider"}
            title={wide ? "Narrower" : "Wider"}
          >
            {wide ? <Minimize2 /> : <Maximize2 />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)} aria-label="Close the assistant" title="Close">
            <X />
          </Button>
        </div>
      </header>

      <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 py-4">
          {connected === false && (
            <p className="mb-5 rounded-2xl bg-tile-marigold px-4 py-3 text-footnote">
              {mode === "doctor"
                ? "Open questions can't be answered right now. Questions about your own patients still can, from their records."
                : "The assistant can't answer right now. Your plan, trackers and health check all work as usual."}
            </p>
          )}

          {messages.length === 0 && !isLoading ? (
            <div className="mt-auto">
              <h3 className="font-airy text-large-title">What would you like to know?</h3>
              <p className="mt-2 text-subhead text-foreground-secondary">
                {mode === "doctor"
                  ? "Answers use your patients' profiles, screenings and meal logs."
                  : "Answers use your plan, your kitchen, your allergies and what you've logged."}
              </p>
              {cue && (
                <div className="mt-6 rounded-2xl bg-tile-lilac p-4">
                  <h4 className="text-headline">{cue.title}</h4>
                  <p className="mt-1 text-subhead">{cue.message}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {cue.questions.map((question) => (
                      <button
                        key={question.value}
                        type="button"
                        onClick={() => {
                          markSeen(cue.id);
                          void send(question.value);
                        }}
                        className="press min-h-11 rounded-full bg-card px-4 py-2 text-left text-footnote font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {question.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <ul className="mt-5 divide-y divide-border">
                {starters.map((question) => (
                  <li key={question.value}>
                    <Ask label={question.label} onClick={() => void send(question.value)} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) =>
                message.role === "user" ? (
                  <p key={message.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-secondary px-4 py-2.5 text-subhead">
                    {message.text}
                  </p>
                ) : (
                  <div key={message.id} className="animate-message-in">
                    {/* Set on the page rather than in a bubble: answers run
                        long, and a bubble costs a phone a fifth of its width. */}
                    <div className={cn("break-words text-subhead leading-relaxed", message.isError && "rounded-2xl bg-tile-marigold px-4 py-3")}>
                      <RichText text={message.text} />
                      {message.detail && (
                        <details className="mt-2 text-caption1">
                          <summary className="cursor-pointer font-semibold">What went wrong</summary>
                          <p className="mt-1 break-words">{message.detail}</p>
                        </details>
                      )}
                    </div>
                    {!message.isError && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-caption1 text-foreground-secondary">
                        <CopyAnswer text={message.text} />
                        {message.fromRecords && <span>From your patient records, not the AI.</span>}
                      </div>
                    )}
                    {message === newest && !isLoading && message.suggestions && (
                      <ul className="mt-3 divide-y divide-border border-t border-border">
                        {message.suggestions.map((question) => (
                          <li key={question.value}>
                            <Ask label={question.label} onClick={() => void send(question.value)} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ),
              )}
              {isLoading && <Working />}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-end gap-2 rounded-3xl bg-secondary py-1.5 pl-5 pr-1.5 ring-ring focus-within:ring-2">
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              aria-label="Your question"
              placeholder={mode === "doctor" ? "Ask about a patient or a plan" : "Ask about your food or your health"}
              onChange={(event) => {
                setDraft(event.target.value);
                event.target.style.height = "auto";
                event.target.style.height = `${Math.min(event.target.scrollHeight, 132)}px`;
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit();
                }
              }}
              className="max-h-[132px] min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-snug outline-none placeholder:text-foreground-secondary md:text-subhead"
            />
            <Button size="icon" className="shrink-0" onClick={submit} disabled={!draft.trim() || isLoading} aria-label="Send">
              <ArrowUp />
            </Button>
          </div>
          <p className="mt-2 text-center text-caption1 text-foreground-secondary">
            {mode === "doctor" ? "Check anything clinical before you act on it." : "Not medical advice. Check with your doctor."}
          </p>
        </div>
      </div>
    </section>
  );
}
