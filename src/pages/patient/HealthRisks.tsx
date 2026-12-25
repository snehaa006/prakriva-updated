import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DateRange } from "react-day-picker";
import { endOfDay, format, isSameDay, startOfDay } from "date-fns";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { ON_PHOTO, PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarRange, ChevronDown, Loader2 } from "@/components/ui/icons";
import { useToast } from "@/hooks/use-toast";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { supabase } from "@/lib/supabase";
import {
  BloodResultsSection,
  computeBmi,
  DiabetesRiskFactorsSection,
  MaternalVitalsSection,
  PreeclampsiaSection,
  ThyroidSection,
} from "@/components/health/ScreeningFields";
import { ScreeningResultsView } from "@/components/health/ScreeningResults";
import { ScreeningExercisePlan } from "@/components/wellness/ExercisePlan";
import { RiskScoreTrend } from "@/components/health/RiskScoreTrend";
import { AppleHealthPanel } from "@/components/health/AppleHealthPanel";
import { WatchSignalsCard } from "@/components/health/WatchSignalsCard";
import { WatchRiskCard } from "@/components/health/WatchRiskCard";
import { fetchScreeningSignals } from "@/services/healthSampleService";
import { EMPTY_SIGNALS, type ScreeningSignals } from "@/lib/healthSamples";
import { ReportUploadCard } from "@/components/health/ReportUploadCard";
import { isAnalysisEnabled } from "@/services/analysisService";
import { RISK_STYLES } from "@/lib/riskLevels";
import { validateMeasurements } from "@/lib/screeningValidation";
import {
  AssessmentData,
  buildScreeningInputFromAssessment,
  emptyScreeningInput,
  heightCmFromAssessment,
  isPregnantPatient,
  fetchScreenings,
  loadHealthCheck,
  saveScreening,
  screenPatient,
} from "@/services/diseaseDetectionService";
import {
  ScreeningInput,
  ScreeningResult,
  StoredScreening,
} from "@/types/diseaseDetection";

/** Date-range presets for the patient's own history. `0` means "all recorded". */
const RANGE_PRESETS = [
  { value: 1, label: "Today" },
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 0, label: "All" },
] as const;

/** An optional part of the form, folded until it's wanted. */
const FormSection = ({ title, note, children }: { title: string; note: string; children: React.ReactNode }) => (
  <details className="group rounded-3xl bg-card">
    <summary className="flex min-h-[4.75rem] cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-card py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
      <span>
        <span className="block text-headline">{title}</span>
        <span className="block text-footnote text-foreground-secondary">{note}. Optional.</span>
      </span>
      <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
    </summary>
    <div className="px-card pb-card">{children}</div>
  </details>
);

/**
 * The patient's own maternal health check.
 *
 * It opens on the last result when there is one. A new check asks first for what
 * people know by heart, and keeps the lab and scan values folded away.
 */
const HealthRisks: React.FC = () => {
  const { toast } = useToast();

  const patientId = useAuthUserId();

  const [form, setForm] = useState<ScreeningInput>(emptyScreeningInput());
  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [history, setHistory] = useState<StoredScreening[]>([]);

  // History filter — defaults to "All" so nothing is hidden the first time
  // this tab opens, regardless of how sparse or dense the check history is.
  const [rangeDays, setRangeDays] = useState<number>(0);
  const [customRange, setCustomRange] = useState<DateRange | undefined>(undefined);
  const [useCustomRange, setUseCustomRange] = useState(false);

  const [signals, setSignals] = useState<ScreeningSignals>(EMPTY_SIGNALS);

  const [isPregnant, setIsPregnant] = useState(true);
  const [isScreening, setIsScreening] = useState(false);
  const [activeTab, setActiveTab] = useState("results");

  // Raw profile JSON, kept so the pregnancy setup can merge into it rather than
  // overwrite it. The setup fields below let a patient open the check without
  // going back to the whole onboarding questionnaire.
  const [assessmentData, setAssessmentData] = useState<AssessmentData>(null);
  const [setupDueDate, setSetupDueDate] = useState("");
  const [setupHeightCm, setSetupHeightCm] = useState("");
  const [savingSetup, setSavingSetup] = useState(false);

  // Report reading needs Gemini; hide the card entirely when it is unconfigured
  // rather than offer an upload that can only fail.
  const [canReadReports, setCanReadReports] = useState(false);

  useEffect(() => {
    let cancelled = false;
    isAnalysisEnabled().then((enabled) => {
      if (!cancelled) setCanReadReports(enabled);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Cached, so returning to this tab re-renders the last check rather than
  // spinning while the same rows are read again.
  const { data, error, isFirstLoad } = useCachedPageData(
    ["health-check", patientId],
    () => loadHealthCheck(patientId as string),
    { enabled: !!patientId }
  );

  useEffect(() => {
    if (error) console.error("Error loading health check:", error);
  }, [error]);

  // Seeded once per patient: the form below is being edited, so a background
  // refresh must never overwrite what is half typed.
  const hasSeededForm = useRef(false);
  useEffect(() => {
    if (!data || hasSeededForm.current) return;
    hasSeededForm.current = true;

    const { assessment, screenings } = data;
    setAssessmentData(assessment);
    setIsPregnant(isPregnantPatient(assessment));
    const existingHeight = heightCmFromAssessment(assessment);
    setHeightCm(existingHeight);
    if (existingHeight) setSetupHeightCm(String(existingHeight));
    if (typeof assessment?.dueDate === "string") setSetupDueDate(assessment.dueDate);

    setHistory(screenings);
    if (screenings.length > 0) {
      // Reopen the most recent answers and result rather than a blank form.
      setForm(screenings[0].inputs);
      setResult(screenings[0].result);
    } else {
      setForm(buildScreeningInputFromAssessment(assessment));
      setActiveTab("check");
    }
  }, [data]);

  // Measured inputs for the screening models, read from what the Watch synced.
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    void fetchScreeningSignals(patientId)
      .then((next) => {
        if (!cancelled) setSignals(next);
      })
      .catch((err) => console.error("Could not read Apple Health signals:", err));
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  // Seeded once, and only into fields the patient has not answered herself. Measured
  // data beats recall, but it does not beat what was just typed.
  const hasSeededSignals = useRef(false);
  useEffect(() => {
    if (!hasSeededForm.current || hasSeededSignals.current) return;
    if (signals.daysOfData === 0) return;
    hasSeededSignals.current = true;

    if (signals.weightKg !== null) setWeightKg((current) => current ?? signals.weightKg);
    // Onboarding height wins: it was entered deliberately, and a stray Health
    // app entry should not silently move the denominator of the BMI.
    if (signals.heightCm !== null) setHeightCm((current) => current ?? signals.heightCm);
    if (signals.sedentary !== null) {
      setForm((current) => ({ ...current, sedentary_lifestyle: signals.sedentary as boolean }));
    }
  }, [signals]);

  const update = <K extends keyof ScreeningInput>(key: K, value: ScreeningInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const selectPreset = (days: number) => {
    setUseCustomRange(false);
    setRangeDays(days);
  };

  const filteredHistory = useMemo(() => {
    if (useCustomRange && customRange?.from) {
      const from = startOfDay(customRange.from).getTime();
      const to = endOfDay(customRange.to ?? customRange.from).getTime();
      return history.filter((entry) => {
        const t = new Date(entry.createdAt).getTime();
        return t >= from && t <= to;
      });
    }
    if (rangeDays === 0) return history;
    const cutoff = Date.now() - rangeDays * 86_400_000;
    return history.filter((entry) => new Date(entry.createdAt).getTime() >= cutoff);
  }, [history, useCustomRange, customRange, rangeDays]);

  // How the active range reads in a sentence, e.g. "the last 30 days".
  const rangeLabel = useMemo(() => {
    if (useCustomRange && customRange?.from) {
      const to = customRange.to ?? customRange.from;
      return isSameDay(customRange.from, to)
        ? format(customRange.from, "MMM d, yyyy")
        : `${format(customRange.from, "MMM d, yyyy")} to ${format(to, "MMM d, yyyy")}`;
    }
    if (rangeDays === 0) return "all your recorded checks";
    if (rangeDays === 1) return "today";
    return `the last ${rangeDays} days`;
  }, [useCustomRange, customRange, rangeDays]);

  /**
   * Record pregnancy (plus optional due date and height) straight from this
   * page and open the check, merging into the existing profile so nothing else
   * is lost. Saves the patient a trip back through the whole questionnaire.
   */
  const savePregnancySetup = async () => {
    if (!patientId) return;
    setSavingSetup(true);
    try {
      const height = Number(setupHeightCm);
      const merged: Record<string, unknown> = {
        ...(assessmentData ?? {}),
        lifeStage: "pregnancy",
        ...(setupDueDate ? { dueDate: setupDueDate } : {}),
        ...(Number.isFinite(height) && height > 0 ? { heightCm: height } : {}),
      };

      const { error } = await supabase
        .from("patients")
        .update({ assessment_data: merged })
        .eq("id", patientId);
      if (error) throw new Error(error.message);

      setAssessmentData(merged);
      setHeightCm(heightCmFromAssessment(merged));
      setForm(buildScreeningInputFromAssessment(merged));
      setIsPregnant(true);
      toast({
        title: "Your health check is ready",
        description: "Fill in your latest measurements to see your results.",
      });
    } catch (error) {
      console.error("Could not save pregnancy details:", error);
      toast({
        title: "Could not save",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingSetup(false);
    }
  };

  const runCheck = async () => {
    // Turn the height captured at onboarding plus today's weight into BMI,
    // so the maternal model gets it without asking the patient for BMI.
    const bmi = computeBmi(heightCm, weightKg) ?? form.bmi ?? null;
    const payload: ScreeningInput = { ...form, bmi };

    // Catch impossible readings here so the patient gets a sentence to act
    // on, rather than the backend's raw pydantic validation error.
    const problems = validateMeasurements(payload);
    if (problems.length > 0) {
      toast({
        title: "Please check your measurements",
        description: problems.join(" "),
        variant: "destructive",
      });
      return;
    }

    setIsScreening(true);
    try {
      // The three trained models — the rule-only conditions need clinical
      // findings and lab panels this form deliberately does not ask for.
      const screening = await screenPatient(payload, [
        "anaemia",
        "pregnancy_risk",
        "gdm",
        "thyroid",
        "preeclampsia",
      ]);
      setResult(screening);
      setActiveTab("results");
      window.scrollTo({ top: 0 });

      let persisted = false;
      if (patientId) {
        persisted = await saveScreening({
          patientId,
          submittedBy: "patient",
          inputs: payload,
          result: screening,
        });
        if (persisted) setHistory(await fetchScreenings(patientId));
      }

      toast({
        title: "Health check complete",
        description: persisted
          ? `Overall: ${RISK_STYLES[screening.overall_risk_level].label}. Your doctor can see these answers.`
          : `Overall: ${RISK_STYLES[screening.overall_risk_level].label}. Your results were not saved, so please tell your doctor.`,
      });
    } catch (error) {
      console.error("Health check failed:", error);
      toast({
        title: "Could not complete the check",
        description:
          error instanceof Error
            ? error.message
            : "Could not reach the screening service. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsScreening(false);
    }
  };

  // First visit only: coming back renders from the cached snapshot.
  if (isFirstLoad) return <LoadingState label="Getting your health check ready" />;

  // Every score is calibrated on pregnancy, so the check isn't offered outside
  // it. Rather than a dead end, the one-off details can be given right here.
  if (!isPregnant) {
    return (
      <div className="page">
        <PageHeader title="Health check" description="For pregnancy: anaemia, diabetes, thyroid and preeclampsia." />
        <div className="bento">
          <Tile photo="/photos/garden.webp" className="col-span-full min-h-60 justify-end xl:col-span-6">
            <p className="font-airy text-display-sm">Are you expecting?</p>
            <p className="max-w-prose text-subhead text-white/90">
              Every score here is made for pregnancy. Tell us you're pregnant and the check opens. We only ask once.
            </p>
          </Tile>
          <Tile title="Your details" className="col-span-full xl:col-span-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="setup-due-date">Due date (optional)</Label>
                <Input id="setup-due-date" type="date" value={setupDueDate} onChange={(e) => setSetupDueDate(e.target.value)} />
                <p className="text-caption1 text-foreground-secondary">To work out how many weeks along you are.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="setup-height">Height in cm (optional)</Label>
                <Input
                  id="setup-height"
                  type="number"
                  min={100}
                  max={220}
                  placeholder="160"
                  value={setupHeightCm}
                  onChange={(e) => setSetupHeightCm(e.target.value)}
                />
                <p className="text-caption1 text-foreground-secondary">Used with your weight to work out BMI.</p>
              </div>
              <Button onClick={savePregnancySetup} disabled={savingSetup} size="lg" className="w-full">
                {savingSetup && <Loader2 className="animate-spin" />} I'm pregnant, start my check
              </Button>
            </div>
          </Tile>
        </div>
      </div>
    );
  }

  // A tab is a page of its own, so it opens at its top.
  const openTab = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  const TABS = [
    { id: "results", label: "Results" },
    { id: "check", label: "New check" },
    { id: "history", label: "Past checks" },
    { id: "watch", label: "Watch" },
  ];

  return (
    <div className="page">
      <Tabs value={activeTab} onValueChange={openTab}>
        <PageHeader
          title="Health check"
          className="md:items-center"
          actions={
            <TabsList className="flex w-full md:inline-flex md:w-auto">
              {TABS.map(({ id, label }) => (
                <TabsTrigger key={id} value={id} className="flex-1 px-2 sm:px-5">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          }
        />

        <TabsContent value="results">
          {!result ? (
            <Tile tone="lilac">
              <EmptyState
                title="No results yet"
                description="Answer a few questions and see how you're doing on anaemia, diabetes, thyroid and blood pressure."
                action={<Button onClick={() => openTab("check")}>Start a check</Button>}
              />
            </Tile>
          ) : (
            <div className="space-y-stack">
              <ScreeningResultsView
                result={result}
                audience="patient"
                actions={
                  <>
                    <Button className={ON_PHOTO.solid} onClick={() => openTab("check")}>
                      Check again
                    </Button>
                    <Button asChild variant="outline" className={ON_PHOTO.ghost}>
                      <Link to="/patient/consult-doctor">Ask a doctor</Link>
                    </Button>
                  </>
                }
              />
              <Tile tone="night" title="Get help straight away if you have">
                <ul className="grid gap-x-8 gap-y-2 text-subhead sm:grid-cols-2 xl:grid-cols-4">
                  {["Bleeding", "Severe pain", "A bad headache", "Blurred vision"].map((sign) => (
                    <li key={sign} className="flex items-center gap-3">
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-marigold" /> {sign}
                    </li>
                  ))}
                </ul>
                <p className="text-footnote text-night-muted">
                  These results are a guide, not a diagnosis. A blood or urine test can change them.
                </p>
              </Tile>
              <ScreeningExercisePlan result={result} isPregnant={isPregnant} audience="patient" />
            </div>
          )}
        </TabsContent>

        <TabsContent value="check" className="space-y-stack">
          <WatchSignalsCard signals={signals} bmi={computeBmi(heightCm, weightKg)} />
          {canReadReports && <ReportUploadCard onApply={update} />}
          <Tile title="From your last check-up" note="Leave out anything you don't have. The check still runs.">
            <MaternalVitalsSection form={form} update={update} weightKg={weightKg} onWeightKg={setWeightKg} heightCm={heightCm} />
          </Tile>
          <Tile title="Tap what applies to you" note="Some may be filled in from your questionnaire.">
            <DiabetesRiskFactorsSection form={form} update={update} />
          </Tile>
          <FormSection title="Blood test results" note="Sharpens the diabetes score">
            <BloodResultsSection form={form} update={update} />
          </FormSection>
          <FormSection title="Blood pressure history and scan" note="Sharpens the preeclampsia score">
            <PreeclampsiaSection form={form} update={update} />
          </FormSection>
          <FormSection title="Thyroid" note="Sharpens the thyroid score">
            <ThyroidSection form={form} update={update} />
          </FormSection>
          <div className="sticky bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-10 flex justify-end md:bottom-4">
            <Button onClick={runCheck} disabled={isScreening} size="lg" className="w-full shadow-lg sm:w-auto">
              {isScreening && <Loader2 className="animate-spin" />}
              {isScreening ? "Checking" : "See my results"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-stack">
          {history.length === 0 ? (
            <Tile tone="lilac">
              <EmptyState
                title="No checks yet"
                description="You have not completed a health check yet."
                action={<Button onClick={() => openTab("check")}>Start a check</Button>}
              />
            </Tile>
          ) : (
            <>
              <div role="group" aria-label="Time range" className="flex flex-wrap gap-1.5">
                {RANGE_PRESETS.map((opt) => {
                  const on = !useCustomRange && rangeDays === opt.value;
                  return (
                    <Button key={opt.value} variant={on ? "default" : "outline"} aria-pressed={on} onClick={() => selectPreset(opt.value)} className="px-4">
                      {opt.label}
                    </Button>
                  );
                })}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant={useCustomRange ? "default" : "outline"} className="px-4">
                      <CalendarRange /> {useCustomRange && customRange?.from ? rangeLabel : "Choose dates"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto max-w-[calc(100vw-1.5rem)] overflow-x-auto rounded-3xl p-2" align="start">
                    <Calendar
                      mode="range"
                      selected={customRange}
                      defaultMonth={customRange?.from}
                      onSelect={(range) => {
                        setCustomRange(range);
                        setUseCustomRange(!!range?.from);
                      }}
                      numberOfMonths={1}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              {filteredHistory.length === 0 ? (
                <Tile>
                  <EmptyState
                    title={`Nothing found for ${rangeLabel}`}
                    description={`You have ${history.length} check${history.length === 1 ? "" : "s"}, just none in this window.`}
                    action={
                      <Button variant="outline" onClick={() => selectPreset(0)}>
                        Show all
                      </Button>
                    }
                  />
                </Tile>
              ) : (
                <>
                  <RiskScoreTrend screenings={filteredHistory} rangeLabel={rangeLabel} />
                  <Tile
                    title={
                      filteredHistory.length === history.length
                        ? `All ${history.length} check${history.length === 1 ? "" : "s"}`
                        : `${filteredHistory.length} of ${history.length} checks`
                    }
                    note="Tap one to see its results again"
                  >
                    <ul className="-mx-3 -mb-2">
                      {filteredHistory.map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setResult(entry.result);
                              setForm(entry.inputs);
                              openTab("results");
                            }}
                            className="press flex min-h-16 w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-subhead font-semibold">
                                {new Date(entry.createdAt).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                              </span>
                              <span className="block text-footnote text-foreground-secondary">
                                {entry.submittedBy === "patient" ? "Your check" : "Run by your doctor"}
                              </span>
                            </span>
                            <Badge variant="outline" className={RISK_STYLES[entry.result.overall_risk_level].badge}>
                              {RISK_STYLES[entry.result.overall_risk_level].label}
                            </Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Tile>
                </>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="watch" className="space-y-stack">
          <WatchRiskCard signals={signals} assessment={assessmentData} />
          <AppleHealthPanel patientId={patientId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HealthRisks;
