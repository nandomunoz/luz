import "@luz-ds/tokens/css";
import "@luz-ds/core/css";
import "./app.css";
import "@luz-ds/core";
import "@luz-ds/core/theme-mode";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
