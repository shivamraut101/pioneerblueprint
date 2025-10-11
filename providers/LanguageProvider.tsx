'use client';

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type LanguageContextType = {
  appLanguage: string;
  setAppLanguage: (lang: string) => void;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ initialLanguage, children }: { initialLanguage?: string; children: React.ReactNode }) {
  const [appLanguage, setAppLanguage] = useState(initialLanguage ?? "en");
  // Optionally sync with localStorage/cookie/SWR here

  useEffect(() => {
    // Next-intl: set language on change (if using page routing)
    // Or update your i18n library here
  }, [appLanguage]);

  return (
    <LanguageContext.Provider value={{ appLanguage, setAppLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}