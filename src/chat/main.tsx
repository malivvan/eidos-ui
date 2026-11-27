import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@chat/App";
import "@chat/index.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("eidos: #root is missing from index.html");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
