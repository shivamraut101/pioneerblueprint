import { CalendarScheduler } from "@/components/CalendarScheduler";
import { CompetitorAnalyzer } from "@/components/CompetitorAnalyzer";
import { IdeaGeneratorLab } from "@/components/IdeaGeneratorLab";
import { TrendSpotter } from "@/components/TrendSpotter";

export default function ContentLabPage() {
  return (
    <div className="animate-fade-in">
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          AI-Powered Content Lab
        </h1>
        <p className="mt-4 text-lg text-gray-400">
          Accelerate your workflow from ideation to promotion with these strategic tools.
        </p>
      </header>
      
      <div className="space-y-8">
        <IdeaGeneratorLab />
        <TrendSpotter /> 
        <CompetitorAnalyzer />
        <CalendarScheduler />
        {/* We will add the other tools (Trend Spotter, etc.) here in the next steps */}
      </div>
    </div>
  );
}