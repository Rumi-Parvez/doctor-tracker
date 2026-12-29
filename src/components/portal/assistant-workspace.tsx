"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  HelpCircle,
  RotateCcw,
  Search,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Card, PageHeader } from "@/components/ui-kit";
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

const DEFAULT_FAQS: AiFaqItem[] = [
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
    id: "invoices",
    category: "Billing & Invoices",
    question: "How do I download or print my invoice receipt?",
    answer:
      "Open **Invoices** inside your role portal, click **View** on any invoice, then click **Print / Save PDF**. Each receipt includes doctor instructions, itemized totals, payment history, and digital signature blocks.",
    actions: [{ label: "Sign in", href: "/login" }],
  },
  {
    id: "branches",
    category: "Branches & Hours",
    question: "Where are CarePoint branches located?",
    answer:
      "- **Dhanmondi:** House 12, Road 5, Dhaka (08:00 – 22:00)\n- **Gulshan:** House 45, Road 11, Gulshan-1, Dhaka (08:00 – 22:00)\n- **Chattogram:** 210 CDA Avenue, Nasirabad (09:00 – 21:00)",
    actions: [{ label: "View branches", href: "/branches" }],
  },
];

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) tokens.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(<strong key={key++} className="font-semibold text-slate-900">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(<code key={key++} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-teal-800">{token.slice(1, -1)}</code>);
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const internal = href.startsWith("/") && !href.startsWith("//");
        tokens.push(
          internal ? (
            <Link key={key++} href={href} className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-900">
              {label}
            </Link>
          ) : (
            <span key={key++} className="font-semibold text-teal-700">{label}</span>
          )
        );
      } else {
        tokens.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) tokens.push(text.slice(lastIndex));
  return tokens;
}

function FormattedMarkdown({ content }: { content: string }) {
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
      blocks.push(<h4 key={i} className="mt-3 mb-1 text-sm font-semibold text-slate-900 first:mt-0">{renderInline(line.slice(4))}</h4>);
      i += 1;
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(
        <div key={i} className="my-2 rounded-xl border-l-2 border-teal-500 bg-teal-50/70 px-3 py-2 text-xs leading-relaxed text-teal-900">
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
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          {items.map((item, idx) => <li key={idx}>{renderInline(item)}</li>)}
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
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          {items.map((item, idx) => <li key={idx}>{renderInline(item)}</li>)}
        </ol>
      );
      continue;
    }
    blocks.push(<p key={i} className="my-1 text-sm leading-relaxed text-slate-700 first:mt-0 last:mb-0">{renderInline(line)}</p>);
    i += 1;
  }

  return <div className="space-y-0.5 break-words">{blocks}</div>;
}

function timeStamp() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function AssistantWorkspace({ compactHeader = false }: { compactHeader?: boolean }) {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const roleKey: Role | "PUBLIC" = user?.role || "PUBLIC";
  const displayRole = user ? roleLabel(user.role) : "Visitor";

  const [input, setInput] = useState(initialQuery);
  const [faqSearch, setFaqSearch] = useState("");
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [historyByRole, setHistoryByRole] = useState<Record<string, ChatMessage[]>>({});
  const counterRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  const faqQuery = useQuery({
    queryKey: ["ai", "faqs", roleKey],
    queryFn: () => api<AiFaqPayload>("/ai/faqs"),
    staleTime: 60_000,
    retry: 0,
  });

  const faqs = faqQuery.data?.faqs || DEFAULT_FAQS;
  const quickPrompts = faqQuery.data?.quickPrompts || faqs.slice(0, 4).map((f) => f.question);
  const providerLabel = faqQuery.data?.provider?.label || "Google AI · CarePoint Knowledge Base";

  const welcomeMessage = useMemo<ChatMessage>(
    () => ({
      id: `welcome-${roleKey}`,
      role: "assistant",
      content: user
        ? `Hello **${user.fullName.split(" ")[0]}**! Welcome to **CarePoint AI Support** in **${displayRole}** mode.\n\nAsk me anything about your workflows, live stats, invoices, lab reports, appointments, or system documentation.`
        : `Welcome to **CarePoint AI Support**! Ask me how to book appointments, compare branches, explore diagnostic tests, print invoices, or use any of our 8 role-based portals.`,
      sourceLabel: providerLabel,
      timestamp: "Now",
    }),
    [roleKey, user, displayRole, providerLabel]
  );

  const messages = useMemo(
    () => [welcomeMessage, ...(historyByRole[roleKey] || [])],
    [welcomeMessage, historyByRole, roleKey]
  );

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
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function nextId(prefix: string) {
    counterRef.current += 1;
    return `${prefix}-${counterRef.current}`;
  }

  async function sendMessage(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;
    setInput("");

    const userMsg: ChatMessage = { id: nextId("u"), role: "user", content: text, timestamp: timeStamp() };
    const prior = historyByRole[roleKey] || [];
    const nextHistory = [...prior, userMsg];
    setHistoryByRole((prev) => ({ ...prev, [roleKey]: nextHistory }));
    setSending(true);

    try {
      const data = await api<AiChatResponse>("/ai/chat", {
        method: "POST",
        body: {
          message: text,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        },
      });
      const assistantMsg: ChatMessage = {
        id: nextId("a"),
        role: "assistant",
        content: data.reply,
        sourceLabel: data.sourceLabel,
        actions: data.actions,
        suggestions: data.suggestions,
        timestamp: timeStamp(),
      };
      setHistoryByRole((prev) => ({ ...prev, [roleKey]: [...(prev[roleKey] || []), assistantMsg] }));
    } catch {
      const lower = text.toLowerCase();
      const matched = faqs.find((f) => f.question.toLowerCase().includes(lower) || lower.split(" ").some((w) => w.length > 3 && f.question.toLowerCase().includes(w)));
      const fallbackMsg: ChatMessage = {
        id: nextId("a"),
        role: "assistant",
        content: matched
          ? `### ${matched.question}\n\n${matched.answer}`
          : `I'm currently in **offline FAQ mode** because the backend API is unreachable. Start the backend server (\`npm run dev\`) to enable live PostgreSQL insights and Google AI responses.`,
        sourceLabel: "Offline FAQ",
        actions: matched?.actions || [{ label: "Browse doctors", href: "/doctors" }],
        suggestions: faqs.slice(0, 3).map((f) => f.question),
        timestamp: timeStamp(),
      };
      setHistoryByRole((prev) => ({ ...prev, [roleKey]: [...(prev[roleKey] || []), fallbackMsg] }));
    } finally {
      setSending(false);
    }
  }

  function handleCopy(id: string, content: string) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  }

  return (
    <div>
      {!compactHeader ? (
        <PageHeader
          eyebrow="CarePoint AI Support"
          title="AI Assistant & Role-Based Help"
          description={`Get instant, formatted guidance tailored for your ${displayRole} workspace — powered by Google GenAI and live CarePoint records.`}
        />
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        {/* Left Sidebar: Status, Quick Prompts & FAQs */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <span className="green-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm">
                <Bot className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">CarePoint AI</p>
                <p className="truncate text-xs text-teal-700">{providerLabel}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200/70">
                <ShieldCheck className="h-3.5 w-3.5" /> {displayRole} scope
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                <Sparkles className="h-3.5 w-3.5" /> Ready
              </span>
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Quick prompts</p>
            <div className="mt-3 space-y-2">
              {quickPrompts.slice(0, 5).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900"
                >
                  <span className="line-clamp-2">{prompt}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                </button>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <HelpCircle className="h-3.5 w-3.5 text-teal-600" /> {displayRole} FAQs
              </p>
              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder="Search FAQs..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto">
              {filteredFaqs.map((faq) => {
                const open = expandedFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedFaqId(open ? null : faq.id)}
                      className="flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition hover:bg-slate-50"
                    >
                      <span className="text-xs font-semibold text-slate-800">{faq.question}</span>
                      <Sparkles className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", open ? "text-teal-600" : "text-slate-300")} />
                    </button>
                    {open ? (
                      <div className="bg-slate-50/60 px-4 pb-3">
                        <FormattedMarkdown content={faq.answer} />
                        <button
                          type="button"
                          onClick={() => sendMessage(faq.question)}
                          className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800"
                        >
                          Ask in chat <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Main Chat Pane */}
        <Card className="flex h-[min(700px,calc(100dvh-11rem))] min-h-[480px] flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white px-4 py-3 sm:px-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">Live Support Chat</p>
              <p className="text-[11px] text-slate-400">Role-aware guidance · Safe medical education disclaimer applies</p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryByRole((prev) => ({ ...prev, [roleKey]: [] }))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[#f7fbfa] p-4 sm:p-5">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex flex-col", msg.role === "user" ? "items-end" : "items-start")}>
                <div
                  className={cn(
                    "max-w-[92%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[82%]",
                    msg.role === "user"
                      ? "rounded-br-md bg-teal-700 text-sm leading-relaxed text-white"
                      : "rounded-bl-md border border-slate-200/80 bg-white text-slate-800"
                  )}
                >
                  {msg.role === "assistant" ? <FormattedMarkdown content={msg.content} /> : <p className="break-words">{msg.content}</p>}

                  {msg.role === "assistant" && msg.actions?.length ? (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-2.5">
                      {msg.actions.map((action) => (
                        <Link
                          key={`${msg.id}-${action.href}`}
                          href={action.href}
                          className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70 transition hover:bg-teal-100"
                        >
                          {action.label} <ArrowRight className="h-3 w-3" />
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-1 flex items-center gap-2 px-1 text-[10.5px] text-slate-400">
                  <span>{msg.timestamp}</span>
                  {msg.sourceLabel ? <span>· {msg.sourceLabel}</span> : null}
                  {msg.role === "assistant" ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 transition hover:text-teal-700"
                      aria-label="Copy response"
                    >
                      {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    </button>
                  ) : null}
                </div>

                {msg.role === "assistant" && msg.suggestions?.length && msg.id === messages[messages.length - 1]?.id ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => sendMessage(suggestion)}
                        className="rounded-xl border border-teal-200/70 bg-white px-3 py-1.5 text-left text-xs font-medium text-teal-800 transition hover:border-teal-400 hover:bg-teal-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
                  <span className="ml-1.5 text-xs text-slate-400">CarePoint AI is thinking…</span>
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
            className="flex shrink-0 items-center gap-2.5 border-t border-slate-200/80 bg-white p-3 sm:p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask CarePoint AI about ${displayRole.toLowerCase()} workflows, invoices, appointments…`}
              className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:outline-none"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45 sm:px-5"
            >
              <SendHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
