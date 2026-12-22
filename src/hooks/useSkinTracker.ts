// Skin check-ins: loading them with their private photos, saving a new one, and
// what the series adds up to.

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import { analyseAcne, buildAcneGuidance, type AcneEntry, type AcneRegion, type AcneSeverity } from "@/lib/acneGuidance";
import {
  SkinTrackerUnavailableError,
  deleteAcneEntry,
  fetchAcneEntries,
  saveAcneEntry,
  signAcnePhoto,
  uploadAcnePhoto,
} from "@/services/acneLogService";
import { AnalysisUnavailableError, assessAcnePhoto, isAnalysisEnabled } from "@/services/analysisService";

export interface SkinDraft {
  date: string;
  severity: AcneSeverity;
  regions: AcneRegion[];
  notes: string;
  photo: File | null;
}

export function useSkinTracker() {
  const patientId = useAuthUserId();
  const [entries, setEntries] = useState<AcneEntry[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [canReadPhotos, setCanReadPhotos] = useState(false);

  useEffect(() => {
    let cancelled = false;
    isAnalysisEnabled().then((enabled) => !cancelled && setCanReadPhotos(enabled));
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (id: string) => {
    try {
      const loaded = await fetchAcneEntries(id);
      setEntries(loaded);
      setUnavailable(null);
      // Signed URLs, because the bucket is private. One that fails shows as a
      // check-in without its photo rather than taking the list down.
      const signed = await Promise.all(
        loaded.filter((e) => e.photoPath).map(async (e) => [e.id, await signAcnePhoto(e.photoPath as string)] as const),
      );
      setPhotoUrls(Object.fromEntries(signed.filter(([, url]) => url) as [string, string][]));
    } catch (error) {
      if (error instanceof SkinTrackerUnavailableError) setUnavailable(error.message);
      else console.error("Error loading skin check-ins:", error);
    }
  }, []);

  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    load(patientId).finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [patientId, load]);

  const analysis = useMemo(() => analyseAcne(entries), [entries]);
  const guidance = useMemo(() => buildAcneGuidance(analysis), [analysis]);

  /** Resolves true when the check-in is stored. */
  const save = async ({ photo, ...draft }: SkinDraft): Promise<boolean> => {
    if (!patientId) return false;
    try {
      let photoPath: string | null = null;
      let aiSeverity: AcneSeverity | null = null;
      let aiObservations: string | null = null;
      if (photo) {
        // Read before uploading: if the reader is down the check-in is still
        // worth keeping, so a failure here only costs the second opinion.
        if (canReadPhotos) {
          try {
            const read = await assessAcnePhoto(photo);
            aiSeverity = read.severity;
            aiObservations = read.observations || null;
          } catch (error) {
            if (!(error instanceof AnalysisUnavailableError)) console.error("Photo assessment failed:", error);
            toast.info("We couldn't read the photo just now, so it's saved without our notes.");
          }
        }
        photoPath = await uploadAcnePhoto(patientId, photo);
      }
      await saveAcneEntry({ patientId, ...draft, notes: draft.notes.trim(), photoPath, aiSeverity, aiObservations });
      await load(patientId);
      toast.success("Skin check-in saved");
      return true;
    } catch (error) {
      if (error instanceof SkinTrackerUnavailableError) {
        setUnavailable(error.message);
        toast.error("Skin tracking isn't set up in this project yet.");
      } else {
        console.error("Error saving skin check-in:", error);
        toast.error(error instanceof Error ? error.message : "Could not save your check-in.");
      }
      return false;
    }
  };

  const remove = async (entry: AcneEntry) => {
    if (!patientId) return;
    try {
      await deleteAcneEntry(patientId, entry);
      await load(patientId);
      toast.success("Check-in removed");
    } catch (error) {
      console.error("Error deleting skin check-in:", error);
      toast.error("Could not remove that check-in.");
    }
  };

  return { entries, photoUrls, isLoading, unavailable, canReadPhotos, analysis, guidance, save, remove };
}
