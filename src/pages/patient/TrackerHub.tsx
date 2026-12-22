import { Navigate, useSearchParams } from "react-router-dom";

import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApp } from "@/context/AppContext";
import { showsCycleTracking } from "@/lib/healthTrack";
import PeriodTracker from "./PeriodTracker";
import SkinTracker from "./SkinTracker";

/**
 * Cycle and skin, together, because for PCOS they are one routine and each is
 * read in the light of the other. The open tab lives in the URL (`?tab=skin`),
 * so either can be linked to. People on other tracks have nothing here and go
 * to their daily tracker instead of an empty page.
 */
const TrackerHub = () => {
  const { healthTracks } = useApp();
  const [params, setParams] = useSearchParams();

  // Still resolving: wait, rather than bounce someone who does belong here.
  if (healthTracks === null) return null;
  if (!showsCycleTracking(healthTracks)) return <Navigate to="/patient/lifestyle-tracker" replace />;

  return (
    <div className="page">
      <Tabs
        value={params.get("tab") === "skin" ? "skin" : "cycle"}
        onValueChange={(tab) => setParams(tab === "skin" ? { tab } : {}, { replace: true })}
      >
        <PageHeader
          title="Cycle and skin"
          className="md:items-center"
          actions={
            <TabsList className="flex w-full md:inline-flex md:w-auto">
              <TabsTrigger value="cycle" className="flex-1 px-6">
                Cycle
              </TabsTrigger>
              <TabsTrigger value="skin" className="flex-1 px-6">
                Skin
              </TabsTrigger>
            </TabsList>
          }
        />
        <TabsContent value="cycle">
          <PeriodTracker />
        </TabsContent>
        <TabsContent value="skin">
          <SkinTracker />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TrackerHub;
