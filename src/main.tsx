import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { initTheme } from "@/lib/theme";
import "./index.css";

// Before the first render, so a dark-mode user never sees a white flash.
initTheme();

// A tab left open across a release asks for page files that are gone. One reload
// picks up the new ones; the note stops it going round if they are still missing.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("reloaded-at") ?? 0);
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem("reloaded-at", String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);
