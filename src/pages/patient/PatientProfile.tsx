import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Bloom } from "@/components/illustrations/Bloom";
import { QuestionFields } from "@/components/patient/profile/QuestionFields";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { ON_PHOTO, PageHeader, PagePhoto } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile, type TileTone } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { describeHealthTracks } from "@/lib/healthTrack";
import { todayIso } from "@/lib/lifestyleLog";
import { ageFrom, answersFor, inWords, isAnswered, problemWith, sectionsFor, type Answers, type ProfileSection } from "@/lib/profileQuestions";
import { fetchProfile, saveAnswers } from "@/services/profileService";

const LOOK: Record<ProfileSection["id"], { tone: TileTone; span: string }> = {
  about: { tone: "white", span: "xl:col-span-7" },
  food: { tone: "rose", span: "xl:col-span-5" },
  body: { tone: "lilac", span: "xl:col-span-4" },
  nature: { tone: "leaf", span: "xl:col-span-4" },
  family: { tone: "marigold", span: "xl:col-span-4" },
  notes: { tone: "white", span: "xl:col-span-12" },
};
const ORDER: ProfileSection["id"][] = ["about", "food", "body", "nature", "family", "notes"];

function EditSection({ section, stored, onSave, onClose }: { section: ProfileSection; stored: Answers; onSave: (answers: Answers) => Promise<boolean>; onClose: () => void }) {
  const [answers, setAnswers] = useState<Answers>(() => answersFor(section.questions, stored));
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async () => {
    const wrong = problemWith(section.questions, answers, todayIso());
    setProblem(wrong);
    return wrong ? false : onSave(answers);
  };
  return (
    <FormDialog title={section.title} description={section.intro} submitLabel="Save" onSubmit={submit} onClose={onClose}>
      <QuestionFields questions={section.questions} answers={answers} onChange={(patch) => setAnswers((current) => ({ ...current, ...patch }))} />
      {problem && (
        <p role="alert" className="rounded-2xl bg-tile-marigold px-4 py-3 text-footnote font-semibold">
          {problem}
        </p>
      )}
    </FormDialog>
  );
}

/**
 * Everything about a person that stays the same, read and changed in one
 * place. What moves week to week lives in the trackers.
 */
export default function PatientProfile() {
  const { user, setUser, healthTracks, questionnaireCompleted } = useApp();
  const cache = useQueryClient();
  const { data: profile, isFirstLoad, error, refresh } = useCachedPageData(["patient-record", user?.id ?? null], () => fetchProfile(user!.id), { enabled: !!user?.id });
  const [editing, setEditing] = useState<ProfileSection | null>(null);

  const stored = useMemo<Answers>(() => ({ ...profile?.answers, name: profile?.answers.name || profile?.name }), [profile]);
  const sections = useMemo(() => {
    const all = sectionsFor({ askPregnant: (healthTracks ?? []).length === 0, pregnant: stored.lifeStage === "pregnancy" });
    return ORDER.map((id) => all.find((s) => s.id === id)!);
  }, [healthTracks, stored.lifeStage]);

  if (isFirstLoad && !error) return <LoadingState label="Opening your profile" />;
  if (!profile)
    return (
      <div className="page">
        <PageHeader title="Profile" />
        <div className="rounded-3xl bg-card">
          <EmptyState title="Your profile didn't load" description="Check your connection and try again." action={<Button onClick={() => void refresh()}>Try again</Button>} />
        </div>
      </div>
    );

  const filled = sections.map((s) => s.questions.some((q) => isAnswered(q, stored)));
  const count = filled.filter(Boolean).length;
  const age = ageFrom(stored.dob);
  const facts = [age !== null && `${age} years old`, inWords({ key: "location", label: "", kind: "text" }, stored)].filter(Boolean).join(", ");

  const save = async (answers: Answers): Promise<boolean> => {
    try {
      await saveAnswers(profile.id, answers);
      if (typeof answers.name === "string" && user && answers.name.trim() !== user.name) setUser({ ...user, name: answers.name.trim() });
      // Targets, screening and suggestions all read these answers.
      await cache.invalidateQueries();
      toast.success("Saved");
      return true;
    } catch (caught) {
      toast.error("That didn't save", { description: caught instanceof Error ? caught.message : "Please try again." });
      return false;
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(profile.code ?? "");
      toast.success("Patient ID copied");
    } catch {
      toast.error("Copying isn't allowed here", { description: `Your ID is ${profile.code}.` });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Profile"
        description="What your plan and your doctor go by."
        className="md:items-center"
        actions={
          <Button asChild variant="outline" className="border-transparent bg-card">
            <Link to="/patient/settings">Settings</Link>
          </Button>
        }
      />

      <section className="relative isolate grid gap-8 overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end lg:p-8">
        <PagePhoto photo="meadow" />
        <div className="min-w-0">
          <ProfilePhoto name={profile.name} />
          <h2 className="mt-6 break-words font-airy text-display-sm lg:text-display-md">{profile.name}</h2>
          <p className="mt-2 text-subhead text-white/90">{facts || profile.email}</p>
          <p className="text-subhead text-white/90">{describeHealthTracks(healthTracks ?? [])}</p>
          {profile.code && (
            <Button variant="outline" className={`${ON_PHOTO.ghost} mt-5`} onClick={() => void copyCode()} aria-label={`Copy patient ID ${profile.code}`}>
              Patient ID {profile.code} <Copy />
            </Button>
          )}
        </div>
        <div className="flex items-center gap-5 md:flex-col md:items-center md:text-center">
          <Bloom on="photo" petals={filled.map((f) => (f ? "done" : "open"))} className="h-24 w-24 md:h-44 md:w-44" role="img" aria-label={`${count} of ${sections.length} sections filled in`} />
          <div>
            <p className="text-headline">{count === sections.length ? "Everything's filled in" : `${count} of ${sections.length} parts filled in`}</p>
            {!questionnaireCompleted && (
              <Button asChild className={`${ON_PHOTO.solid} mt-3`}>
                <Link to="/patient/questionnaire">Finish your profile</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="bento">
        {sections.map((section) => (
          <Tile
            key={section.id}
            tone={LOOK[section.id].tone}
            title={section.title}
            className={`col-span-2 md:col-span-6 ${LOOK[section.id].span}`}
            aside={
              <Button variant="ghost" className="-my-2.5 -mr-3" onClick={() => setEditing(section)} aria-label={`Edit ${section.title.toLowerCase()}`}>
                Edit
              </Button>
            }
          >
            <dl className={section.id === "about" ? "grid gap-x-6 gap-y-4 sm:grid-cols-2" : "space-y-4"}>
              {section.questions.map((question) => {
                const said = inWords(question, stored);
                return (
                  <div key={question.key}>
                    <dt className="text-footnote opacity-80">{question.label}</dt>
                    <dd className={said ? "whitespace-pre-line text-subhead font-semibold" : "text-subhead opacity-80"}>{said ?? "Not filled in"}</dd>
                  </div>
                );
              })}
            </dl>
          </Tile>
        ))}
      </div>
      {editing && <EditSection section={editing} stored={stored} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}
