import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DemoProvider } from "./providers/demo";
import { HomeAssistantProvider } from "./providers/homeassistant";
import type { ConnectionStatus, Entities, EntityState, Provider } from "./types";

export interface Settings {
  mode: "demo" | "homeassistant";
  url: string;
  token: string;
}

const SETTINGS_KEY = "tabel.settings";

function loadSettings(): Settings {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  const url = import.meta.env.VITE_HA_URL ?? "";
  const token = import.meta.env.VITE_HA_TOKEN ?? "";
  return { mode: url && token ? "homeassistant" : "demo", url, token };
}

interface HomeContext {
  entities: Entities;
  status: ConnectionStatus;
  statusMessage?: string;
  provider: Provider;
  settings: Settings;
  saveSettings(s: Settings): void;
  call(domain: string, service: string, data?: Record<string, any>): void;
}

const Ctx = createContext<HomeContext | null>(null);

export function HomeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings);
  const [entities, setEntities] = useState<Entities>({});
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [statusMessage, setStatusMessage] = useState<string>();

  const provider = useMemo<Provider>(
    () => (settings.mode === "homeassistant" ? new HomeAssistantProvider(settings.url, settings.token) : new DemoProvider()),
    [settings],
  );

  useEffect(() => {
    setEntities({});
    provider
      .connect(setEntities, (s, msg) => {
        setStatus(s);
        setStatusMessage(msg);
      })
      .catch(() => {});
    return () => provider.disconnect();
  }, [provider]);

  const call = useCallback(
    (domain: string, service: string, data?: Record<string, any>) => {
      provider.callService(domain, service, data).catch((err) => console.error(`${domain}.${service} failed`, err));
    },
    [provider],
  );

  const saveSettings = useCallback((s: Settings) => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {}
    setSettings(s);
  }, []);

  return (
    <Ctx.Provider value={{ entities, status, statusMessage, provider, settings, saveSettings, call }}>{children}</Ctx.Provider>
  );
}

export function useHome() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useHome outside HomeProvider");
  return ctx;
}

export function useEntity(id: string): EntityState | undefined {
  return useHome().entities[id];
}

export const isOn = (e?: EntityState) => e?.state === "on";
export const isUnavailable = (e?: EntityState) => !e || e.state === "unavailable";
