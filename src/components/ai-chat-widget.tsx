"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  Search,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { cn, roleLabel } from "@/lib/utils";
import type { Role } from "@/types";

interface AiAction {
  label: string;
  href: string;
}

interface AiFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  actions: AiAction[];
}

interface AiFaqPayload {
  role: string;
  roleLabel: string;
  provider: { mode: string; label: string };
  faqs: AiFaqItem[];
  quickPrompts: string[];
}

interface AiChatResponse {
  reply: string;
  source: string;
  sourceLabel: string;
  role: string;
  roleLabel: string;
  dbConnected: boolean;
  actions: AiAction[];
  suggestions: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sourceLabel?: string;
  actions?: AiAction[];
  suggestions?: string[];
  timestamp: string;
}

const LOCAL_FALLBACK_FAQS: Record<string, AiFaqItem[]> = {
  PUBLIC: [
    {
      id: "book",
      category: "Appointments",
      question: "How do I book a doctor appointment?",
      answer:
        "Go to **[Book Appointment](/book)**, select a branch and specialist, choose an open real-time slot, and confirm. Booked and past slots are disabled automatically.",
      actions: [
        { label: "Book appointment", href: "/book" },
        { label: "Find doctors", href: "/doctors" },
      ],
    },
    {
      id: "demo",
      category: "Getting Started",
      question: "What are the demo accounts?",
      answer:
        "Use the role selector on **[Sign In](/login)** to test any of the 8 portals (`SUPER_ADMIN`, `BRANCH_MANAGER`, `DOCTOR`, `RECEPTIONIST`, `LAB_TECHNICIAN`, `LAB_REVIEWER`, `ACCOUNTANT`, `PATIENT`).\n\n- Demo password: `Admin@12345`",
      actions: [{ label: "Go to Sign In", href: "/login" }],
    },
    {
      id: "branches",
      category: "Branches & Hours",
      question: "Where are CareGuid branches located?",
      answer:
        "- **Dhanmondi:** House 12, Road 5, Dhaka (08:00 – 22:00)\n- **Gulshan:** House 45, Road 11, Gulshan-1, Dhaka (08:00 – 22:00)\n- **Chattogram:** 210 CDA Avenue, Nasirabad (09:00 – 21:00)",
      actions: [{ label: "View branches", href: "/branches" }],
    },
  ],
};

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code key={key++} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-teal-800">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isInternal = href.startsWith("/") && !href.startsWith("//");
        if (isInternal) {
          tokens.push(
            <Link key={key++} href={href} className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-900">
              {label}
            </Link>
          );
        } else {
          tokens.push(
            <span key={key++} className="font-semibold text-teal-700">
              {label}
            </span>
          );
        }
      } else {
        tokens.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h4 key={i} className="mt-2.5 mb-1 text-[13px] font-semibold text-slate-900 first:mt-0">
          {renderInline(line.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      blocks.push(
        <div key={i} className="my-2 rounded-lg border-l-2 border-teal-500 bg-teal-50/70 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-teal-900">
          {renderInline(line.slice(2))}
        </div>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 space-y-1 pl-4 text-[12.5px] leading-relaxed text-slate-700 list-disc">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 space-y-1 pl-4 text-[12.5px] leading-relaxed text-slate-700 list-decimal">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    blocks.push(
      <p key={i} className="my-1 text-[12.5px] leading-relaxed text-slate-700 first:mt-0 last:mb-0">
        {renderInline(line)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-0.5 break-words">{blocks}</div>;
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AiChatWidget() {
  const { user } = useAuth();
  const roleKey: Role | "PUBLIC" = user?.role || "PUBLIC";
  const displayRole = user ? roleLabel(user.role) : "Visitor";

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "faqs">("chat");
  const [input, setInput] = useState("");
  const [faqSearch, setFaqSearch] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [historyByRole, setHistoryByRole] = useState<Record<string, ChatMessage[]>>({});
  const idCounterRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  const welcomeMessage = useMemo<ChatMessage>(
    () => ({
      id: `welcome-${roleKey}`,
      role: "assistant",
      content: user
        ? `Hello **${user.fullName.split(" ")[0]}**! I'm **CarePoint AI**, scoped for your **${displayRole}** workspace.\n\nAsk me about workflows, live stats, invoices, diagnostics, or platform docs.`
        : `Welcome to **CarePoint AI**! I can help you book appointments, explore doctors & diagnostic tests, check branch hours, or learn how our portals work.`,
      sourceLabel: user ? `${displayRole} mode` : "Visitor mode",
      timestamp: "Now",
    }),
    [roleKey, user, displayRole]
  );

  const messages = useMemo(
    () => [welcomeMessage, ...(historyByRole[roleKey] || [])],
    [welcomeMessage, historyByRole, roleKey]
  );

  const faqQuery = useQuery({
    queryKey: ["ai", "faqs", roleKey],
    queryFn: () => api<AiFaqPayload>("/ai/faqs"),
    enabled: open,
    staleTime: 60_000,
    retry: 0,
  });

  const faqs = faqQuery.data?.faqs || LOCAL_FALLBACK_FAQS.PUBLIC;
  const quickPrompts = faqQuery.data?.quickPrompts || faqs.slice(0, 3).map((f) => f.question);
  const providerLabel = faqQuery.data?.provider?.label || "Smart FAQ Assistant";

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q)
    );
  }, [faqs, faqSearch]);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open, tab]);

  function nextId(prefix: string) {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  }

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    setTab("chat");
    setInput("");
    const userMsg: ChatMessage = {
      id: nextId("u"),
      role: "user",
      content: text,
      timestamp: nowTime(),
    };
    const priorHistory = historyByRole[roleKey] || [];
    const nextRoleHistory = [...priorHistory, userMsg];
    setHistoryByRole((prev) => ({ ...prev, [roleKey]: nextRoleHistory }));
    setSending(true);

    try {
      const response = await api<AiChatResponse>("/ai/chat", {
        method: "POST",
        body: {
          message: text,
          history: nextRoleHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        },
      });
      const assistantMsg: ChatMessage = {
        id: nextId("a"),
        role: "assistant",
        content: response.reply,
        sourceLabel: response.sourceLabel,
        actions: response.actions,
        suggestions: response.suggestions,
        timestamp: nowTime(),
      };
      setHistoryByRole((prev) => ({
        ...prev,
        [roleKey]: [...(prev[roleKey] || []), assistantMsg],
      }));
    } catch {
      const lower = text.toLowerCase();
      const matched = faqs.find(
        (f) => f.question.toLowerCase().includes(lower) || lower.split(" ").some((w) => w.length > 3 && f.question.toLowerCase().includes(w))
      );
      const fallbackMsg: ChatMessage = {
        id: nextId("a"),
        role: "assistant",
        content: matched
          ? `### ${matched.question}\n\n${matched.answer}`
          : `I'm currently in **offline FAQ mode** (backend API unreachable). Start the backend server (\`npm run dev\`) for live PostgreSQL insights and full AI chat.\n\nTry browsing the **FAQs** tab for instant ${displayRole} answers.`,
        sourceLabel: "Offline FAQ",
        actions: matched?.actions || [{ label: "Browse doctors", href: "/doctors" }],
        suggestions: faqs.slice(0, 3).map((f) => f.question),
        timestamp: nowTime(),
      };
      setHistoryByRole((prev) => ({
        ...prev,
        [roleKey]: [...(prev[roleKey] || []), fallbackMsg],
      }));
    } finally {
      setSending(false);
    }
  }

  function handleCopy(id: string, content: string) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  function handleReset() {
    setHistoryByRole((prev) => ({ ...prev, [roleKey]: [] }));
  }

  return (
    <>
      {open ? (
        <div
          role="dialog"
          aria-label="CarePoint AI Assistant"
          className="fixed right-3 bottom-[72px] z-[70] flex h-[min(600px,calc(100dvh-5.5rem))] w-[calc(100vw-1.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] animate-fade-up sm:right-6 sm:bottom-[86px] sm:h-[580px]"
        >
          {/* Header */}
          <div className="green-gradient flex shrink-0 items-center justify-between gap-3 px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
                <Bot className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold">CarePoint AI</p>
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase">
                    {displayRole}
                  </span>
                </div>
                <p className="truncate text-[10.5px] text-teal-50/85">{providerLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                href="/assistant"
                onClick={() => setOpen(false)}
                title="Open full AI Support page"
                aria-label="Open full AI Support page"
                className="rounded-lg px-2 py-1 text-[10px] font-semibold text-white/90 ring-1 ring-white/25 transition hover:bg-white/15"
              >
                Full page
              </Link>
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex shrink-0 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
            <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-slate-200/60 p-0.5">
              <button
                type="button"
                onClick={() => setTab("chat")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition",
                  tab === "chat" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" /> AI Chat
              </button>
              <button
                type="button"
                onClick={() => setTab("faqs")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition",
                  tab === "faqs" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <HelpCircle className="h-3.5 w-3.5" /> Role FAQs ({faqs.length})
              </button>
            </div>
          </div>

          {/* Body */}
          {tab === "chat" ? (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7fbfa] p-3.5">
                {messages.map((msg) => (
                  <div key={msg.id} className={cn("flex flex-col", msg.role === "user" ? "items-end" : "items-start")}>
                    <div
                      className={cn(
                        "max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-sm",
                        msg.role === "user"
                          ? "rounded-br-md bg-teal-700 text-[12.5px] leading-relaxed text-white"
                          : "rounded-bl-md border border-slate-200/80 bg-white text-slate-800"
                      )}
                    >
                      {msg.role === "assistant" ? <FormattedMessage content={msg.content} /> : <p className="break-words">{msg.content}</p>}

                      {msg.role === "assistant" && msg.actions && msg.actions.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                          {msg.actions.map((action) => (
                            <Link
                              key={`${msg.id}-${action.href}`}
                              href={action.href}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200/70 transition hover:bg-teal-100"
                            >
                              {action.label} <ArrowRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400">
                      <span>{msg.timestamp}</span>
                      {msg.sourceLabel ? <span>· {msg.sourceLabel}</span> : null}
                      {msg.role === "assistant" ? (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-0.5 text-slate-400 transition hover:text-teal-700"
                          aria-label="Copy response"
                        >
                          {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        </button>
                      ) : null}
                    </div>

                    {msg.role === "assistant" && msg.suggestions && msg.suggestions.length > 0 && msg.id === messages[messages.length - 1]?.id ? (
                      <div className="mt-2 flex w-full flex-wrap gap-1.5">
                        {msg.suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => sendMessage(suggestion)}
                            className="rounded-xl border border-teal-200/70 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-teal-800 transition hover:border-teal-400 hover:bg-teal-50"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}

                {messages.length <= 1 ? (
                  <div className="pt-1">
                    <p className="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">Quick questions</p>
                    <div className="flex flex-col gap-1.5">
                      {quickPrompts.slice(0, 4).map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-left text-[12px] font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-900"
                        >
                          <span className="truncate">{prompt}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {sending ? (
                  <div className="flex items-start">
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-500" />
                      <span className="ml-1 text-[11px] text-slate-400">Thinking…</span>
                    </div>
                  </div>
                ) : null}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex shrink-0 items-center gap-2 border-t border-slate-200/80 bg-white p-2.5"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask about ${displayRole.toLowerCase()} workflows…`}
                  className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:outline-none"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <SendHorizontal className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden bg-[#f7fbfa]">
              <div className="border-b border-slate-100 bg-white p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={faqSearch}
                    onChange={(e) => setFaqSearch(e.target.value)}
                    placeholder={`Search ${displayRole} FAQs…`}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {filteredFaqs.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">No matching FAQs found.</p>
                ) : (
                  filteredFaqs.map((faq) => {
                    const expanded = expandedFaqId === faq.id;
                    return (
                      <div key={faq.id} className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                        <button
                          type="button"
                          onClick={() => setExpandedFaqId(expanded ? null : faq.id)}
                          className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] font-semibold tracking-wider text-teal-700 uppercase">{faq.category}</span>
                            <p className="mt-0.5 text-[12.5px] font-semibold text-slate-800">{faq.question}</p>
                          </div>
                          <Sparkles className={cn("mt-1 h-3.5 w-3.5 shrink-0 transition", expanded ? "text-teal-600" : "text-slate-300")} />
                        </button>
                        {expanded ? (
                          <div className="border-t border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
                            <FormattedMessage content={faq.answer} />
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => sendMessage(faq.question)}
                                className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-teal-800"
                              >
                                <MessageSquare className="h-3 w-3" /> Ask in chat
                              </button>
                              {faq.actions?.map((action) => (
                                <Link
                                  key={action.href}
                                  href={action.href}
                                  onClick={() => setOpen(false)}
                                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-800 ring-1 ring-slate-200 transition hover:bg-teal-50"
                                >
                                  {action.label} <ArrowRight className="h-3 w-3" />
                                </Link>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Footer disclaimer */}
          <div className="shrink-0 border-t border-slate-100 bg-white px-3 py-1.5 text-center text-[10px] text-slate-400">
            AI guidance only · Not a substitute for professional medical advice.
          </div>
        </div>
      ) : null}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI assistant" : "Open CareGuid AI assistant"}
        className="green-gradient fixed right-4 bottom-4 z-[70] flex h-12 items-center gap-2 rounded-full px-4 text-white shadow-[0_12px_32px_-8px_rgba(15,118,110,0.6)] ring-1 ring-white/20 transition hover:scale-[1.03] active:scale-[0.98] sm:right-6 sm:bottom-6 sm:h-13 sm:px-5"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <span className="relative flex h-5 w-5 items-center justify-center">
              <Sparkles className="h-4 w-4" />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-lime-300 ring-2 ring-teal-800" />
            </span>
            <span className="text-xs font-semibold tracking-tight sm:text-sm">AI Help</span>
          </>
        )}
      </button>
    </>
  );
}
