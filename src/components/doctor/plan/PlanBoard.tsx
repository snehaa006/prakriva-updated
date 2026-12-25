import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CopyPlus, Loader2, WandSparkles } from "@/components/ui/icons";
import { toast } from "sonner";

import { ArcGauge } from "@/components/charts";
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
import { Chip, ChipGroup } from "@/components/ui/chip";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tile } from "@/components/ui/tile";
import type { DoctorPatient } from "@/hooks/useDoctorPatients";
import { usePersistentState } from "@/hooks/usePersistentState";
import { usePlanBrief } from "@/hooks/usePlanBrief";
import { CACHE_KEYS } from "@/lib/localCache";
import {
  addFood,
  boardFromChart,
  clashWith,
  dayCount,
  dayTotals,
  emptyBoard,
  mealCount,
  menuFor,
  moveFood,
  removeFood,
  repeatDay,
  SLOTS,
  WEEK,
  type Board,
  type BoardMode,
  type Slot,
  type WeekDay,
} from "@/lib/mealBoard";
import { applyBoardNutrientFixes, findBoardNutrientFixes, generateDietChart } from "@/services/dietChartService";
import { PLAN_GOALS, savePlan, type PlanMeta, type SavedPlan } from "@/services/dietPlanService";
import { BriefTiles } from "./BriefTiles";
import { DayMenu } from "./DayMenu";
import { FoodPicker } from "./FoodPicker";
import { WeekWindow } from "./WeekWindow";

const GOALS = ["personalized-diet-chart", "digestive-health", "weight-management", "diabetes-management", "immunity-boost", "detox"];
const DURATIONS = ["3 days", "5 days", "7 days", "14 days", "21 days", "30 days"];
const number = (n: number) => n.toLocaleString("en-IN");
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

interface Draft {
  board: Board;
  mode: BoardMode;
  duration: string;
  goal: string;
  meta: PlanMeta | null;
  /** How the generator describes the draft it made. */
  summary?: string;
}

const draftFrom = (plan: SavedPlan | null): Draft => ({
  board: plan?.board ?? emptyBoard(),
  mode: plan?.mode ?? "Weekly",
  duration: plan?.duration ?? "7 days",
  goal: plan?.goal ?? "personalized-diet-chart",
  meta: plan?.meta ?? null,
});

const today = (): WeekDay => WEEK[(new Date().getDay() + 6) % 7];

/** A labelled choice on the night tile. */
const NightSelect = ({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}) => (
  <div className="min-w-0 space-y-1.5">
    <Label htmlFor={id} className="text-night-foreground">
      {label}
    </Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="border-transparent bg-white/10 text-night-foreground">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

/** One person's meal board. Mount it with a key per person and plan. */
export function PlanBoard({ patient, plan }: { patient: DoctorPatient; plan: SavedPlan | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const brief = usePlanBrief(patient);
  // A half-built plan is real work, so it outlives a refresh. Kept per person
  // and per plan: one shared draft is how one patient's meals reach another.
  const [draft, setDraft] = usePersistentState<Draft>(
    `${CACHE_KEYS.recipeBuilderDraft}:${patient.id}:${plan?.id ?? "new"}`,
    draftFrom(plan),
  );
  const { board, mode, duration, goal, meta } = draft;
  const [day, setDay] = useState<WeekDay>(today);
  const [adding, setAdding] = useState<Slot | null>(null);
  const [days, setDays] = useState(7);
  const [stage, setStage] = useState<"ai" | "recipes" | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [saving, setSaving] = useState(false);

  const change = (next: Partial<Draft>) => setDraft((current) => ({ ...current, ...next }));
  const edit = (how: (board: Board) => Board) => setDraft((current) => ({ ...current, board: how(current.board) }));

  // Plans saved before nutrients were per serving hold whole-dish figures.
  useEffect(() => {
    let cancelled = false;
    void findBoardNutrientFixes(board).then((fixes) => {
      if (!cancelled && fixes.size > 0) setDraft((current) => ({ ...current, board: applyBoardNutrientFixes(current.board, fixes) }));
    });
    return () => {
      cancelled = true;
    };
  }, [board, setDraft]);

  const menu = menuFor(board, mode, day);
  const sum = dayTotals(menu);
  const { avoid } = brief;
  const { min, max } = brief.targets.calories;
  const meals = mealCount(board, mode);
  const clashes = useMemo(
    () =>
      (mode === "Daily" ? [board.Daily] : WEEK.map((d) => board.Weekly[d]))
        .flatMap((m) => SLOTS.flatMap((slot) => m[slot]))
        .filter((food) => clashWith(food.Food_Item, avoid)).length,
    [board, mode, avoid],
  );
  const energy =
    sum.calories === 0
      ? "Nothing planned yet"
      : sum.calories < min
        ? `${number(min - sum.calories)} kcal short`
        : sum.calories > max
          ? `${number(sum.calories - max)} kcal over`
          : "Within their target";

  /** Switching how the plan repeats carries the meals over when the other side is empty. */
  const changeMode = (next: BoardMode) =>
    setDraft((current) => {
      const { Daily, Weekly } = current.board;
      if (next === "Weekly" && WEEK.every((d) => dayCount(Weekly[d]) === 0))
        return { ...current, mode: next, board: repeatDay({ Daily, Weekly: { ...Weekly, [day]: Daily } }, day) };
      if (next === "Daily" && dayCount(Daily) === 0)
        return { ...current, mode: next, board: { Daily: structuredClone(Weekly[day]), Weekly } };
      return { ...current, mode: next };
    });

  const draftWeek = async () => {
    setReplacing(false);
    setStage("ai");
    try {
      const chart = await generateDietChart(brief.profile, days, brief.context, setStage);
      const next = boardFromChart(chart);
      if (mealCount(next, "Weekly") === 0) throw new Error("The draft came back empty.");
      change({
        board: next,
        mode: "Weekly",
        duration: `${days} days`,
        meta: {
          primaryDosha: chart.primaryDosha,
          doshaScores: chart.doshaScores,
          lifeStage: chart.lifeStage,
          lifeStageLabel: chart.lifeStageLabel,
          nutritionalTargets: chart.nutritionalTargets,
          doshaRecommendations: chart.doshaRecommendations,
          medicalNotes: chart.medicalNotes,
          excludedIngredients: chart.excludedIngredients,
          generatedAt: chart.generatedAt,
        },
        summary: chart.summary,
      });
      setDay("Monday");
      toast.success(
        chart.source === "gemini"
          ? "Draft ready. Check each day before you share it."
          : "Draft ready. The AI planner wasn't available, so it comes from the recipe library.",
      );
      if (chart.rejectedMeals?.length)
        toast.warning(`${count(chart.rejectedMeals.length, "meal was", "meals were")} left out for using something to keep out. Fill those by hand.`);
    } catch (error) {
      console.error("Could not draft a plan:", error);
      toast.error("The draft couldn't be made right now. Your board hasn't changed, and you can still add meals by hand.");
    } finally {
      setStage(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const id = await savePlan({ id: plan?.id, patient, duration, goal, board, mode, meta });
      await queryClient.invalidateQueries({ queryKey: ["plans", patient.id] });
      setDraft(draftFrom(null));
      toast.success(plan ? "Plan updated" : `Plan shared with ${patient.name}`);
      navigate(`/doctor/diet-charts?patientId=${patient.id}&planId=${id}`);
    } catch (error) {
      console.error("Could not save the plan:", error);
      toast.error("The plan wasn't saved. Check your connection and try again.");
      setSaving(false);
    }
  };

  const copyToAll = () => {
    const before = board;
    edit((b) => repeatDay(b, day));
    toast.success(`${day}'s meals are on every day`, { action: { label: "Undo", onClick: () => change({ board: before }) } });
  };
  const startAgain = () => {
    const before = draft;
    setDraft(draftFrom(plan));
    toast.success(plan ? "Back to the saved plan" : "Board cleared", { action: { label: "Undo", onClick: () => setDraft(before) } });
  };

  return (
    <div className="bento">
      <WeekWindow
        name={patient.name}
        board={board}
        mode={mode}
        day={day}
        onDay={setDay}
        onMode={changeMode}
        className="col-span-2 md:col-span-6 xl:col-span-12"
      />

      <Tile tone="marigold" title={mode === "Daily" ? "Energy a day" : `Energy on ${day}`} note={energy} className="col-span-2 md:col-span-6 xl:col-span-4">
        <ArcGauge value={sum.calories / max} label={`${sum.calories} of ${min} to ${max} kcal`}>
          <p className="text-large-title tabular-nums">{number(sum.calories)}</p>
          <p className="text-footnote">
            aim for {number(min)} to {number(max)}
          </p>
        </ArcGauge>
        <dl className="mt-auto grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Protein", value: sum.protein },
            { label: "Carbs", value: sum.carbs },
            { label: "Fat", value: sum.fat },
          ].map(({ label, value }) => (
            <div key={label}>
              <dt className="text-footnote">{label}</dt>
              <dd className="text-headline tabular-nums">{value} g</dd>
            </div>
          ))}
        </dl>
      </Tile>

      <Tile
        title={mode === "Daily" ? "Every day" : day}
        aside={
          mode === "Weekly" && dayCount(menu) > 0 ? (
            <Button variant="ghost" size="sm" className="-mr-2 -mt-1.5" onClick={copyToAll}>
              <CopyPlus />
              Copy to all days
            </Button>
          ) : undefined
        }
        className="col-span-2 md:col-span-6 xl:col-span-8"
      >
        <DayMenu
          menu={menu}
          avoid={avoid}
          onAdd={setAdding}
          onRemove={(slot, index) => edit((b) => removeFood(b, mode, day, slot, index))}
          onMove={(from, to) => edit((b) => moveFood(b, mode, day, from, to))}
        />
      </Tile>

      <Tile
        tone="rose"
        title="Draft it for me"
        note="Uses their constitution, allergies, kitchen and latest check"
        className="col-span-2 md:col-span-3 xl:col-span-6"
      >
        <ChipGroup label="How many days">
          {[3, 5, 7].map((n) => (
            <Chip key={n} on={days === n} onClick={() => setDays(n)}>
              {n} days
            </Chip>
          ))}
        </ChipGroup>
        {draft.summary && <p className="text-footnote">{draft.summary}</p>}
        <Button
          className="mt-auto w-fit"
          disabled={stage !== null || !brief.knowsConstitution}
          onClick={() => (meals > 0 ? setReplacing(true) : void draftWeek())}
        >
          {stage ? <Loader2 className="animate-spin" /> : <WandSparkles />}
          {stage === "ai" ? "Planning meals" : stage === "recipes" ? "Choosing recipes" : `Draft ${days} days`}
        </Button>
      </Tile>

      <Tile
        tone="night"
        title={plan ? "Save your changes" : `Share with ${patient.name}`}
        note={clashes > 0 ? `${count(clashes, "food contains", "foods contain")} something to keep out` : `${count(meals, "food")} on the plan`}
        className="col-span-2 md:col-span-3 xl:col-span-6"
      >
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
          <NightSelect
            id="plan-goal"
            label="What it's for"
            value={goal}
            options={[...new Set([...GOALS, goal])].map((key) => [key, PLAN_GOALS[key] ?? key])}
            onChange={(value) => change({ goal: value })}
          />
          <NightSelect
            id="plan-duration"
            label="How long to follow it"
            value={duration}
            options={[...new Set([...DURATIONS, duration])].map((value) => [value, value])}
            onChange={(value) => change({ duration: value })}
          />
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <Button className="bg-white text-night hover:bg-rose-100" disabled={meals === 0 || saving} onClick={() => void save()}>
            {saving && <Loader2 className="animate-spin" />}
            {plan ? "Save changes" : "Share plan"}
          </Button>
          {meals > 0 && (
            <Button variant="ghost" className="text-night-foreground hover:bg-white/10 hover:text-night-foreground" onClick={startAgain}>
              {plan ? "Undo all changes" : "Clear the board"}
            </Button>
          )}
        </div>
      </Tile>

      <BriefTiles brief={brief} patientId={patient.id} />

      {adding && (
        <FoodPicker
          slot={adding}
          avoid={avoid}
          dosha={brief.dosha.primary as "vata" | "pitta" | "kapha"}
          vegetarian={/vegan|jain|^veg/i.test(brief.profile.dietaryPreferences)}
          onAdd={(food) => edit((b) => addFood(b, mode, day, adding, food))}
          onClose={() => setAdding(null)}
        />
      )}

      <AlertDialog open={replacing} onOpenChange={setReplacing}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace what's on the board?</AlertDialogTitle>
            <AlertDialogDescription>A new draft takes the place of the {count(meals, "food")} you have now.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep mine</AlertDialogCancel>
            <AlertDialogAction onClick={() => void draftWeek()}>Replace with a draft</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
