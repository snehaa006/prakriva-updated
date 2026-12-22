import { useApp } from "@/context/AppContext";
import { usePracticeRequests } from "@/hooks/usePractice";
import { AppShell } from "./AppShell";
import { DOCTOR_NAVIGATION } from "./navigation";

const DoctorLayout = () => {
  const { doctor } = useApp();
  // The same cached list the pages use, so the count drops the moment a
  // request is answered.
  const { requests } = usePracticeRequests();

  return (
    <AppShell
      navigation={DOCTOR_NAVIGATION}
      chatMode="doctor"
      caption={doctor?.specialization || "Ayurvedic practitioner"}
      counts={{ requests: requests.filter((r) => r.status === "pending").length }}
    />
  );
};

export default DoctorLayout;
