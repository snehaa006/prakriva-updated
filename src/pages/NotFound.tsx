import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { KolamLine } from "@/components/ui/kolam-line";
import { ON_PHOTO, PagePhoto } from "@/components/ui/page-header";

const NotFound = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", pathname);
  }, [pathname]);

  return (
    <main className="grid min-h-screen bg-background p-3 sm:p-5">
      <div className="relative isolate grid place-items-center overflow-hidden rounded-[2rem] px-5 py-12 text-center text-white lg:rounded-[2.5rem]">
        <PagePhoto photo="lavender" />
        <div>
          <KolamLine tone="photo" share={0.35} className="mx-auto w-full max-w-[18rem]" />
          <h1 className="mt-8 text-page">The line stops here</h1>
          <p className="mx-auto mt-2 max-w-[36ch] text-body text-white/90">There's no page at this address. It may have moved, or the link has a typo.</p>
          <Button asChild size="lg" className={`mt-7 ${ON_PHOTO.solid}`}>
            <Link to="/">Back to Prakriva</Link>
          </Button>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
