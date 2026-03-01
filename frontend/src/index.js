import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";

// Remove "Made with Emergent" badge (in case it is injected by cached script)
function removeEmergentBadge() {
  const byId = document.getElementById("emergent-badge");
  if (byId) byId.remove();
  document.querySelectorAll('a[href*="emergent.sh"]').forEach((el) => el.remove());
}
removeEmergentBadge();
if (document.body) {
  const observer = new MutationObserver(removeEmergentBadge);
  observer.observe(document.body, { childList: true, subtree: true });
}
document.addEventListener("DOMContentLoaded", removeEmergentBadge);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
