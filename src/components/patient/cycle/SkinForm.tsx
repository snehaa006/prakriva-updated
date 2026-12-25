import { useEffect, useRef, useState } from "react";
import { Camera, ImageUp, X } from "@/components/ui/icons";

import { FaceMap } from "@/components/patient/cycle/FaceMap";
import { Button } from "@/components/ui/button";
import { Chip, ChipGroup } from "@/components/ui/chip";
import { FormDialog } from "@/components/ui/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SkinDraft } from "@/hooks/useSkinTracker";
import { ACNE_REGIONS, ACNE_SEVERITIES, ACNE_SEVERITY_LABELS, type AcneRegion } from "@/lib/acneGuidance";
import { todayIso } from "@/lib/lifestyleLog";

/** A skin check-in: how it looks, where, and a photo to compare against later. */
export function SkinForm({
  readsPhotos,
  onSave,
  onClose,
}: {
  readsPhotos: boolean;
  onSave: (draft: SkinDraft) => Promise<boolean>;
  onClose: () => void;
}) {
  const today = todayIso();
  const [draft, setDraft] = useState<SkinDraft>({ date: today, severity: "mild", regions: [], notes: "", photo: null });
  const [preview, setPreview] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<SkinDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const toggle = (region: AcneRegion) =>
    set({ regions: draft.regions.includes(region) ? draft.regions.filter((r) => r !== region) : [...draft.regions, region] });

  // Revoked when it changes, or every retake leaks a blob.
  useEffect(() => {
    if (!draft.photo) return setPreview(null);
    const url = URL.createObjectURL(draft.photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draft.photo]);

  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    set({ photo: event.target.files?.[0] ?? null });
    event.target.value = "";
  };

  return (
    <FormDialog
      title="Skin check-in"
      description="Every couple of weeks is enough to see a change."
      submitLabel="Save check-in"
      ready={draft.date !== ""}
      onSubmit={() => onSave(draft)}
      onClose={onClose}
    >
      <ChipGroup label="How is it today?">
        {ACNE_SEVERITIES.map((level) => (
          <Chip key={level} on={draft.severity === level} onClick={() => set({ severity: level })}>
            {ACNE_SEVERITY_LABELS[level]}
          </Chip>
        ))}
      </ChipGroup>
      <div className="flex items-center gap-4">
        <FaceMap marked={draft.regions} onToggle={toggle} className="w-28 shrink-0 text-night sm:w-40" />
        <ChipGroup label="Where?" note="Tap the face or the names.">
          {ACNE_REGIONS.map(({ value, label }) => (
            <Chip key={value} on={draft.regions.includes(value)} onClick={() => toggle(value)}>
              {label}
            </Chip>
          ))}
        </ChipGroup>
      </div>
      <div>
        <p className="text-sm font-medium">Photo (optional)</p>
        <p className="mt-0.5 text-caption1 text-foreground-secondary">Same light, no makeup. Only you and your doctor can see it.</p>
        <input ref={files} type="file" accept="image/*" className="hidden" onChange={pick} />
        {/* `capture` opens the camera on a phone; a computer shows the file picker. */}
        <input ref={camera} type="file" accept="image/*" capture="user" className="hidden" onChange={pick} />
        {preview ? (
          <div className="relative mt-2 w-fit">
            <img src={preview} alt="The photo you're about to save" className="max-h-52 rounded-2xl object-contain" />
            <Button type="button" size="icon" variant="secondary" aria-label="Remove the photo" className="absolute right-2 top-2" onClick={() => set({ photo: null })}>
              <X />
            </Button>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => camera.current?.click()}>
              <Camera /> Take a photo
            </Button>
            <Button type="button" variant="outline" onClick={() => files.current?.click()}>
              <ImageUp /> Choose one
            </Button>
          </div>
        )}
        {preview && readsPhotos && (
          <p className="mt-2 text-caption1 text-foreground-secondary">
            Our assistant will note what it sees too. Your own rating is the one your suggestions use.
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor="skin-date">Date</Label>
          <Input id="skin-date" type="date" max={today} value={draft.date} onChange={(e) => set({ date: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="skin-notes">Notes (optional)</Label>
          <Textarea id="skin-notes" rows={1} value={draft.notes} placeholder="New product, a stressful week" onChange={(e) => set({ notes: e.target.value })} />
        </div>
      </div>
    </FormDialog>
  );
}
