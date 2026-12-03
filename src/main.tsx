import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root mancante");

createRoot(root).render(
  <StrictMode>
    <div className="flex h-full items-center justify-center text-2xl">
      Maggiorenne! — in costruzione
    </div>
  </StrictMode>,
);
