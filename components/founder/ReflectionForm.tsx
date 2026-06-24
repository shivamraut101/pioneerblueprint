"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addReflection } from "@/lib/actions/founder/model";

// The primary "feed it" input — the richest signal the strategist reads.
export function ReflectionForm() {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    const res = await addReflection(content.trim());
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setContent("");
    setMessage("Captured. The brain will read this on its next pass.");
    setTimeout(() => setMessage(""), 4000);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={4}
        placeholder="What happened, what you noticed, what you're wrestling with… the strategist reads these to advise the founder you are now."
        className="bg-white/5 border-gray-700"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving || !content.trim()}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {saving ? "Saving…" : "Add reflection"}
        </Button>
        {message && <p className="text-sm text-green-400">{message}</p>}
        {error && <p className="text-sm text-rose-400">{error}</p>}
      </div>
    </form>
  );
}
