import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) {
  throw new Error("eidos: #root is missing from cortex.html");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
