import { ReminderAlerts } from "@/components/patient/ReminderAlerts";
import { useApp } from "@/context/AppContext";
import { DietPlanProvider } from "@/context/DietPlanContext";
import { describeHealthTracks } from "@/lib/healthTrack";
import { AppShell } from "./AppShell";
import { PATIENT_NAVIGATION } from "./navigation";

const PatientLayout = () => {
  const { healthTracks } = useApp();

  return (
    // The plans and today's meals live above the outlet, so moving between
    // Today and My plan doesn't refetch them, and following a different plan
    // on one is already reflected on the other.
    <DietPlanProvider>
      <ReminderAlerts />
      <AppShell
        navigation={PATIENT_NAVIGATION}
        chatMode="patient"
        caption={healthTracks ? describeHealthTracks(healthTracks) : "Patient"}
      />
    </DietPlanProvider>
  );
};

export default PatientLayout;
