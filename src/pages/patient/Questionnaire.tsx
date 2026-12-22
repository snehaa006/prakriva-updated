import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { QuestionFields } from "@/components/patient/profile/QuestionFields";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { PagePhoto } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { useApp } from "@/context/AppContext";
import { requiresQuestionnaire } from "@/lib/healthTrack";
import { todayIso } from "@/lib/lifestyleLog";
import { answersFor, isAnswered, problemWith, sectionsFor, type Answers } from "@/lib/profileQuestions";
import { cn } from "@/lib/utils";
import { signOutUser } from "@/services/authService";
import { fetchProfile, saveAnswers } from "@/services/profileService";

/**
 * The first-run questionnaire, one section at a time. Each step saves as it
 * goes, so closing the tab half way loses nothing.
 */
const Questionnaire = () => {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const { user, setUser, healthTracks, questionnaireCompleted, setQuestionnaireCompleted } = useApp();
  const profile = useQuery({
    queryKey: ["patient-record", user?.id],
    queryFn: () => fetchProfile(user!.id),
    enabled: !!user,
    staleTime: Infinity,
  });

  const [answers, setAnswers] = useState<Answers | null>(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Signup already settled pregnancy for anyone who chose a care track.
  const askPregnant = (healthTracks ?? []).length === 0;
  const sections = useMemo(
    () => sectionsFor({ askPregnant, pregnant: askPregnant && answers?.lifeStage === "pregnancy" }),
    [askPregnant, answers?.lifeStage],
  );

  useEffect(() => {
    if (!profile.data || answers) return;
    const stored = { ...profile.data.answers, name: profile.data.answers.name || profile.data.name };
    setAnswers({
      ...answersFor(sectionsFor({ askPregnant: true, pregnant: true }).flatMap((s) => s.questions), stored),
    });
  }, [profile.data, answers]);

  if (profile.isError || profile.data === null)
    return (
      <EmptyState
        title="Your profile didn't load"
        description="Check your connection and try again."
        action={<Button onClick={() => void profile.refetch()}>Try again</Button>}
        className="min-h-dvh justify-center"
      />
    );
  if (!answers) return <LoadingState label="Opening your profile" className="min-h-dvh" />;

  const done = step >= sections.length;
  const section = sections[Math.min(step, sections.length - 1)];
  const last = step === sections.length - 1;
  const canLeave = questionnaireCompleted || !requiresQuestionnaire(healthTracks ?? []);

  const move = (to: number) => {
    setProblem(null);
    setStep(to);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => heading.current?.focus());
  };

  const next = async (event: React.FormEvent) => {
    event.preventDefault();
    const wrong = problemWith(section.questions, answers, todayIso());
    if (wrong) return setProblem(wrong);
    setSaving(true);
    try {
      await saveAnswers(user!.id, answersFor(section.questions, answers), { completes: last });
      if (section.id === "about" && typeof answers.name === "string" && answers.name.trim() !== user!.name) setUser({ ...user!, name: answers.name.trim() });
      if (last) {
        setQuestionnaireCompleted(true);
        void cache.invalidateQueries();
      }
      move(step + 1);
    } catch (error) {
      toast.error("That didn't save", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const leave = async () => {
    if (canLeave) return navigate("/patient/profile");
    await signOutUser();
    setUser(null);
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-background p-3 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-3">
      <aside className="relative isolate flex flex-col gap-4 overflow-hidden rounded-3xl bg-night p-5 text-white lg:sticky lg:top-3 lg:h-[calc(100dvh-1.5rem)] lg:gap-8 lg:p-8">
        <PagePhoto photo="garden" />
        <Logo tone="artwork" className="hidden lg:block" />
        <div>
          <p className="font-airy text-title1 lg:text-display-sm">{done ? "Your profile is ready" : "Let's get to know you"}</p>
          <p className="mt-1 text-footnote text-white/90 lg:text-subhead">{done ? "Your plan is built from these answers." : `Step ${step + 1} of ${sections.length}. Your answers save as you go.`}</p>
        </div>
        {/* Phone: one bar per step. */}
        <ol aria-hidden className="flex gap-1.5 lg:hidden">
          {sections.map((section, i) => (
            <li key={section.id} className={cn("h-1.5 flex-1 rounded-full", done || i < step ? "bg-white" : i === step ? "bg-marigold" : "bg-white/25")} />
          ))}
        </ol>
        {/* Wide: the steps by name. */}
        <ol className="hidden lg:mt-auto lg:block">
          {sections.map((section, i) => {
            const past = done || i < step;
            const current = !done && i === step;
            return (
              <li key={section.id} aria-current={current ? "step" : undefined} className={cn("flex items-center gap-3 py-2 text-subhead", !past && !current && "text-white/75")}>
                <span aria-hidden className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", past ? "bg-white text-night" : current ? "border-[3px] border-marigold" : "border-2 border-white/60")}>
                  {past && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span className={cn(current && "font-semibold")}>{section.title}</span>
                <span className="sr-only">{past ? ", done" : current ? ", now" : ""}</span>
              </li>
            );
          })}
        </ol>
      </aside>

      <main className="flex min-h-[70dvh] flex-col px-2 py-6 sm:px-6 lg:px-12 lg:py-10">
        {done ? (
          <div className="m-auto max-w-md text-center">
            <h1 ref={heading} tabIndex={-1} className="text-large-title outline-none">
              You're all set
            </h1>
            <p className="mt-3 text-body text-foreground-secondary">Your plan and health check will use what you told us. You can change any answer on your profile.</p>
            <Button size="lg" className="mt-8" onClick={() => navigate("/patient/today")}>
              Go to Today
            </Button>
          </div>
        ) : (
          <form onSubmit={next} noValidate className="mx-auto flex w-full max-w-xl flex-1 flex-col">
            <div className="flex items-start justify-between gap-4">
              <h1 ref={heading} tabIndex={-1} className="text-title1 outline-none lg:text-large-title">
                {section.title}
              </h1>
              <Button type="button" variant="ghost" className="-mr-3 shrink-0" onClick={() => void leave()}>
                {canLeave ? "Finish later" : "Log out"}
              </Button>
            </div>
            <p className="mt-2 text-subhead text-foreground-secondary">{section.intro}</p>
            <div key={section.id} className="mt-8 space-y-7">
              <QuestionFields
                questions={section.questions}
                answers={answers}
                onChange={(patch) => {
                  setProblem(null);
                  setAnswers((current) => ({ ...current, ...patch }));
                }}
              />
            </div>
            <div className="sticky bottom-0 -mx-2 mt-auto bg-gradient-to-t from-background via-background to-transparent px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-10">
              {problem && (
                <p role="alert" className="mb-3 rounded-2xl bg-tile-marigold px-4 py-3 text-footnote font-semibold">
                  {problem}
                </p>
              )}
              <div className="flex gap-2">
                {step > 0 && (
                  <Button type="button" variant="outline" size="lg" onClick={() => move(step - 1)}>
                    Back
                  </Button>
                )}
                <Button type="submit" size="lg" className="flex-1" disabled={saving}>
                  {saving && <Loader2 className="animate-spin" />}
                  {last ? "Finish" : section.questions.some((q) => isAnswered(q, answers)) ? "Next" : "Skip for now"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};

export default Questionnaire;
