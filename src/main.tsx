import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { HomeProvider } from "./core/store";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HomeProvider>
      <App />
    </HomeProvider>
  </StrictMode>,
);
