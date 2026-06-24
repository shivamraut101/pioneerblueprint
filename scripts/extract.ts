import * as fs from 'fs';

const ACTIONS_FILE = 'd:/Personal Projects/pioneerblueprint/app/(app)/dashboard/actions.ts';
const DEST_DIR = 'd:/Personal Projects/pioneerblueprint/lib/actions';

const content = fs.readFileSync(ACTIONS_FILE, 'utf8');

function extractSection(startSentinel: string, endSentinel: string, filename: string, imports: string) {
  const startIdx = content.indexOf(startSentinel);
  const endIdx = content.indexOf(endSentinel, startIdx);
  
  if (startIdx !== -1 && endIdx !== -1) {
    const section = content.substring(startIdx, endIdx);
    fs.writeFileSync(`${DEST_DIR}/${filename}`, `${imports}\n\n${section}`);
  }
}

// Extract Ideas/Scripting
extractSection(
  '// --- CORE CONTENT LAB ACTIONS ---', 
  '// --- WORKSPACE TOOL ACTIONS ---',
  'content/ideas.ts',
  `"use server";\n\nimport { buildLanguageInstructions } from "@/lib/promptContext";\nimport { createClient } from "@/lib/supabase/server";\nimport { GoogleGenerativeAI } from "@google/generative-ai";\nimport { Idea } from "../types";`
);

// Extract Workspace Tools
extractSection(
  '// --- WORKSPACE TOOL ACTIONS ---', 
  '// --- "MY CONTENT" PAGE ACTIONS ---',
  'scripting/workspace.ts',
  `"use server";\n\nimport { buildLanguageInstructions } from "@/lib/promptContext";\nimport { createClient } from "@/lib/supabase/server";\nimport { GoogleGenerativeAI } from "@google/generative-ai";\nimport { Idea, ThumbnailIdea, SEOPack, RepurposedContent, SocialPosts } from "../types";`
);

// Extract Database actions
extractSection(
  '// --- "MY CONTENT" PAGE ACTIONS ---', 
  '// --- PROMPT OPTIMIZATION ENGINE ---',
  'projects/database.ts',
  `"use server";\n\nimport { buildLanguageInstructions } from "@/lib/promptContext";\nimport { createClient } from "@/lib/supabase/server";\nimport { GoogleGenerativeAI } from "@google/generative-ai";\nimport { revalidatePath } from "next/cache";\nimport { Idea, ThumbnailIdea, SEOPack, RepurposedContent, SocialPosts, Slate } from "../types";`
);

// Extract Prompt Optimizer
extractSection(
  '// --- PROMPT OPTIMIZATION ENGINE ---', 
  '// END OF FILE (or just the rest of it)', 
  'tools/promptOptimizer.ts',
  `"use server";\n\nimport { createClient } from "@/lib/supabase/server";\nimport { GoogleGenerativeAI } from "@google/generative-ai";`
);

// If there's no sentinel at the end, use the rest of the string
const lastSentinel = '// --- PROMPT OPTIMIZATION ENGINE ---';
const lastIdx = content.indexOf(lastSentinel);
if (lastIdx !== -1) {
    fs.writeFileSync(`${DEST_DIR}/tools/promptOptimizer.ts`,  `"use server";\n\nimport { createClient } from "@/lib/supabase/server";\nimport { GoogleGenerativeAI } from "@google/generative-ai";\n\n${content.substring(lastIdx)}`);
}

console.log("Extraction complete.");
