import { IdeaGenerator } from "@/components/IdeaGenerator";
// 1. Import our new component
import { ScriptOutliner } from "@/components/ScriptOutliner";

export default function ContentLabPage() {
  return (
    <div>
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          AI Content Lab
        </h1>
        <p className="mt-4 text-lg text-gray-400">
          Your creative engine for brainstorming, scripting, and planning.
        </p>
      </header>
      
      <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
        <IdeaGenerator />
        {/* 2. Add the ScriptOutliner component here */}
        <ScriptOutliner />
      </div>
    </div>
  );
}