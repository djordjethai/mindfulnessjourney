"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useState, useRef } from "react";

const id = process.env.NEXT_PUBLIC_GA_ID;
type AnalyticsWindow = Window & { dataLayer?: IArguments[]; gtag?: (...args: unknown[]) => void };
const key = "analytics-consent";

function clearAnalyticsCookies(): void {
  const domains = location.hostname.split(".");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (name !== "_ga" && name !== "_ga_" + id?.slice(2)) continue;
    const expiry = name + "=; Max-Age=0; Path=/";
    document.cookie = expiry;
    for (let i = 0; i < domains.length - 1; i++) {
      document.cookie = expiry + "; Domain=" + domains.slice(i).join(".");
    }
  }
}

export function AnalyticsConsent(): React.JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);

  const started = useRef(false);

  function applyChoice(choice: string | null): void {
    setOpen(choice !== "yes" && choice !== "no");
    if (choice === "yes") {
      const host = window as AnalyticsWindow;
      if (!host.gtag) {
        const queue = host.dataLayer ??= [];
        host.gtag = function () { queue.push(arguments); };
        host.gtag("consent", "default", {
          analytics_storage: "granted",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        host.gtag("js", new Date());
        host.gtag("config", id, {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
      }
      started.current = true;
      setEnabled(true);
    } else if (started.current) {
      Object.assign(window, { ["ga-disable-" + id]: true });
      clearAnalyticsCookies();
      location.reload();
    }
  }

  useEffect(() => {
    if (!id) return;
    try { applyChoice(localStorage.getItem(key)); }
    catch { setOpen(true); }
    function onStorage(event: StorageEvent): void {
      if (!event.key || event.key === key) applyChoice(event.newValue);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function choose(accept: boolean): void {
    const choice = accept ? "yes" : "no";
    try { localStorage.setItem(key, choice); }
    catch { /* Apply the choice for this page only. */ }
    applyChoice(choice);
  }

  if (!id) return null;
  return (
    <>
      <button className="cookie-settings" type="button" onClick={() => setOpen(true)}>Cookie settings</button>
      {open && (
        <aside className="cookie-panel" aria-label="Analytics cookies">
          <p>May I use Google Analytics cookies to see which pages people visit? You can change your choice in Cookie settings. <Link href="/privacy-policy/">Privacy policy</Link></p>
          <div>
            <button type="button" onClick={() => choose(false)}>Decline</button>
            <button type="button" onClick={() => choose(true)}>Accept</button>
          </div>
        </aside>
      )}
      {enabled && <Script id="journey-ga" src={"https://www.googletagmanager.com/gtag/js?id=" + id} />}
    </>
  );
}
