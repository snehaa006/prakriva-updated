// One patient's record, as a doctor reads it before a visit.
//
// What could change a decision comes first: allergies, conditions, medicine.
// Then daily life, then constitution. Anything not filled in is
// named once at the end instead of filling the page with "Not specified".

import * as React from "react";
import { Mail, MapPin, Phone } from "@/components/ui/icons";

import { PersonMark } from "@/components/doctor/PersonMark";
import { GENERAL_TRACK_LABEL, HEALTH_TRACK_LABELS } from "@/lib/healthTrack";
import { describeLifeStage } from "@/lib/lifeStage";
import { ageFromDob, gestationalWeekFromDueDate } from "@/services/diseaseDetectionService";
import type { PracticeRequest } from "@/services/practiceService";

const sentence = (value: string) =>
  value.replace(/[_]/g, " ").replace(/^./, (first) => first.toUpperCase());

const list = (values?: string[] | string | null): string[] =>
  (Array.isArray(values) ? values : values ? [values] : []).map((v) => sentence(String(v))).filter(Boolean);

function Chips({ title, values, tone }: { title: string; values: string[]; tone: string }) {
  return (
    <section>
      <h3 className="text-footnote text-foreground-secondary">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {values.map((value) => (
          <li key={value} className={`rounded-full px-3 py-1.5 text-footnote font-semibold text-foreground ${tone}`}>
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Reading({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end border-t-2 border-foreground/10 pt-2.5">
      <dt className="mt-0.5 text-footnote text-foreground-secondary">{label}</dt>
      <dd className="truncate text-title2 tabular-nums">{value}</dd>
    </div>
  );
}

export function PatientRecord({ request, actions }: { request: PracticeRequest; actions?: React.ReactNode }) {
  const { record, tracks } = request;
  const a = record.assessmentData ?? {};
  const age = ageFromDob(a.dob) ?? record.age ?? null;
  const week = tracks.includes("pregnancy") ? gestationalWeekFromDueDate(a.dueDate) : null;

  const readings: [string, React.ReactNode][] = [];
  if (age !== null) readings.push(["Age", age]);
  if (week) readings.push(["Weeks pregnant", week]);
  if (a.primaryDosha) readings.push(["Dosha", sentence(a.primaryDosha)]);
  if (a.weightKg) readings.push(["Weight", `${a.weightKg} kg`]);
  if (a.heightCm) readings.push(["Height", `${a.heightCm} cm`]);
  if (record.bloodGroup) readings.push(["Blood group", record.bloodGroup]);
  if (a.energyLevels) readings.push(["Energy", `${a.energyLevels} / 5`]);
  if (a.stressLevels) readings.push(["Stress", `${a.stressLevels} / 5`]);
  if (a.sleepDuration) readings.push(["Sleep", /^\d+(\.\d+)?$/.test(String(a.sleepDuration)) ? `${a.sleepDuration}h` : a.sleepDuration]);
  if (a.waterIntake) readings.push(["Water a day", `${a.waterIntake} L`]);

  const chips: [string, string[], string][] = [
    ["Allergies", list(record.allergies), "bg-tile-marigold"],
    ["Conditions", list(a.currentConditions?.length ? a.currentConditions : record.medicalHistory), "bg-secondary"],
    ["Medicine", list(record.currentMedications?.length ? record.currentMedications : a.medications), "bg-secondary"],
    ["Digestion", list(a.digestionIssues), "bg-secondary"],
    ["In the family", list(a.familyHistory), "bg-secondary"],
    ["Goals", list(a.healthGoals), "bg-secondary"],
    ["Cravings", list(a.cravings), "bg-secondary"],
  ];

  const facts: [string, string | undefined][] = [
    ["Diet", a.dietaryPreferences],
    ["Daily routine", a.dailyRoutine],
    ["Activity", a.physicalActivity],
    ["Body frame", a.bodyFrame],
    ["Skin", a.skinType],
    ["Hair", a.hairType],
    ["Appetite", a.appetitePattern],
    ["Favourite weather", a.weatherPreference],
    ["Temperament", a.personalityTraits?.length ? a.personalityTraits.join(", ") : undefined],
    ["Emergency contact", record.emergencyContact],
  ];

  const missing = [
    ...chips.filter(([, values]) => values.length === 0).map(([title]) => title),
    ...facts.filter(([, value]) => !value).map(([title]) => title),
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start gap-4">
        <PersonMark name={request.patientName} tracks={tracks} size="lg" />
        <div className="min-w-0 flex-1 basis-52">
          <h2 className="text-title1 text-foreground">{request.patientName}</h2>
          <p className="mt-0.5 text-footnote text-foreground-secondary">
            {tracks.includes("pregnancy")
              ? describeLifeStage("pregnancy", a.pregnancyTrimester)
              : tracks.length
                ? HEALTH_TRACK_LABELS[tracks[0]]
                : GENERAL_TRACK_LABEL}
            {tracks.length > 1 && `, ${HEALTH_TRACK_LABELS.pcos}`}
            {request.patientCode && `. Patient ID ${request.patientCode}`}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-footnote text-foreground-secondary">
            {request.patientEmail && (
              <li>
                <a className="flex items-center gap-1.5 hover:text-foreground" href={`mailto:${request.patientEmail}`}>
                  <Mail className="h-4 w-4" /> <span className="break-all">{request.patientEmail}</span>
                </a>
              </li>
            )}
            {request.patientPhone && (
              <li>
                <a className="flex items-center gap-1.5 hover:text-foreground" href={`tel:${request.patientPhone}`}>
                  <Phone className="h-4 w-4" /> {request.patientPhone}
                </a>
              </li>
            )}
            {record.address && (
              <li className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {record.address}
              </li>
            )}
          </ul>
        </div>
      </header>

      {actions}

      {readings.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-4">
          {readings.map(([label, value]) => (
            <Reading key={label} label={label} value={value} />
          ))}
        </dl>
      )}

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {chips
          .filter(([, values]) => values.length > 0)
          .map(([title, values, tone]) => (
            <Chips key={title} title={title} values={values} tone={tone} />
          ))}
      </div>

      {facts.some(([, value]) => value) && (
        <dl className="grid gap-x-8 gap-y-3 border-t border-border pt-5 sm:grid-cols-2">
          {facts
            .filter(([, value]) => value)
            .map(([title, value]) => (
              <div key={title} className="flex items-baseline justify-between gap-4">
                <dt className="text-footnote text-foreground-secondary">{title}</dt>
                <dd className="text-right text-subhead font-semibold text-foreground">{sentence(String(value))}</dd>
              </div>
            ))}
        </dl>
      )}

      {a.additionalNotes && (
        <section className="border-t border-border pt-5">
          <h3 className="text-footnote text-foreground-secondary">In their own words</h3>
          <p className="mt-1.5 max-w-prose text-subhead text-foreground">{a.additionalNotes}</p>
        </section>
      )}

      {missing.length > 0 && (
        <p className="border-t border-border pt-5 text-footnote text-foreground-secondary">
          Not filled in yet: {missing.join(", ").toLowerCase()}.
        </p>
      )}
    </div>
  );
}
