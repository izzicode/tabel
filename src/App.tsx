import { useState } from "react";
import { FloorPlan } from "./components/FloorPlan";
import { BottomBar, LeftPanel, LightsPanel } from "./components/Panels";
import { CamerasView, Header, RoomsView, SettingsDialog, type Tab } from "./components/Views";

export function App() {
  const [tab, setTab] = useState<Tab>("overview");
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="app">
      <LeftPanel />
      <main className="center">
        <Header tab={tab} onTab={setTab} onSettings={() => setSettingsOpen(true)} />
        <div className="view">
          {tab === "overview" && <FloorPlan />}
          {tab === "cameras" && <CamerasView />}
          {tab === "rooms" && <RoomsView />}
        </div>
      </main>
      <LightsPanel />
      <BottomBar />
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
