import { Link } from "react-router-dom";

import { AccountSettings } from "@/components/settings/AccountSettings";
import { DOCTOR_DEFAULTS } from "@/services/userSettingsService";

/**
 * The shared settings screen for a doctor. There is no data export here: a
 * doctor's records are their patients', and that needs the patient's say-so.
 */
export default function DoctorSettings() {
  return (
    <AccountSettings
      defaults={DOCTOR_DEFAULTS}
      showExport={false}
      privacy={
        <>
          <p className="text-subhead">
            Once your licence is checked, patients can find your name, clinic, fee and languages in the directory. Your licence number
            stays private.
          </p>
          <Link to="/doctor/profile" className="mt-auto inline-flex min-h-11 items-center text-subhead font-semibold underline underline-offset-4">
            See what patients see
          </Link>
        </>
      }
    />
  );
}
