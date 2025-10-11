'use client';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
import { saveLanguagePreferences } from "@/app/onboarding/language/action";

const REGIONS = [
    "North India",
    "South India",
    "East India",
    "West India",
    "Pan-India",
    "Other",
];
const LANGUAGES = [
    "Hinglish",
    "Hindi",
    "Tamil",
    "Telugu",
    "English",
    "Bengali",
    "Marathi",
    "Punjabi",
    "Malayalam",
    "Urdu",
    "Other",
];
const DIALECTS: Record<string, string[]> = {
    Hindi: ["Mumbai Hindi", "Delhi Hindi", "UP Hindi", "Other"],
    Hinglish: ["Mumbai Hinglish", "Delhi Hinglish", "Other"],
    Tamil: ["Chennai Tamil", "Coimbatore Tamil", "Other"],
    Punjabi: ["Amritsari Punjabi", "Malwa Punjabi", "Other"],
    Other: ["Other"],
};
const APP_LANGUAGES = [
    "English",
    "Hindi",
    "Tamil",
    "Telugu",
    "Bengali",
    "Marathi",
    "Punjabi",
    "Malayalam",
    "Urdu",
];

type LanguagePreferenceProps = {
    initialRegion?: string;
    initialContentLanguages?: string[];
    initialDialect?: string;
    initialCustomDialect?: string;
    initialAppLanguage?: string;
    submitLabel?: string;
    onSubmit?: (data: {
        region: string;
        content_languages: string[];
        dialect: string;
        app_language: string;
    }) => Promise<void>;
};

export default function LanguagePreference({
    initialRegion,
    initialContentLanguages,
    initialDialect,
    initialCustomDialect,
    initialAppLanguage,
    submitLabel = "Save Preferences & Continue",
    onSubmit,
}: LanguagePreferenceProps) {
    // Controlled state with optional initial values
    const [region, setRegion] = useState(initialRegion ?? REGIONS[0]);
    const [contentLanguages, setContentLanguages] = useState<string[]>(initialContentLanguages ?? []);
    const [customLanguage, setCustomLanguage] = useState("");
    // --- DIALECT FIX ---
    const availableDialects = contentLanguages.flatMap((lang) => DIALECTS[lang] || []);
    const uniqueDialects = Array.from(new Set(availableDialects)).filter(d => d !== "Other");
    const allPossibleDialects = [...uniqueDialects, "Other"];
    const isCustomDialect = initialDialect && !allPossibleDialects.includes(initialDialect);

    const [dialect, setDialect] = useState(isCustomDialect ? "Other" : (initialDialect ?? "no-dialect"));
    const [customDialect, setCustomDialect] = useState(isCustomDialect ? initialDialect ?? "" : initialCustomDialect ?? "");
    const [appLanguage, setAppLanguage] = useState(initialAppLanguage ?? APP_LANGUAGES[0]);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (initialContentLanguages?.includes("Other")) {
            const customLang = initialContentLanguages.find(l => !LANGUAGES.includes(l) && l !== "Other");
            setCustomLanguage(customLang ?? "");
        }
    }, [initialContentLanguages]);

    // Display success for 2 seconds
    useEffect(() => {
        if (success) {
            const timer = setTimeout(() => setSuccess(""), 2000);
            return () => clearTimeout(timer);
        }
    }, [success]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        const payload = {
            region,
            content_languages: contentLanguages.includes("Other") && customLanguage
                ? [...contentLanguages.filter((l) => l !== "Other"), customLanguage.trim()]
                : contentLanguages,
            dialect: dialect === "Other" && customDialect ? customDialect : (dialect === "no-dialect" ? "" : dialect),
            app_language: appLanguage,
        };
        try {
            if (onSubmit) {
                await onSubmit(payload);
            } else {
                const formData = new FormData();
                formData.append("region", region);
                formData.append("content_languages", payload.content_languages.join(","));
                formData.append("dialect", payload.dialect);
                formData.append("app_language", appLanguage);
                await saveLanguagePreferences(formData);
            }
            setSuccess("Preferences saved!");
        } catch {
            setError("Failed to save preferences. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
            <div className="w-full max-w-xl">
                <div className="text-center mb-2">
                    <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mt-2">
                        Language & Audience Preferences
                    </h2>
                    <p className="text-gray-400 mt-2">
                        Personalize your experience and AI outputs based on your audience.
                    </p>
                </div>

                <form
                    className="mt-8 p-8 rounded-2xl bg-gray-900 border border-gray-700"
                    onSubmit={handleSubmit}
                >
                    {(success || error) && (
                        <div className={`mb-4 text-center font-semibold ${success ? "text-green-400" : "text-red-400"}`}>
                            {success || error}
                        </div>
                    )}
                    <FieldGroup>
                        <FieldSet>
                            <FieldLegend>Audience Region & Communication</FieldLegend>
                            <FieldDescription>
                                Set your preferred region, languages, and dialects.
                            </FieldDescription>
                            <FieldGroup>
                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel htmlFor="region">
                                            Where is most of your audience from?
                                        </FieldLabel>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <InformationCircleIcon className="w-5 h-5 text-gray-400 cursor-pointer" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                This helps us suggest common languages and dialects for your region.
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <Select name="region" value={region} onValueChange={setRegion}>
                                        <SelectTrigger id="region" className="bg-gray-800 border border-gray-700 text-white">
                                            <SelectValue placeholder="Select region..." />
                                        </SelectTrigger>
                                        <SelectContent className="bg-gray-900 text-white border-gray-700">
                                            {REGIONS.map((r) => (
                                                <SelectItem key={r} value={r}>{r}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>

                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel>
                                            Which language(s) do you use to talk to your audience?
                                        </FieldLabel>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <InformationCircleIcon className="w-5 h-5 text-gray-400 cursor-pointer" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Choose all languages you use in your videos or posts. You can mix languages!
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-2">
                                        {LANGUAGES.map((lang) => (
                                            <label key={lang} className="flex items-center gap-2 cursor-pointer">
                                                <Checkbox
                                                    checked={contentLanguages.includes(lang)}
                                                    onCheckedChange={(checked) =>
                                                        setContentLanguages((l) =>
                                                            checked ? [...l, lang] : l.filter((x) => x !== lang)
                                                        )
                                                    }
                                                    value={lang}
                                                />
                                                <span className="text-gray-200">{lang}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <input
                                        type="hidden"
                                        name="content_languages"
                                        value={
                                            contentLanguages.includes("Other") && customLanguage
                                                ? [...contentLanguages.filter((l) => l !== "Other"), customLanguage.trim()].join(",")
                                                : contentLanguages.join(",")
                                        }
                                    />
                                    {contentLanguages.includes("Other") && (
                                        <Input
                                            placeholder="Please specify your other language(s)"
                                            className="mt-2 bg-gray-800 border border-gray-700 text-white"
                                            value={customLanguage}
                                            onChange={(e) => setCustomLanguage(e.target.value)}
                                        />
                                    )}
                                </Field>

                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel>
                                            Do you use a specific dialect or style?
                                        </FieldLabel>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <InformationCircleIcon className="w-5 h-5 text-gray-400 cursor-pointer" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Dialect or style adds authenticity—e.g., Mumbai Hindi, Chennai Tamil, YouTube slang.
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <Select
                                        name="dialect"
                                        value={dialect}
                                        onValueChange={setDialect}
                                    >
                                        <SelectTrigger id="dialect" className="bg-gray-800 border border-gray-700 text-white">
                                            <SelectValue placeholder="No specific dialect" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-gray-900 text-white border-gray-700">
                                            <SelectItem value="no-dialect">No specific dialect</SelectItem>
                                            {uniqueDialects.map((d) =>
                                                <SelectItem key={d} value={d}>{d}</SelectItem>
                                            )}
                                            <SelectItem key="Other" value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {dialect === "Other" && (
                                        <Input
                                            placeholder="Please describe your dialect or style"
                                            className="mt-2 bg-gray-800 border border-gray-700 text-white"
                                            name="custom_dialect"
                                            value={customDialect}
                                            onChange={(e) => setCustomDialect(e.target.value)}
                                        />
                                    )}
                                    <input
                                        type="hidden"
                                        name="dialect"
                                        value={dialect === "Other" && customDialect ? customDialect : (dialect === "no-dialect" ? "" : dialect)}
                                    />
                                </Field>
                            </FieldGroup>
                        </FieldSet>
                        <FieldSeparator />
                        <FieldSet>
                            <FieldLegend>App Language Preference</FieldLegend>
                            <FieldDescription>
                                Select the language for using the app, menus, and help.
                            </FieldDescription>
                            <FieldGroup>
                                <Field>
                                    <div className="flex items-center gap-2">
                                        <FieldLabel htmlFor="app_language">
                                            What language do you prefer for the app interface?
                                        </FieldLabel>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <InformationCircleIcon className="w-5 h-5 text-gray-400 cursor-pointer" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                This changes the app UI language.
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                    <Select name="app_language" value={appLanguage} onValueChange={setAppLanguage}>
                                        <SelectTrigger id="app_language" className="bg-gray-800 border border-gray-700 text-white">
                                            <SelectValue placeholder="Select app language..." />
                                        </SelectTrigger>
                                        <SelectContent className="bg-gray-900 text-white border-gray-700">
                                            {APP_LANGUAGES.map((lang) => (
                                                <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            </FieldGroup>
                        </FieldSet>
                        <Field orientation="horizontal">
                            <Button
                                type="submit"
                                className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full disabled:opacity-60 mt-6 bg-indigo-600 hover:bg-indigo-700"
                                disabled={loading}
                            >
                                {loading ? "Saving..." : submitLabel}
                            </Button>
                        </Field>
                    </FieldGroup>
                </form>
            </div>
        </div>
    );
}