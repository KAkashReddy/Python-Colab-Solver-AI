"use client";
import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => { } });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>("light");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Migrate from old "light"/"dark" theme key; default to "light"
        const saved = localStorage.getItem("theme") as Theme | null;
        const valid: Theme[] = ["light", "dark"];
        const t = valid.includes(saved as Theme) ? (saved as Theme) : "light";
        setTheme(t);
        // Remove old "light" class from old theme system
        document.documentElement.classList.remove("light");
        document.documentElement.classList.toggle("dark", t === "dark");
    }, []);

    useEffect(() => {
        if (!mounted) return;
        document.documentElement.classList.remove("light");
        document.documentElement.classList.toggle("dark", theme === "dark");
        localStorage.setItem("theme", theme);
    }, [theme, mounted]);

    return (
        <Ctx.Provider value={{ theme, toggle: () => setTheme(t => t === "light" ? "dark" : "light") }}>
            {children}
        </Ctx.Provider>
    );
}

export const useTheme = () => useContext(Ctx);
