"use client";
import { createContext, useContext, useState, useLayoutEffect } from "react";

type Theme = "light" | "dark";
const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => { } });

function getInitialTheme(): Theme {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem("theme") as Theme | null;
    const valid: Theme[] = ["light", "dark"];
    const t = valid.includes(saved as Theme) ? (saved as Theme) : "light";
    return t;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>(getInitialTheme);

    const toggle = () => {
        setTheme(prev => (prev === "light" ? "dark" : "light"));
    };

    useLayoutEffect(() => {
        const root = window.document.documentElement;
        root.classList.toggle("dark", theme === "dark");
        root.classList.toggle("light", theme === "light");
        window.localStorage.setItem("theme", theme);
    }, [theme]);

    return (
        <Ctx.Provider value={{ theme, toggle }}>
            {children}
        </Ctx.Provider>
    );
}

export const useTheme = () => useContext(Ctx);
