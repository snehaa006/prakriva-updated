// Settings: language, look, reminders, who can see what, and the account.
//
// Shared by both roles. Every switch here drives something: a switch nothing
// reads is worse than none, above all a privacy one. Settings save to this
// device straight away and to the account behind that, and the page says when
// only the first of those happened.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { LanguageSelect } from "@/components/LanguageSelect";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PageHeader } from "@/components/ui/page-header";
import { Switch } from "@/components/ui/switch";
import { Tile } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useTranslation } from "@/context/I18nContext";
import { readTheme, setTheme, type ThemeChoice } from "@/lib/theme";
import { signOutUser } from "@/services/authService";
import { exportMyData } from "@/services/dataExportService";
import { loadSettings, readCachedSettings, saveSettings, type UserSettings } from "@/services/userSettingsService";

const SUPPORT = "support@prakriva.app";

/** One switch: which stored flag it drives, and how it reads. */
export interface SettingsToggle {
  key: string;
  label: string;
  description: string;
}

export interface AccountSettingsProps {
  /** Defaults for this role, from `userSettingsService`. */
  defaults: UserSettings;
  notifications?: SettingsToggle[];
  /** Who can see this account's information, in plain words. */
  privacy: React.ReactNode;
  /**
   * Whether to offer the data export. It collects a patient's own records, so a
   * doctor doesn't get one: theirs would be other people's data.
   */
  showExport?: boolean;
}

const Row = ({ title, note, children }: { title: string; note: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-3 border-t border-border py-4 first:border-0 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
    <div className="min-w-0">
      <h3 className="text-subhead font-semibold">{title}</h3>
      <p className="text-footnote text-foreground-secondary">{note}</p>
    </div>
    {children}
  </div>
);

export function AccountSettings({ defaults, notifications = [], privacy, showExport = true }: AccountSettingsProps) {
  const navigate = useNavigate();
  const { user, setUser } = useApp();
  const { t, language, setLanguage, hasDeviceChoice } = useTranslation();

  const [settings, setSettings] = useState<UserSettings>(() =>
    user ? readCachedSettings(user.id, defaults) : defaults
  );
  const [theme, setThemeChoice] = useState<ThemeChoice>(readTheme);
  const [synced, setSynced] = useState<boolean | null>(null);
  const [exporting, setExporting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const appliedStoredLanguage = useRef(false);

  // Load once per user: cache first (already in state), then the server.
  useEffect(() => {
    if (!user) return;
    let active = true;

    void loadSettings(user.id, defaults).then((result) => {
      if (!active) return;
      setSettings(result.settings);
      setSynced(result.synced);

      // The account's language applies on a device that has not chosen one
      // yet — that is what makes the choice follow you to a new phone. A
      // choice made on this device always wins, otherwise loading settings
      // would quietly undo the language the user just picked.
      if (!appliedStoredLanguage.current) {
        appliedStoredLanguage.current = true;
        if (!hasDeviceChoice && result.settings.preferences.language !== language) {
          setLanguage(result.settings.preferences.language);
        }
      }
    });

    return () => {
      active = false;
    };
    // `language`/`setLanguage` are deliberately not dependencies: this runs for
    // a user, not for every language change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Keep the stored preference in step when the language is changed from
  // anywhere — this page, the header switcher, another tab.
  useEffect(() => {
    if (!user || settings.preferences.language === language) return;
    const next: UserSettings = {
      ...settings,
      preferences: { ...settings.preferences, language },
    };
    setSettings(next);
    void saveSettings(user.id, next).then(setSynced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, user?.id]);

  const persist = (next: UserSettings) => {
    setSettings(next);
    if (!user) return;

    void saveSettings(user.id, next).then((ok) => {
      setSynced(ok);
      if (!ok) {
        toast(t("settings.savedLocal"), { description: t("settings.savedLocal.desc") });
      }
    });
  };

  const setNotification = (key: string, value: boolean) =>
    persist({ ...settings, notifications: { ...settings.notifications, [key]: value } });

  const chooseTheme = (value: ThemeChoice) => {
    setThemeChoice(value);
    setTheme(value);
  };

  const exportData = async () => {
    if (!user) return;
    setExporting(true);
    try {
      await exportMyData(user.id, user.name);
      toast.success("Your data is downloaded", { description: "It's one JSON file with everything stored about you." });
    } catch (error) {
      toast.error("The download didn't work", { description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setExporting(false);
    }
  };

  const logOut = async () => {
    setLoggingOut(true);
    await signOutUser();
    setUser(null);
    navigate("/", { replace: true });
  };

  const themes: { value: ThemeChoice; label: string }[] = [
    { value: "light", label: t("settings.theme.light") },
    { value: "dark", label: t("settings.theme.dark") },
    { value: "system", label: t("settings.theme.system") },
  ];

  return (
    <div className="page">
      <PageHeader
        title={t("settings.title")}
        description={synced === null ? t("settings.subtitle") : synced ? "Saved to your account, on every device you use." : t("settings.savedLocal")}
      />

      <div className="bento">
        <Tile tone="lilac" title={t("settings.language")} note={t("settings.language.desc")} className="col-span-2 md:col-span-3 xl:col-span-6">
          <LanguageSelect className="mt-auto" />
        </Tile>
        <Tile tone="rose" title={t("settings.appearance")} note={t("settings.appearance.desc")} className="col-span-2 md:col-span-3 xl:col-span-6">
          <div role="group" aria-label={t("settings.theme")} className="mt-auto flex flex-wrap gap-1.5">
            {themes.map(({ value, label }) => (
              <Chip key={value} on={theme === value} className={theme === value ? undefined : "bg-background/70"} onClick={() => chooseTheme(value)}>
                {label}
              </Chip>
            ))}
          </div>
        </Tile>

        {notifications.length > 0 && (
          <Tile title={t("settings.notifications")} note="While Prakriva is open in your browser" className="col-span-2 md:col-span-6 xl:col-span-7">
            <div className="pt-1">
              {notifications.map((item) => (
                <label key={item.key} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 border-t border-border py-4 first:border-0 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <span className="block text-subhead font-semibold">{item.label}</span>
                    <span className="block text-footnote text-foreground-secondary">{item.description}</span>
                  </span>
                  <Switch aria-label={item.label} checked={Boolean(settings.notifications[item.key])} onCheckedChange={(value) => setNotification(item.key, value)} />
                </label>
              ))}
            </div>
          </Tile>
        )}
        <Tile tone="leaf" title="Who can see what" className="col-span-2 md:col-span-6 xl:col-span-5">
          {privacy}
        </Tile>

        <Tile title={t("settings.account")} className={notifications.length > 0 ? "col-span-2 md:col-span-6 xl:col-span-12" : "col-span-2 md:col-span-6 xl:col-span-7"}>
          <div className="pt-1">
            {showExport && (
              <Row title={t("settings.export")} note={t("settings.export.desc")}>
                <Button variant="outline" className="shrink-0" disabled={exporting} onClick={() => void exportData()}>
                  {exporting && <Loader2 className="animate-spin" />}
                  Download
                </Button>
              </Row>
            )}
            <Row title={t("settings.logout")} note={t("settings.logout.desc")}>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="shrink-0" disabled={loggingOut}>
                    {loggingOut && <Loader2 className="animate-spin" />}
                    {t("settings.logout")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("settings.logout.confirm")}</AlertDialogTitle>
                    <AlertDialogDescription>{t("settings.logout.confirmDesc")}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("action.cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void logOut()}>{t("settings.logout")}</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </Row>
            <Row title={t("settings.delete")} note={t("settings.delete.desc")}>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="shrink-0 text-destructive hover:text-destructive">
                    {t("settings.delete")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Deleting is done by email</AlertDialogTitle>
                    <AlertDialogDescription>
                      It also deletes your health records, so a person checks each request. Write to {SUPPORT} from {user?.email ?? "the address you signed up with"}.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep my account</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        window.location.href = `mailto:${SUPPORT}?subject=${encodeURIComponent("Delete my Prakriva account")}`;
                      }}
                    >
                      Write the email
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </Row>
          </div>
        </Tile>
      </div>
    </div>
  );
}

export default AccountSettings;
