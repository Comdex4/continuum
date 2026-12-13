"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { api, stream, formatCost } from "@/lib/client/api";
import { CONCEPT_BY_ID } from "@/content/graph";
import { TUTOR_MODE_LIST, type TutorModeId } from "@/lib/shared/tutor-modes";
import { Drawer, CloseButton } from "./Drawer";
import { Markdown } from "../Markdown";
import { useApp } from "./AppProvider";

export interface TutorOpenOptions {
  conceptId?: string;
  documentId?: number;
  selection?: string;
  mode?: TutorModeId;
  message?: string;
  nonce?: number;
}

interface Msg {
  role: "user" | "assistant";
  content: string;
  meta?: string;
}

interface Thread {
  id: number;
  title: string;
  mode: string;
  conceptId: string | null;
  createdAt: string;
}

export function TutorPanel({ open, onClose }: { open: TutorOpenOptions | null; onClose: () => void }) {
  const { aiAvailable, refresh } = useApp();
  const [mode, setMode] = useState<TutorModeId>("socratic");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [threadId, setThreadId] = useState<number | undefined>();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<string | undefined>();
  const [conceptId, setConceptId] = useState<string | undefined>();
  const [documentId, setDocumentId] = useState<number | undefined>();
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // A new focus starts a new conversation; reopening without one keeps the current.
    if (open.conceptId !== conceptId || open.selection || open.documentId !== documentId) {
      setMessages([]);
      setThreadId(undefined);
    }
    setConceptId(open.conceptId);
    setDocumentId(open.documentId);
    setSelection(open.selection);
    if (open.mode) setMode(open.mode);
    if (open.message) void send(open.message, open.mode ?? mode, open.selection);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.nonce]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages]);

  async function send(text: string, m = mode, sel = selection) {
    if (!text.trim() || busy) return;
    setError(null);
    setBusy(true);
    setInput("");
    setMessages((ms) => [...ms, { role: "user", content: sel ? `> ${sel.slice(0, 300)}${sel.length > 300 ? "…" : ""}\n\n${text}` : text }, { role: "assistant", content: "" }]);
    setSelection(undefined);
    abort.current = new AbortController();
    try {
      await stream(
        "/api/tutor",
        { threadId, mode: m, conceptId, documentId, message: text, selection: sel },
        (e) => {
          if (e.type === "notice" && e.text.startsWith("thread:")) setThreadId(Number(e.text.slice(7)));
          else if (e.type === "text") setMessages((ms) => ms.map((x, i) => (i === ms.length - 1 ? { ...x, content: x.content + e.text } : x)));
          else if (e.type === "notice") setMessages((ms) => ms.map((x, i) => (i === ms.length - 1 ? { ...x, content: x.content + `\n\n*${e.text}*` } : x)));
          else if (e.type === "done")
            setMessages((ms) => ms.map((x, i) => (i === ms.length - 1 ? { ...x, meta: `${e.model}${e.fromCache ? " · cached" : ""} · ${formatCost(e.costUsd)}` } : x)));
          else if (e.type === "error") setError(e.message);
        },
        abort.current.signal,
      );
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
      setMessages((ms) => (ms.at(-1)?.content === "" ? ms.slice(0, -1) : ms));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function loadThreads() {
    setThreads(await api<Thread[]>(`/api/tutor/threads${conceptId ? `?concept=${conceptId}` : ""}`));
  }

  async function openThread(t: Thread) {
    const d = await api<{ messages: Msg[] }>(`/api/tutor/threads/${t.id}`);
    setThreadId(t.id);
    setMode(t.mode as TutorModeId);
    setMessages(d.messages.map((m) => ({ role: m.role, content: m.content })));
    setThreads(null);
  }

  const modeInfo = TUTOR_MODE_LIST.find((m) => m.id === mode)!;
  const concept = conceptId ? CONCEPT_BY_ID[conceptId] : null;

  return (
    <Drawer open={!!open} onClose={() => { abort.current?.abort(); onClose(); }} width={500} label="Tutor">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <p className="label flex-1">
          Tutor{concept ? <span className="text-fg-2"> · {concept.title}</span> : null}
        </p>
        <button className="btn btn-ghost btn-sm" onClick={() => (threads ? setThreads(null) : loadThreads())}>
          {threads ? "Back" : "History"}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => { setMessages([]); setThreadId(undefined); }}>
          New
        </button>
        <CloseButton onClick={() => { abort.current?.abort(); onClose(); }} />
      </div>
      <div className="border-b border-line px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {TUTOR_MODE_LIST.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={clsx("mono px-2 py-1 text-[10px] tracking-[0.1em] uppercase transition-colors", mode === m.id ? "bg-fg text-black" : "text-fg-3 hover:text-fg")}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-fg-3 mt-2 text-xs">{modeInfo.description}</p>
      </div>
      {threads ? (
        <div className="flex-1 overflow-y-auto">
          {threads.length === 0 && <p className="text-fg-3 p-6 text-sm">No conversations yet.</p>}
          {threads.map((t) => (
            <button key={t.id} onClick={() => openThread(t)} className="block w-full border-b border-line px-5 py-3 text-left hover:bg-white/[.02]">
              <p className="truncate text-sm">{t.title}</p>
              <p className="label mt-1">
                {t.mode} · {new Date(t.createdAt).toLocaleDateString()}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div ref={scroller} className="flex-1 space-y-6 overflow-y-auto px-5 py-5" data-explain data-concept={conceptId}>
          {!aiAvailable && (
            <div className="ticks border border-line p-4 text-sm text-fg-2">
              <p className="label text-accent">No AI provider connected</p>
              <p className="mt-2">
                The tutor uses a language model through your own API key (Anthropic, OpenAI, Gemini, OpenRouter) or a local Ollama model. Lessons, practice, review and
                simulations all work without one.
              </p>
              <Link href="/settings" className="btn btn-sm mt-3">
                Connect a provider
              </Link>
            </div>
          )}
          {messages.length === 0 && aiAvailable && (
            <div className="text-fg-3 text-sm">
              <p>Ask anything{concept ? ` about ${concept.title}` : ""}. The tutor sees what you're studying, your recent mistakes and your notes on this concept.</p>
              <div className="mt-4 flex flex-col items-start gap-1.5">
                {(concept
                  ? [`What's the intuition behind ${concept.title.toLowerCase()}?`, "Give me a problem to try.", "What do people usually get wrong here?"]
                  : ["What should I learn next?", "Explain the Navier–Stokes equations in plain words."]
                ).map((q) => (
                  <button key={q} onClick={() => send(q)} className="link text-left text-fg-2">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="ml-8 border-l border-line-3 pl-4">
                <Markdown small>{m.content}</Markdown>
              </div>
            ) : (
              <div key={i}>
                {m.content ? <Markdown small>{m.content}</Markdown> : <p className="label pulse-dot">Thinking</p>}
                {m.meta && <p className="label mt-2 text-fg-4">{m.meta}</p>}
              </div>
            ),
          )}
          {error && <p className="text-bad text-sm">{error}</p>}
        </div>
      )}
      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        {selection && (
          <div className="mb-2 flex items-start gap-2 border-l border-accent/60 pl-3 text-xs text-fg-2">
            <span className="line-clamp-2 flex-1">{selection}</span>
            <button type="button" className="text-fg-3" onClick={() => setSelection(undefined)}>
              ✕
            </button>
          </div>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          rows={3}
          disabled={!aiAvailable}
          placeholder={mode === "check" ? "Paste your working, line by line…" : mode === "teachback" ? "Teach the concept as if to a student…" : "Ask a question…  (Shift+Enter for a new line)"}
          className="field resize-none"
        />
        <div className="mt-2 flex items-center gap-2">
          <button type="button" className="btn btn-ghost btn-sm" disabled={!aiAvailable || busy || messages.length === 0} onClick={() => send("Please give me the full worked solution now.")}>
            Full solution
          </button>
          <span className="flex-1" />
          {busy ? (
            <button type="button" className="btn btn-sm" onClick={() => abort.current?.abort()}>
              Stop
            </button>
          ) : (
            <button type="submit" className="btn btn-primary btn-sm" disabled={!aiAvailable || !input.trim()}>
              Send
            </button>
          )}
        </div>
      </form>
    </Drawer>
  );
}
