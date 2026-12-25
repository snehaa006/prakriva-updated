import { useState } from "react";
import { MessageCircle } from "@/components/ui/icons";

import { CircleChat, MemberDot, clock } from "@/components/patient/community/CircleChat";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ON_PHOTO, PageHeader, PagePhoto } from "@/components/ui/page-header";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Textarea } from "@/components/ui/textarea";
import { Tile } from "@/components/ui/tile";
import { useCommunity } from "@/hooks/useCommunity";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import type { CommunityGroup } from "@/types/community";

const TONES = ["lilac", "rose", "leaf", "marigold"] as const;
const people = (count: number) => (count === 1 ? "1 member" : `${count} members`);

function JoinCircle({
  circle,
  defaultName,
  onJoin,
  onClose,
}: {
  circle: CommunityGroup;
  defaultName: string;
  onJoin: (circle: CommunityGroup, name: string, intro: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [intro, setIntro] = useState("");
  return (
    <FormDialog
      title={`Join ${circle.name}`}
      description={`${circle.whoItsFor} Someone already in the circle reads your request and lets you in.`}
      submitLabel="Ask to join"
      ready={name.trim() !== ""}
      onSubmit={() => onJoin(circle, name, intro)}
      onClose={onClose}
    >
      <div className="space-y-2">
        <Label htmlFor="circle-name">What should people call you?</Label>
        <Input id="circle-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <p className="text-footnote text-foreground-secondary">It doesn't have to be your real name.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="circle-intro">Say hello (optional)</Label>
        <Textarea
          id="circle-intro"
          rows={3}
          maxLength={500}
          value={intro}
          placeholder="28 weeks with my first, looking for people at the same stage"
          onChange={(e) => setIntro(e.target.value)}
        />
      </div>
    </FormDialog>
  );
}

/**
 * Peer support circles. Each is for one condition or life stage, asked to join,
 * and read only by its members (enforced in supabase/community.sql): these are
 * conversations about miscarriage and mental health, not a public feed.
 */
const Community = () => {
  const c = useCommunity();
  const wide = useMediaQuery("(min-width: 1180px)");
  const [joining, setJoining] = useState<CommunityGroup | null>(null);
  const [leaving, setLeaving] = useState<CommunityGroup | null>(null);
  const [sheet, setSheet] = useState(false);

  if (c.isFirstLoad && !c.error) return <LoadingState label="Finding your circles" />;

  const { open, messages } = c;
  const last = messages[messages.length - 1];
  const voices = [...new Set([...messages].reverse().map((m) => m.authorName))].slice(0, 4);
  const suggested = c.others.find((g) => c.suits(g) && !c.statusOf(g)) ?? c.others.find((g) => !c.statusOf(g));
  const chat = open && (
    <CircleChat key={open.id} circle={open.name} messages={messages} state={c.chatState} userId={c.userId} onSend={c.post} onRetry={c.reloadChat} />
  );

  if (c.groups.length === 0)
    return (
      <div className="page">
        <PageHeader title="Community" description="People going through the same thing as you." />
        <div className="rounded-3xl bg-card">
          <EmptyState
            title={c.error ? "The circles didn't load" : "No circles yet"}
            description={c.error ? "Check your connection and try again." : "They'll appear here once they open."}
            action={c.error && <Button onClick={() => void c.refresh()}>Try again</Button>}
          />
        </div>
      </div>
    );

  return (
    <div className="page">
      <PageHeader title="Community" description="People going through the same thing as you." />

      <section className="relative isolate grid overflow-hidden rounded-3xl bg-night text-white xl:h-[36rem] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <PagePhoto photo="lavender" />
        {open ? (
          <div className="flex min-h-[24rem] min-w-0 flex-col gap-5 p-5 sm:p-7 lg:p-8">
            {c.mine.length > 1 && (
              <div role="group" aria-label="Your circles" className="flex flex-wrap gap-2">
                {c.mine.map((group) => (
                  <Button key={group.id} variant={group.id === open.id ? "default" : "outline"} className={group.id === open.id ? ON_PHOTO.solid : ON_PHOTO.ghost} aria-pressed={group.id === open.id} onClick={() => c.choose(group.id)}>
                    {group.name}
                  </Button>
                ))}
              </div>
            )}
            <div className="mt-auto">
              <h2 className="font-airy text-display-sm lg:text-display-md">{open.name}</h2>
              {wide ? (
                <p className="mt-3 max-w-md text-subhead text-white/90">{open.description}</p>
              ) : (
                last && (
                  <figure className="mt-4">
                    <blockquote className="line-clamp-4 text-title3">“{last.body}”</blockquote>
                    <figcaption className="mt-2 text-footnote text-white/90">
                      {last.authorId === c.userId ? "You" : last.authorName}, {clock(last.createdAt)}
                    </figcaption>
                  </figure>
                )
              )}
            </div>
            <div className="flex items-center gap-3">
              {voices.length > 0 && (
                <span className="flex -space-x-2">
                  {voices.map((name) => (
                    <MemberDot key={name} id={name} name={name} className="ring-2 ring-night/60" />
                  ))}
                </span>
              )}
              <p className="text-footnote text-white/90">{people(open.memberCount)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!wide && (
                <Button className={ON_PHOTO.solid} onClick={() => setSheet(true)}>
                  <MessageCircle /> Open the chat
                </Button>
              )}
              <Button variant="outline" className={ON_PHOTO.ghost} onClick={() => setLeaving(open)}>
                Leave
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[24rem] flex-col justify-end gap-5 p-5 sm:p-7 lg:p-8 xl:col-span-2">
            <div>
              <h2 className="max-w-[16ch] font-airy text-display-sm lg:text-display-lg">You're not the only one</h2>
              <p className="mt-3 max-w-md text-subhead text-white/90">Small, private circles for pregnancy, PCOS, thyroid and more. Only the people inside can read them.</p>
            </div>
            {suggested && (
              <div>
                <Button className={ON_PHOTO.solid} onClick={() => setJoining(suggested)}>
                  Ask to join {suggested.name}
                </Button>
              </div>
            )}
          </div>
        )}
        {open && wide && <div className="m-3 min-h-0 overflow-hidden rounded-[1.375rem] bg-card text-foreground">{chat}</div>}
      </section>

      {c.waiting.length > 0 && (
        <Tile tone="marigold" title={c.waiting.length === 1 ? "Someone would like to join" : `${c.waiting.length} people would like to join`} note="Anyone you let in can read the whole conversation.">
          <ul className="divide-y divide-foreground/10">
            {c.waiting.map((request) => (
              <li key={request.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <MemberDot id={request.displayName} name={request.displayName} />
                  <div className="min-w-0">
                    <p className="text-headline">{request.displayName}</p>
                    <p className="text-footnote">for {c.groups.find((g) => g.id === request.groupId)?.name ?? "a circle"}</p>
                    {request.intro && <p className="mt-1 text-subhead">“{request.intro}”</p>}
                  </div>
                </div>
                <div className="flex gap-2 pl-12 md:pl-0">
                  <Button onClick={() => void c.decide(request, "approved")} aria-label={`Let ${request.displayName} in`}>
                    Let in
                  </Button>
                  <Button variant="ghost" onClick={() => void c.decide(request, "declined")} aria-label={`Decline ${request.displayName}`}>
                    Decline
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Tile>
      )}

      {c.others.length > 0 && (
        <section aria-labelledby="more-circles" className="space-y-4 pt-4">
          <h2 id="more-circles" className="px-1 text-title2">
            {open ? "More circles" : "All circles"}
          </h2>
          <ul className="grid gap-stack sm:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))]">
            {c.others.map((group, index) => {
              const status = c.statusOf(group);
              const suits = c.suits(group);
              return (
                <Tile key={group.id} as="li" tone={suits ? TONES[index % TONES.length] : "white"} className="gap-3">
                  <h3 className="text-title3">{group.name}</h3>
                  <p className="text-subhead">{group.whoItsFor}</p>
                  <div className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-2 pt-3">
                    <span className="text-footnote">
                      {people(group.memberCount)}
                      {suits && ", suits your profile"}
                    </span>
                    {status === "pending" ? (
                      <span className="text-footnote font-semibold">Waiting to be let in</span>
                    ) : status === "declined" ? (
                      <span className="text-footnote font-semibold">Not let in this time</span>
                    ) : (
                      <Button variant={suits ? "default" : "outline"} className={cn(suits && "bg-night text-night-foreground hover:bg-night/90")} aria-label={`Ask to join ${group.name}`} onClick={() => setJoining(group)}>
                        Ask to join
                      </Button>
                    )}
                  </div>
                </Tile>
              );
            })}
          </ul>
        </section>
      )}
      <p className="px-1 text-footnote text-foreground-secondary">People here share what helped them. It isn't medical advice, so check with your doctor before you change anything.</p>

      {open && !wide && (
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetContent side="bottom" className="flex h-[92dvh] flex-col gap-0 rounded-t-3xl border-0 bg-card p-0">
            <SheetHeader className="border-b border-border px-5 py-4 pr-14 text-left">
              <SheetTitle>{open.name}</SheetTitle>
              <SheetDescription>{people(open.memberCount)}</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]">{chat}</div>
          </SheetContent>
        </Sheet>
      )}
      {joining && <JoinCircle circle={joining} defaultName={c.defaultName} onJoin={c.join} onClose={() => setJoining(null)} />}
      <AlertDialog open={leaving !== null} onOpenChange={(next) => !next && setLeaving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {leaving?.name}?</AlertDialogTitle>
            <AlertDialogDescription>You won't be able to read the conversation. To come back, you'd have to ask to join again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={() => leaving && void c.leave(leaving)}>Leave the circle</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Community;
