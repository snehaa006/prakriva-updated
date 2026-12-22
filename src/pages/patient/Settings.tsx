import { Link } from "react-router-dom";

import { AccountSettings } from "@/components/settings/AccountSettings";
import { useTranslation } from "@/context/I18nContext";
import { PATIENT_DEFAULTS } from "@/services/userSettingsService";

/** The shared settings screen, with a patient's reminders and privacy. */
export default function Settings() {
  const { t } = useTranslation();
  return (
    <AccountSettings
      defaults={PATIENT_DEFAULTS}
      notifications={[
        { key: "mealReminders", label: t("settings.notif.meal"), description: t("settings.notif.meal.desc") },
        { key: "medicineReminders", label: t("settings.notif.medicine"), description: t("settings.notif.medicine.desc") },
        { key: "appointmentReminders", label: t("settings.notif.appointment"), description: t("settings.notif.appointment.desc") },
      ]}
      privacy={
        <>
          <p className="text-subhead">
            Your records are yours alone until you ask a doctor for a consultation. That doctor can then see your profile, plan and
            health checks.
          </p>
          <p className="text-subhead">People in your circles see the name you chose there and what you write, and nothing else.</p>
          <Link to="/patient/consult-doctor" className="mt-auto inline-flex min-h-11 items-center text-subhead font-semibold underline underline-offset-4">
            See your doctors
          </Link>
        </>
      }
    />
  );
}
