import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/700.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@fontsource/source-sans-3/700.css";
import "@fontsource/alegreya/400.css";
import "@fontsource/alegreya/700.css";
import "./styles/global.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
