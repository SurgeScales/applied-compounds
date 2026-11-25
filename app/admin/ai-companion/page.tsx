"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Bot, CheckCircle2, Lock } from "lucide-react";

export default function AiCompanionPage() {
  const [openaiConfigured, setOpenaiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    adminDemoRequest("/api/admin/integrations/status")
      .then((r) => r.json())
      .then((d) => setOpenaiConfigured(Boolean(d.openai?.configured)))
      .catch(() => setOpenaiConfigured(false));
  }, []);

  const ready = openaiConfigured === true;

  return (
    <AdminShell subtitle="AI" title="AI Companion">
      <div className="flex flex-col items-center justify-center h-80 gap-5">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-[#ffffff] border border-[#ebe6dc] flex items-center justify-center">
            <Bot size={28} className="text-blue-700" />
          </div>
          {!ready && (
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#ffffff] border border-[#ebe6dc] flex items-center justify-center">
              <Lock size={11} className="text-slate-500" />
            </div>
          )}
        </div>
        <div className="text-center max-w-xs">
          <p className="text-base font-semibold text-slate-800 mb-2">
            {ready ? "AI Companion — API connected" : "AI Companion — Coming Soon"}
          </p>
          <p className="text-xs text-slate-500 leading-relaxed">
            {ready
              ? "OpenAI is configured. The conversational inventory assistant UI will ship in a future update."
              : "The AI Companion will provide intelligent inventory forecasting, order analytics, and a conversational interface for your RUO operations. It requires a new secure Applied Compounds service connection."}
          </p>
        </div>
        <div
          className={`rounded-xl px-5 py-3 text-xs text-center max-w-sm border ${
            ready
              ? "bg-emerald-500/10 border-emerald-600/30 text-emerald-700"
              : "bg-[#ffffff] border border-[#ebe6dc] text-slate-500"
          }`}
        >
          {ready ? (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} aria-hidden="true" />
              A Applied Compounds AI service is connected.
            </span>
          ) : (
            <>
              Not connected. AI requests are unavailable in the local demo.
            </>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
