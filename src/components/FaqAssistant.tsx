"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";

const presetAnswers: Record<string, string> = {
  "How are decisions made?":
    "Each product processor applies its own pricing and eligibility thresholds. The rule chain records a pass, fail, or referral reason for every evaluated rule.",
  "What does a referral mean?":
    "A referral needs a human underwriter review. Underwriters can approve or decline it and add a note to the permanent audit trail.",
  "How is the monthly payment estimated?":
    "The preview uses the selected product APR, loan amount, and term to calculate an estimated monthly instalment. Final eligibility also includes existing monthly debt.",
  "Where is my application stored?":
    "The workspace uses MongoDB Atlas when configured and reachable. Otherwise it falls back to the local JSON preview store; the current mode is shown in the header and profile.",
};

function getSmartReply(query: string): string {
  const exact = presetAnswers[query];
  if (exact) return exact;

  const q = query.toLowerCase();
  if (q.includes("dti") || q.includes("debt")) {
    return "Debt-to-Income (DTI) is (Existing Monthly Debt + Estimated EMI) ÷ Total Monthly Income. Limits are 40% for Personal, 38% for Auto, and 36% for Home loans.";
  }
  if (q.includes("ltv") || q.includes("collateral")) {
    return "Loan-to-Value (LTV) applies to secured Auto and Home loans and must stay at or below 80% of the estimated collateral value.";
  }
  if (q.includes("credit") || q.includes("score")) {
    return "Minimum credit scores are 650 (Personal), 620 (Auto), and 680 (Home). Scores of 740+ qualify for the lowest base APR with zero score surcharge.";
  }
  if (q.includes("personal") || q.includes("auto") || q.includes("home")) {
    return "Personal loans start at 10.9% APR (12–60 mos), Auto loans at 7.4% APR (12–84 mos), and Home loans at 5.9% APR (60–360 mos). Check the Loan Products page for full rules.";
  }
  if (q.includes("refer") || q.includes("underwriter")) {
    return "Borderline applications are flagged 'Refer to Underwriter' so an Underwriter can review the full audit log and approve or decline with a permanent note.";
  }
  if (q.includes("emi") || q.includes("payment") || q.includes("installment") || q.includes("instalment")) {
    return "You can simulate monthly instalments, total interest, and DTI impact anytime in the EMI Calculator tab without creating an application.";
  }
  if (q.includes("store") || q.includes("mongo") || q.includes("database") || q.includes("save")) {
    return "Applications persist to MongoDB Atlas automatically when connected, or fall back seamlessly to the local JSON store.";
  }

  return "I can help with loan eligibility rules (DTI, LTV, credit score), APR pricing, underwriter referrals, EMI estimates, or storage status. Try asking about one of those!";
}

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
}

const welcomeMessage: ChatMessage = {
  id: "welcome",
  sender: "assistant",
  text: "Hi! I’m the LendingLab AI assistant. Ask a question below or pick a quick topic to explore.",
};

export function FaqAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking, streamingText, open]);

  function askQuestion(rawQuestion: string) {
    const clean = rawQuestion.trim();
    if (!clean || thinking) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setThinking(true);
    setStreamingText("");

    const fullReply = getSmartReply(clean);
    const words = fullReply.split(" ");

    let streamTimer: number | undefined;
    const thinkTimer = window.setTimeout(() => {
      setThinking(false);
      let index = 0;

      streamTimer = window.setInterval(() => {
        index += 1;
        setStreamingText(words.slice(0, index).join(" "));
        if (index >= words.length) {
          if (streamTimer !== undefined) window.clearInterval(streamTimer);
          setStreamingText("");
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              sender: "assistant",
              text: fullReply,
            },
          ]);
        }
      }, 28);
    }, 450);

    return () => {
      window.clearTimeout(thinkTimer);
      if (streamTimer !== undefined) window.clearInterval(streamTimer);
    };
  }

  function resetChat() {
    if (thinking) return;
    setMessages([welcomeMessage]);
    setStreamingText("");
    setDraft("");
  }

  return (
    <div className="faq-assistant">
      {open && (
        <section
          className="faq-panel flex flex-col overflow-hidden transition-all duration-200 ease-out"
          aria-label="LendingLab AI assistant"
          aria-live="polite"
        >
          <header>
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Bot size={16} />
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400"
                  title="Online"
                />
              </span>
              <div>
                <strong className="inline-flex items-center gap-1.5">
                  LendingLab Copilot
                  <Sparkles
                    size={13}
                    className={`text-emerald-600 ${
                      thinking ? "animate-spin" : ""
                    }`}
                  />
                </strong>
                <small>
                  {thinking
                    ? "Analyzing policy rules…"
                    : "Online · Instant policy & EMI help"}
                </small>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 1 && (
                <button
                  type="button"
                  className="faq-close"
                  onClick={resetChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  <RotateCcw size={14} />
                </button>
              )}
              <button
                type="button"
                className="faq-close"
                onClick={() => setOpen(false)}
                aria-label="Close help"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* Chat Thread */}
          <div
            ref={scrollRef}
            className="flex max-h-60 flex-col gap-2.5 overflow-y-auto px-3.5 py-3 text-xs leading-relaxed"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[88%] rounded-2xl px-3 py-2 ${
                  msg.sender === "user"
                    ? "self-end rounded-br-sm bg-emerald-600 text-white shadow-xs"
                    : "self-start rounded-bl-sm border border-slate-200/80 bg-slate-50 text-slate-700"
                }`}
              >
                {msg.text}
              </div>
            ))}

            {thinking && (
              <div
                className="inline-flex w-fit items-center gap-1.5 self-start rounded-2xl rounded-bl-sm border border-slate-200/80 bg-slate-50 px-3.5 py-2.5"
                aria-label="Assistant is typing"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.25s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.12s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce" />
              </div>
            )}

            {!thinking && streamingText && (
              <div className="max-w-[88%] self-start rounded-2xl rounded-bl-sm border border-slate-200/80 bg-slate-50 px-3 py-2 text-slate-700">
                {streamingText}
                <span className="ml-0.5 inline-block h-3 w-1 animate-pulse bg-emerald-600 align-middle" />
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="faq-options border-t border-slate-100 pt-2">
            {Object.keys(presetAnswers).map((question) => (
              <button
                type="button"
                key={question}
                disabled={thinking}
                onClick={() => askQuestion(question)}
              >
                {question}
              </button>
            ))}
          </div>

          {/* Custom Question Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(draft);
            }}
            className="flex items-center gap-1.5 border-t border-slate-200/80 bg-white px-3 py-2"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about DTI, LTV, APR, referrals…"
              disabled={thinking}
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={thinking || !draft.trim()}
              aria-label="Send question"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-45"
            >
              <Send size={13} />
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        className="faq-launcher"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close help assistant" : "Open help assistant"}
      >
        <MessageCircle size={19} />
        <span>Ask AI</span>
      </button>
    </div>
  );
}