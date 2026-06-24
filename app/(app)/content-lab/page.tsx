import { IdeaGeneratorLab } from "@/components/IdeaGeneratorLab";

export default function ContentLabPage() {
  return (
    <div className="animate-fade-in">
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          AI-Powered Content Lab
        </h1>
        <p className="mt-4 text-lg text-gray-400">
          Generate content ideas grounded in your founder model and funnel.
        </p>
      </header>

      <div className="space-y-8">
        <IdeaGeneratorLab />
      </div>
    </div>
  );
}
