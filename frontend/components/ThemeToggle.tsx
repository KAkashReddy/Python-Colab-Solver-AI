"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
    const { theme, toggle } = useTheme();
    return (
        <button
            className="btn-icon"
            onClick={toggle}
            title={theme === "light" ? "Dark mode" : "Light mode"}
        >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
        </button>
    );
}
