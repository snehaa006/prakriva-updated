import { Fragment } from "react";
import { createPortal } from "react-dom";

import { clashWith, dayCount, dayTotals, SLOTS, WEEK, type Board, type BoardFood, type BoardMode, type DayMeals } from "@/lib/mealBoard";
import { PLAN_GOALS, type SavedPlan } from "@/services/dietPlanService";

const rowsOf = (board: Board, mode: BoardMode): [label: string, menu: DayMeals][] =>
  mode === "Daily"
    ? [["Every day", board.Daily]]
    : WEEK.filter((day) => dayCount(board.Weekly[day]) > 0).map((day) => [day, board.Weekly[day]]);

const Foods = ({ foods, avoid }: { foods: BoardFood[]; avoid: string[] }) =>
  foods.length === 0 ? (
    <span className="text-foreground-secondary">
      <span aria-hidden>–</span>
      <span className="sr-only">Nothing planned</span>
    </span>
  ) : (
    <ul className="space-y-1.5">
      {foods.map((food, i) => {
        const clash = clashWith(food.Food_Item, avoid);
        return (
          <li key={i} className="break-words">
            {food.Food_Item}
            {clash && <span className="ml-1.5 whitespace-nowrap rounded-full bg-tile-marigold px-2 py-0.5 text-caption1 font-semibold">Contains {clash}</span>}
          </li>
        );
      })}
    </ul>
  );

const kcal = (menu: DayMeals) => `${dayTotals(menu).calories.toLocaleString("en-IN")} kcal`;

/** The whole plan at once: a table where there is room for one, a list of days where there isn't. */
export function PlanTable({ plan, avoid }: { plan: SavedPlan; avoid: string[] }) {
  const rows = rowsOf(plan.board, plan.mode);
  return (
    <>
      <div className="hidden lg:block">
        <table className="w-full table-fixed text-left text-footnote">
          <thead>
            <tr className="text-foreground-secondary">
              <th scope="col" className="w-32 pb-3 pr-4 font-medium">Day</th>
              {SLOTS.map((slot) => (
                <th key={slot} scope="col" className="pb-3 pr-4 font-medium">
                  {slot}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, menu]) => (
              <tr key={label} className="border-t border-border align-top">
                <th scope="row" className="py-3.5 pr-4">
                  <span className="block text-subhead font-bold">{label}</span>
                  <span className="font-medium tabular-nums text-foreground-secondary">{kcal(menu)}</span>
                </th>
                {SLOTS.map((slot) => (
                  <td key={slot} className="py-3.5 pr-4 leading-snug">
                    <Foods foods={menu[slot]} avoid={avoid} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-border lg:hidden">
        {rows.map(([label, menu]) => (
          <li key={label} className="py-4 first:pt-0 last:pb-0">
            <h3 className="flex items-baseline justify-between gap-3 text-subhead font-bold">
              {label}
              <span className="text-footnote font-medium tabular-nums text-foreground-secondary">{kcal(menu)}</span>
            </h3>
            <dl className="mt-2.5 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-footnote md:grid-cols-[5.5rem_minmax(0,1fr)_5.5rem_minmax(0,1fr)]">
              {SLOTS.map((slot) => (
                <Fragment key={slot}>
                  <dt className="text-foreground-secondary">{slot}</dt>
                  <dd>
                    <Foods foods={menu[slot]} avoid={avoid} />
                  </dd>
                </Fragment>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The plan on paper. Invisible on screen; when the browser prints, it is the
 * only thing on the page (see `.print-sheet` in index.css), which is also how
 * it is saved as a PDF.
 */
export function PlanPrintSheet({ plan, patientName, avoid }: { plan: SavedPlan; patientName: string; avoid: string[] }) {
  const notes = Array.isArray(plan.meta?.medicalNotes) ? (plan.meta.medicalNotes as string[]) : [];
  return createPortal(
    <div className="print-sheet" aria-hidden>
      <h1>{patientName}</h1>
      <p>
        {PLAN_GOALS[plan.goal] ?? "Diet plan"}, {plan.duration}. Made on{" "}
        {new Date(plan.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.
      </p>
      {avoid.length > 0 && (
        <p>
          <strong>Keep out:</strong> {avoid.join(", ")}
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th>Day</th>
            {SLOTS.map((slot) => (
              <th key={slot}>{slot}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rowsOf(plan.board, plan.mode).map(([label, menu]) => (
            <tr key={label}>
              <th>
                {label}
                <br />
                <small>{kcal(menu)}</small>
              </th>
              {SLOTS.map((slot) => (
                <td key={slot}>{menu[slot].map((food) => food.Food_Item).join(", ")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {notes.length > 0 && (
        <ul>
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <p>Prakriva. This plan supports your care and doesn't replace medical advice.</p>
    </div>,
    document.body,
  );
}
