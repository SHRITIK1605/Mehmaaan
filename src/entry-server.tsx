import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { App } from "./App";
import { StoreProvider } from "./store";
import { ToastProvider } from "./ui";

export { FAQ } from "./faq";

/** Renders a public route to HTML at build time so crawlers get real content without running JavaScript. */
export function render(url: string) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <StoreProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </StoreProvider>
      </StaticRouter>
    </StrictMode>,
  );
}
export { GUIDE_GROUPS } from "./guides";
