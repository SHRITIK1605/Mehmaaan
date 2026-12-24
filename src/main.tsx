import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { routerBase } from "./lib";
import { AccountProvider } from "./backend/AccountProvider";
import { App } from "./App";
import { StoreProvider } from "./store";
import { ToastProvider } from "./ui";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={routerBase()}>
      <StoreProvider>
        <ToastProvider>
          <AccountProvider><App /></AccountProvider>
        </ToastProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
);
