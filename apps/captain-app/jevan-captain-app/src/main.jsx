import React from "react";
import { createRoot } from "react-dom/client";
import App, { applyLiveMenu } from "./App.jsx";
import { apiRequest } from "./api";

const root = createRoot(document.getElementById("root"));

// Orders must use the real menu and prices, so wait for them before showing the app.
apiRequest("/api/public/menu?availableOnly=true")
  .then(({ items }) => {
    applyLiveMenu(items);
    root.render(<React.StrictMode><App /></React.StrictMode>);
  })
  .catch((err) => {
    root.render(
      <p style={{ padding: 24, textAlign: "center" }}>
        Cannot reach the server ({err.message}). <button onClick={() => window.location.reload()}>Try again</button>
      </p>
    );
  });
