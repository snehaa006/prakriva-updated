// The doctor's own profile: what patients read before they ask for a
// consultation, and the credentials the team checked.
//
// Everything here is the real `doctors` row. Credentials can't be edited from
// the browser (see supabase/doctor_verification.sql), so they are shown apart
// from the parts that can.

import { useState } from "react";
import { Clock, IndianRupee, Loader2, MapPin, Pencil, Phone, ShieldCheck, Star } from "@/components/ui/icons";
import { toast } from "sonner";

import { ProfilePhoto } from "@/components/ProfilePhoto";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ON_PHOTO } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Textarea } from "@/components/ui/textarea";
import { Tile } from "@/components/ui/tile";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { MODE_LABELS, toMode, type AppointmentMode } from "@/lib/appointments";
import { cn } from "@/lib/utils";
import { fetchDoctorById, updateDoctorProfile, type Doctor, type DoctorProfileEdit } from "@/services/doctorService";

const toEdit = (doctor: Doctor): DoctorProfileEdit => ({
  bio: doctor.bio ?? "",
  clinicName: doctor.clinicName ?? "",
  clinicAddress: doctor.clinicAddress ?? "",
  phoneNumber: doctor.phoneNumber ?? "",
  workingHours: doctor.workingHours ?? "",
  consultationFee: doctor.consultationFee ?? "",
  languages: doctor.languages,
  consultationModes: [...new Set(doctor.consultationModes.map(toMode))],
});

function EditProfile({ doctor, onClose, onSaved }: { doctor: Doctor; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [draft, setDraft] = useState(() => toEdit(doctor));
  const [languages, setLanguages] = useState(() => doctor.languages.join(", "));
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<DoctorProfileEdit>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (draft.consultationModes.length === 0) {
      toast.error("Choose at least one way to meet.");
      return;
    }
    setSaving(true);
    try {
      await updateDoctorProfile(doctor.id, {
        ...draft,
        languages: languages.split(",").map((l) => l.trim()).filter(Boolean),
      });
      await onSaved();
      toast.success("Profile saved. Patients see the new version now.");
      onClose();
    } catch {
      toast.error("Your changes didn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const field = (id: keyof DoctorProfileEdit, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-2">
      <Label htmlFor={`doctor-${id}`}>{label}</Label>
      <Input
        id={`doctor-${id}`}
        value={draft[id] as string}
        onChange={(event) => set({ [id]: event.target.value })}
        {...props}
      />
    </div>
  );

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="mb-5 text-left">
          <DialogTitle className="text-title1">Edit your profile</DialogTitle>
          <DialogDescription>This is what patients read before they ask for a consultation.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="doctor-bio">About you</Label>
            <Textarea
              id="doctor-bio"
              rows={4}
              maxLength={600}
              value={draft.bio}
              onChange={(event) => set({ bio: event.target.value })}
              placeholder="Who you treat, and how you work"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("clinicName", "Clinic")}
            {field("phoneNumber", "Clinic phone", { type: "tel" })}
          </div>
          {field("clinicAddress", "Address")}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("workingHours", "Hours", { placeholder: "Mon to Sat, 10 AM to 6 PM" })}
            {field("consultationFee", "Fee in rupees", { inputMode: "numeric" })}
          </div>
          <div className="space-y-2">
            <Label htmlFor="doctor-languages">Languages, separated by commas</Label>
            <Input id="doctor-languages" value={languages} onChange={(event) => setLanguages(event.target.value)} />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">How you meet patients</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(MODE_LABELS) as AppointmentMode[]).map((mode) => {
                const on = draft.consultationModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      set({
                        consultationModes: on
                          ? draft.consultationModes.filter((m) => m !== mode)
                          : [...draft.consultationModes, mode],
                      })
                    }
                    className={cn(
                      "min-h-11 rounded-full px-4 text-footnote font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      on ? "bg-night text-night-foreground" : "bg-secondary",
                    )}
                  >
                    {MODE_LABELS[mode]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />} Save profile
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const Detail = ({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value?: string }) => (
  <li className="flex gap-3.5">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary">
      <Icon aria-hidden className="h-5 w-5" />
    </span>
    <span className="min-w-0">
      <span className="block text-footnote text-foreground-secondary">{label}</span>
      <span className="block text-subhead font-semibold">{value || "Not added yet"}</span>
    </span>
  </li>
);

const DoctorProfile = () => {
  const doctorId = useAuthUserId();
  const [editing, setEditing] = useState(false);
  const { data: doctor, error, isFirstLoad, refresh } = useCachedPageData(
    ["doctor-own-profile", doctorId],
    () => fetchDoctorById(doctorId as string),
    { enabled: !!doctorId },
  );

  if (isFirstLoad) return <LoadingState label="Loading your profile" />;
  if (!doctor) {
    return (
      <div className="page">
        <div className="rounded-3xl bg-card">
          <EmptyState
            title="Your profile didn't load"
            description={error ? "Check your connection and try again." : "We couldn't find a doctor profile for this account."}
            action={<Button onClick={() => void refresh()}>Try again</Button>}
          />
        </div>
      </div>
    );
  }

  const verified = doctor.verificationStatus === "verified" && doctor.licenseVerified;
  const credentials: [string, string | undefined][] = [
    ["Licence number", doctor.licenseNumber],
    ["Certification", doctor.ayurvedicCertification],
    ["Education", doctor.education.join(", ") || undefined],
  ];

  return (
    <div className="page">
      <section className="relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7">
        <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: "url('/photos/garden.webp')" }} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/85 via-night/45 to-night/30" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <ProfilePhoto name={doctor.name.replace(/^dr\.?\s+/i, "")} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="font-airy text-display-sm">{doctor.name}</h1>
            <p className="mt-1.5 text-subhead text-white/90">{doctor.ayurvedicSpecialization.join(", ") || "Ayurvedic practitioner"}</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-footnote font-semibold">
              <ShieldCheck aria-hidden className="h-4 w-4" />
              {verified ? "Licence verified" : "Licence being checked. Patients can't see you yet."}
            </p>
          </div>
          <Button className={ON_PHOTO.solid} onClick={() => setEditing(true)}>
            <Pencil /> Edit profile
          </Button>
        </div>
      </section>

      <div className="bento">
        <Tile className="col-span-full">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {[
              ["Rating", doctor.totalReviews > 0 ? doctor.rating.toFixed(1) : "New", doctor.totalReviews > 0 ? `from ${doctor.totalReviews} reviews` : "no reviews yet"],
              ["Consultations", doctor.totalConsultations.toLocaleString("en-IN"), "since you joined"],
              ["Experience", doctor.yearsOfExperience, "years in practice"],
              ["Fee", doctor.consultationFee ? `₹${doctor.consultationFee}` : "Not set", "a consultation"],
            ].map(([label, value, more]) => (
              <div key={label} className="border-foreground/10 lg:border-l-2 lg:pl-7 lg:first:border-l-0 lg:first:pl-0">
                <dt className="text-headline">{label}</dt>
                <dd className="mt-6 text-figure tabular-nums">{value}</dd>
                <dd className="mt-1.5 text-footnote text-foreground-secondary">{more}</dd>
              </div>
            ))}
          </dl>
        </Tile>

        <Tile title="About you" className="col-span-full xl:col-span-7">
          <p className="max-w-prose text-title3 font-medium">
            {doctor.bio || "Tell patients who you treat and how you work. Profiles with a few sentences get more requests."}
          </p>
          {!doctor.bio && (
            <Button variant="secondary" className="self-start" onClick={() => setEditing(true)}>
              Write it
            </Button>
          )}
          <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {[...doctor.languages, ...new Set(doctor.consultationModes.map((m) => MODE_LABELS[toMode(m)]))].map((item) => (
              <span key={item} className="rounded-full bg-secondary px-3.5 py-2 text-footnote font-semibold">
                {item}
              </span>
            ))}
          </div>
        </Tile>

        <Tile title="Your clinic" className="col-span-full xl:col-span-5">
          <ul className="space-y-4">
            <Detail icon={MapPin} label={doctor.clinicName || "Clinic"} value={doctor.clinicAddress} />
            <Detail icon={Clock} label="Hours" value={doctor.workingHours} />
            <Detail icon={Phone} label="Phone" value={doctor.phoneNumber} />
            <Detail icon={IndianRupee} label="Consultation fee" value={doctor.consultationFee && `₹${doctor.consultationFee}`} />
          </ul>
        </Tile>

        <Tile
          tone="night"
          title="Credentials"
          note="Checked by the Prakriva team. Write to support to change them."
          aside={verified && <Star aria-hidden className="h-5 w-5 fill-marigold text-marigold" />}
          className="col-span-full"
        >
          <dl className="grid gap-5 sm:grid-cols-3">
            {credentials.map(([label, value]) => (
              <div key={label}>
                <dt className="text-footnote text-night-muted">{label}</dt>
                <dd className="mt-0.5 text-title3">{value || "Not on file"}</dd>
              </div>
            ))}
          </dl>
        </Tile>
      </div>

      {editing && <EditProfile doctor={doctor} onClose={() => setEditing(false)} onSaved={refresh} />}
    </div>
  );
};

export default DoctorProfile;
