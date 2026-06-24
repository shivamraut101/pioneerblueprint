import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFounderModel } from "@/lib/actions/founder/model";
import type {
  Horizon,
  Goal,
  Project,
  Decision,
  ContentPiece,
  FounderCore,
} from "@/lib/actions/founder/types";
import { StrategistMoves } from "@/components/founder/StrategistMoves";
import { ReflectionForm } from "@/components/founder/ReflectionForm";

// The "You" model rendered as a daily cockpit. Server component: reads the whole
// model in one call, hands the interactive bits to client components.

const HORIZONS: { key: Horizon; label: string }[] = [
  { key: "quarter", label: "This Quarter" },
  { key: "year", label: "This Year" },
  { key: "3_year", label: "3-Year Horizon" },
  { key: "decade", label: "Decade" },
];

export default async function FounderPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: model, error } = await getFounderModel();

  if (error || !model) {
    return (
      <Shell>
        <p className="text-rose-300">{error ?? "Could not load your model."}</p>
      </Shell>
    );
  }

  const { core, goals, projects, reflections, decisions, content, moves } = model;
  const openMoves = moves.filter((m) =>
    ["proposed", "accepted", "in_progress"].includes(m.status)
  );

  return (
    <Shell>
      {/* Stat strip */}
      <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Open moves" value={openMoves.length} accent />
        <Stat label="Goals" value={goals.length} />
        <Stat label="Projects" value={projects.length} />
        <Stat label="Content pieces" value={content.length} />
      </div>

      {core ? <CoreCard core={core} /> : <EmptyCore />}

      {/* Strategist moves — the action center */}
      <Section
        title="Strategist Moves"
        subtitle="The brain proposes; you dispose."
      >
        <StrategistMoves moves={openMoves} />
      </Section>

      {/* Goal ladder */}
      <Section
        title="Goal Ladder"
        subtitle="Quarter to decade — every move should ladder up."
      >
        <div className="space-y-6">
          {HORIZONS.map(({ key, label }) => {
            const rung = goals.filter((g) => g.horizon === key);
            if (!rung.length) return null;
            return (
              <div key={key}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
                  {label}
                </h3>
                <div className="space-y-2">
                  {rung.map((g) => (
                    <GoalRow key={g.id} goal={g} />
                  ))}
                </div>
              </div>
            );
          })}
          {!goals.length && <Muted>No goals yet.</Muted>}
        </div>
      </Section>

      {/* Projects */}
      <Section
        title="Projects"
        subtitle="Initiatives beyond content — brand, product, offers, ecosystem."
      >
        {projects.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <Muted>No projects yet.</Muted>
        )}
      </Section>

      {/* Feed the brain */}
      <Section
        title="Feed the Brain"
        subtitle="Reflections are the richest signal the strategist reads."
      >
        <ReflectionForm />
        {reflections.length > 0 && (
          <ul className="mt-6 space-y-3">
            {reflections.slice(0, 5).map((r) => (
              <li
                key={r.id}
                className="rounded-lg border border-gray-800 bg-white/5 p-4 text-sm text-gray-300"
              >
                <p className="whitespace-pre-wrap">{r.content}</p>
                <p className="mt-2 text-xs text-gray-500">{formatDate(r.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Content scoreboard — judged by qualified reach, not vanity */}
      <Section
        title="Content Scoreboard"
        subtitle="Judged by Qualified Reach, not raw impressions."
      >
        {content.length ? (
          <div className="space-y-2">
            {content.slice(0, 8).map((c) => (
              <ContentRow key={c.id} piece={c} />
            ))}
          </div>
        ) : (
          <Muted>No content logged yet.</Muted>
        )}
      </Section>

      {/* Decision log */}
      <Section
        title="Decision Log"
        subtitle="What you decided and why — so the model never forgets the reasoning."
      >
        {decisions.length ? (
          <ul className="space-y-3">
            {decisions.slice(0, 6).map((d) => (
              <DecisionRow key={d.id} decision={d} />
            ))}
          </ul>
        ) : (
          <Muted>No decisions logged yet.</Muted>
        )}
      </Section>
    </Shell>
  );
}

// --- Layout shell ---------------------------------------------------------

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-5xl">
      <header className="mb-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-white md:text-5xl">
          Founder OS
        </h1>
        <p className="mt-3 text-lg text-gray-400">
          The model of you — what the brain reads and writes. Content is the funnel;
          this is the machine.
        </p>
      </header>
      {children}
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        accent
          ? "border-indigo-500/40 bg-indigo-500/10"
          : "border-gray-700 bg-white/5"
      }`}
    >
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-gray-400">{label}</div>
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-gray-500 italic">{children}</p>;
}

// --- Core identity --------------------------------------------------------

function CoreCard({ core }: { core: FounderCore }) {
  const fields: { label: string; value: string | null }[] = [
    { label: "Core Capability", value: core.core_capability },
    { label: "North Star Metric", value: core.north_star_metric },
    { label: "Current Focus", value: core.current_focus },
    { label: "Mission", value: core.mission },
    { label: "Vision", value: core.vision },
  ];
  return (
    <div className="rounded-2xl border border-gray-700 bg-white/5 p-8">
      {core.positioning && (
        <p className="mb-6 text-xl font-medium leading-relaxed text-white">
          {core.positioning}
        </p>
      )}
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
        {fields
          .filter((f) => f.value)
          .map((f) => (
            <div key={f.label}>
              <p className="mb-1 font-semibold text-indigo-400">{f.label}</p>
              <p className="text-gray-300">{f.value}</p>
            </div>
          ))}
      </div>
      {core.core_values?.length ? (
        <div className="mt-6">
          <p className="mb-2 font-semibold text-indigo-400">Core Values</p>
          <div className="flex flex-wrap gap-2">
            {core.core_values.map((v) => (
              <span
                key={v}
                className="rounded-full border border-gray-700 bg-white/5 px-3 py-1 text-sm text-gray-300"
              >
                {v}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function EmptyCore() {
  return (
    <div className="rounded-2xl border border-dashed border-gray-700 bg-white/5 p-8 text-center">
      <p className="text-gray-400">
        Your core identity isn&apos;t set yet. Seed it from your strategy, or add a
        reflection below and let the brain propose it.
      </p>
    </div>
  );
}

// --- Rows -----------------------------------------------------------------

const goalStatusStyles: Record<string, string> = {
  active: "bg-emerald-500/15 text-emerald-300",
  done: "bg-indigo-500/15 text-indigo-300",
  paused: "bg-amber-500/15 text-amber-300",
  dropped: "bg-gray-500/15 text-gray-400",
};

function GoalRow({ goal }: { goal: Goal }) {
  return (
    <div className="rounded-lg border border-gray-800 bg-white/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium text-white">{goal.title}</p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
            goalStatusStyles[goal.status] ?? goalStatusStyles.dropped
          }`}
        >
          {goal.status}
        </span>
      </div>
      {goal.why && <p className="mt-1 text-sm text-gray-400">Why: {goal.why}</p>}
    </div>
  );
}

const projectStatusStyles: Record<string, string> = {
  idea: "bg-slate-500/15 text-slate-300",
  active: "bg-emerald-500/15 text-emerald-300",
  launched: "bg-indigo-500/15 text-indigo-300",
  paused: "bg-amber-500/15 text-amber-300",
  archived: "bg-gray-500/15 text-gray-400",
};

function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="rounded-xl border border-gray-700 bg-white/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium text-white">{project.name}</p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
            projectStatusStyles[project.status] ?? projectStatusStyles.idea
          }`}
        >
          {project.status}
        </span>
      </div>
      <p className="mt-1 text-xs uppercase tracking-wider text-gray-500">
        {project.kind}
      </p>
      {project.description && (
        <p className="mt-2 text-sm text-gray-400">{project.description}</p>
      )}
    </div>
  );
}

function ContentRow({ piece }: { piece: ContentPiece }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-800 bg-white/5 p-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-white">{piece.title}</p>
        <p className="text-xs text-gray-500">
          {[piece.platform, piece.pillar, piece.bar && `${piece.bar} of barbell`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-semibold text-indigo-300">
          {piece.qualified_reach ?? 0}
        </p>
        <p className="text-xs text-gray-500">qualified reach</p>
      </div>
    </div>
  );
}

function DecisionRow({ decision }: { decision: Decision }) {
  return (
    <li className="rounded-lg border border-gray-800 bg-white/5 p-4">
      <p className="font-medium text-white">{decision.decision}</p>
      {decision.rationale && (
        <p className="mt-1 text-sm text-gray-400">Why: {decision.rationale}</p>
      )}
    </li>
  );
}

// --- Utils ----------------------------------------------------------------

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}
