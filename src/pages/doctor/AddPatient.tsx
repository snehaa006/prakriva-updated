// Requests: people who have asked this doctor to look after them.
//
// The list is a queue, most urgent first. Picking someone opens the record
// they shared, with the answer at the top of it, so nobody is accepted blind.

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarPlus, Check, Loader2, Search, X } from "lucide-react";
import { toast } from "sonner";

import { PatientRecord } from "@/components/doctor/PatientRecord";
import { PersonMark } from "@/components/doctor/PersonMark";
import { ListDetail } from "@/components/layout/ListDetail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { usePracticeRequests } from "@/hooks/usePractice";
import { dayInSentence, describeDay, MODE_LABELS, toMode } from "@/lib/appointments";
import { cn } from "@/lib/utils";
import { respondToRequest, type PracticeRequest, type RequestStatus } from "@/services/practiceService";

const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Waiting",
  accepted: "Accepted",
  rejected: "Declined",
  completed: "Completed",
};

const URGENCY_ORDER: Record<string, number> = { emergency: 0, high: 0, medium: 1, low: 2 };
const isUrgent = (r: PracticeRequest) => URGENCY_ORDER[r.urgency] === 0;

const modeText = (mode?: string) =>
  mode ? MODE_LABELS[toMode(mode === "online" ? "video" : mode)] : "No preference";

const inQueueOrder = (a: PracticeRequest, b: PracticeRequest) =>
  (URGENCY_ORDER[a.urgency] ?? 1) - (URGENCY_ORDER[b.urgency] ?? 1) || b.requestedAt.localeCompare(a.requestedAt);

function Answer({ request, onAnswered }: { request: PracticeRequest; onAnswered: () => Promise<unknown> }) {
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState<"accept" | "decline" | null>(null);
  const [needsReason, setNeedsReason] = useState(false);

  if (request.status !== "pending") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4">
        <p className="text-subhead">
          {STATUS_LABEL[request.status]}
          {request.respondedAt && `, ${dayInSentence(request.respondedAt.slice(0, 10))}`}
          {request.responseMessage && (
            <span className="block text-footnote text-foreground-secondary">You wrote: {request.responseMessage}</span>
          )}
        </p>
        {request.status === "accepted" && (
          <Button onClick={() => navigate(`/doctor/appointments?patientId=${request.patientId}`)}>
            <CalendarPlus /> Book a visit
          </Button>
        )}
      </div>
    );
  }

  const answer = async (choice: "accept" | "decline") => {
    if (choice === "decline" && !note.trim()) {
      setNeedsReason(true);
      return;
    }
    setSaving(choice);
    try {
      await respondToRequest(request, choice, note);
      await onAnswered();
      toast.success(
        choice === "accept"
          ? `${request.patientName} is now your patient. We've let them know.`
          : `Declined. ${request.patientName} will see your note.`,
      );
    } catch {
      toast.error("Your answer didn't save. Check your connection and try again.");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="rounded-2xl bg-night p-5 text-night-foreground">
      {request.message && <p className="max-w-prose text-title3 font-medium">{request.message}</p>}
      <p className="mt-2 text-footnote text-night-muted">
        Asked {dayInSentence(request.requestedAt.slice(0, 10))}. Prefers:{" "}
        {modeText(request.preferredMode).toLowerCase()}.
      </p>
      <Label htmlFor="answer-note" className="mt-5 block text-night-foreground">
        A note to {request.patientName.split(" ")[0]}
      </Label>
      <Textarea
        id="answer-note"
        rows={2}
        value={note}
        aria-invalid={needsReason}
        aria-describedby="answer-hint"
        onChange={(event) => {
          setNote(event.target.value);
          setNeedsReason(false);
        }}
        placeholder="What to bring, or when you're free"
        className="mt-2 border-0 bg-white text-foreground"
      />
      <p id="answer-hint" className={cn("mt-1.5 text-caption1", needsReason ? "font-semibold text-tile-marigold" : "text-night-muted")}>
        {needsReason ? "Write a short reason before you decline." : "Optional when you accept. Needed when you decline."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button className="bg-white text-night hover:bg-rose-100" disabled={!!saving} onClick={() => answer("accept")}>
          {saving === "accept" ? <Loader2 className="animate-spin" /> : <Check />} Accept
        </Button>
        <Button
          variant="ghost"
          className="text-white hover:bg-white/10 hover:text-white"
          disabled={!!saving}
          onClick={() => answer("decline")}
        >
          {saving === "decline" ? <Loader2 className="animate-spin" /> : <X />} Decline
        </Button>
      </div>
    </div>
  );
}

type Filter = "pending" | "accepted" | "rejected" | "all";

const ConsultationRequests = () => {
  const { requests, error, isFirstLoad, refresh } = usePracticeRequests();
  const [params, setParams] = useSearchParams();
  const chosenId = params.get("request");
  const [filter, setFilter] = useState<Filter | null>(null);
  const [search, setSearch] = useState("");

  const choose = (id: string | null) =>
    setParams(
      (current) => {
        if (id) current.set("request", id);
        else current.delete("request");
        return current;
      },
      { replace: true },
    );

  useEffect(() => {
    if (error) toast.error("Requests didn't load. Check your connection and try again.");
  }, [error]);

  const count = (status: Filter) =>
    status === "all" ? requests.length : requests.filter((r) => r.status === status).length;
  const active: Filter = filter ?? (count("pending") > 0 ? "pending" : "all");

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests
      .filter((r) => active === "all" || r.status === active)
      .filter((r) => !term || `${r.patientName} ${r.patientEmail} ${r.message ?? ""}`.toLowerCase().includes(term))
      .sort(inQueueOrder);
  }, [requests, active, search]);

  if (isFirstLoad) return <LoadingState label="Loading requests" />;

  const chosen = requests.find((r) => r.id === chosenId) ?? shown[0];

  return (
    <div className="page">
      <PageHeader title="Requests" description="People who have asked you to look after them. The most urgent come first." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={active} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList>
            <TabsTrigger value="pending">Waiting {count("pending")}</TabsTrigger>
            <TabsTrigger value="accepted">Accepted {count("accepted")}</TabsTrigger>
            <TabsTrigger value="rejected">Declined {count("rejected")}</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-secondary" />
          <Input
            type="search"
            aria-label="Search requests"
            placeholder="Search by name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-0 bg-card pl-10"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl bg-card">
          <EmptyState
            title={requests.length === 0 ? "No requests yet" : "Nothing here"}
            description={
              requests.length === 0
                ? "When someone asks to consult you, their request and record show up here."
                : search
                  ? "No one matches that search."
                  : "There are no requests with this status."
            }
          />
        </div>
      ) : (
        <ListDetail
          title={chosen?.patientName ?? "Request"}
          open={!!chosenId}
          onClose={() => choose(null)}
          list={
            <ul className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-1">
              {shown.map((request) => {
                const selected = chosen?.id === request.id;
                return (
                  <li key={request.id}>
                    <button
                      type="button"
                      onClick={() => choose(request.id)}
                      aria-pressed={selected}
                      className={cn(
                        "press flex h-full w-full items-start gap-3.5 rounded-3xl bg-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected && "xl:bg-tile-rose",
                      )}
                    >
                      <PersonMark name={request.patientName} tracks={request.tracks} className={selected ? "xl:bg-card" : undefined} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-headline">{request.patientName}</span>
                          <span className="shrink-0 text-caption1 text-foreground-secondary">
                            {describeDay(request.requestedAt.slice(0, 10))}
                          </span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 text-footnote text-foreground-secondary">
                          {request.message || "No message"}
                        </span>
                        <span className="mt-2.5 flex flex-wrap gap-1.5">
                          {isUrgent(request) && <Badge className="border-0 bg-tile-marigold text-foreground">Urgent</Badge>}
                          {request.status !== "pending" && (
                            <Badge variant="secondary">{STATUS_LABEL[request.status]}</Badge>
                          )}
                          <Badge variant="secondary">{modeText(request.preferredMode)}</Badge>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          }
          detail={
            chosen && (
              <PatientRecord request={chosen} actions={<Answer key={chosen.id} request={chosen} onAnswered={refresh} />} />
            )
          }
        />
      )}
    </div>
  );
};

export default ConsultationRequests;
