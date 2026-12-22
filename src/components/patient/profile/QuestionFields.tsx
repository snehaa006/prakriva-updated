import { useId } from "react";

import { Chip, ChipGroup } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { todayIso } from "@/lib/lifestyleLog";
import { list, toggle, type Answers, type ProfileQuestion } from "@/lib/profileQuestions";

/** The fields for a set of profile questions, in the questionnaire and when editing. */
export function QuestionFields({
  questions,
  answers,
  onChange,
}: {
  questions: ProfileQuestion[];
  answers: Answers;
  onChange: (patch: Answers) => void;
}) {
  const id = useId();
  return (
    <>
      {questions.map((q) => {
        const field = `${id}-${q.key}`;
        const value = String(answers[q.key] ?? "");

        if (q.kind === "one")
          return (
            <ChipGroup key={q.key} label={q.label} note={q.note}>
              {q.options.map((option) => (
                <Chip key={option.value} on={value === option.value} onClick={() => onChange({ [q.key]: value === option.value && !q.required ? "" : option.value })}>
                  {option.label}
                </Chip>
              ))}
            </ChipGroup>
          );

        if (q.kind === "many") {
          const chosen = list(answers[q.key]);
          // Anything stored that isn't on the list still shows, so it can be removed.
          const extra = chosen.filter((v) => !q.options.some((o) => o.value === v)).map((v) => ({ value: v, label: v }));
          return (
            <div key={q.key} className="space-y-2">
              <ChipGroup label={q.label} note={q.note}>
                {[...q.options, ...extra].map((option) => (
                  <Chip key={option.value} on={chosen.includes(option.value)} onClick={() => onChange({ [q.key]: toggle(chosen, option.value) })}>
                    {option.label}
                  </Chip>
                ))}
              </ChipGroup>
              {q.otherKey && (
                <Input
                  value={String(answers[q.otherKey] ?? "")}
                  onChange={(e) => onChange({ [q.otherKey as string]: e.target.value })}
                  aria-label={`${q.label}: other`}
                  placeholder={q.otherPlaceholder}
                />
              )}
            </div>
          );
        }

        return (
          <div key={q.key} className="space-y-2">
            <Label htmlFor={field}>{q.label}</Label>
            {q.note && <p className="text-caption1 text-foreground-secondary">{q.note}</p>}
            {q.kind === "longtext" ? (
              <Textarea id={field} rows={3} maxLength={1000} value={value} placeholder={q.placeholder} onChange={(e) => onChange({ [q.key]: e.target.value })} />
            ) : q.kind === "number" ? (
              <div className="relative max-w-40">
                <Input id={field} type="number" inputMode="numeric" min={q.min} max={q.max} value={value} className="pr-12" onChange={(e) => onChange({ [q.key]: e.target.value })} />
                <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-footnote text-foreground-secondary">
                  {q.unit}
                </span>
              </div>
            ) : (
              <Input
                id={field}
                type={q.kind}
                max={q.kind === "date" && q.when === "past" ? todayIso() : undefined}
                value={value}
                placeholder={q.placeholder}
                autoComplete={q.key === "name" ? "name" : q.key === "dob" ? "bday" : undefined}
                className={q.kind === "date" ? "max-w-60" : undefined}
                onChange={(e) => onChange({ [q.key]: e.target.value })}
              />
            )}
          </div>
        );
      })}
    </>
  );
}
