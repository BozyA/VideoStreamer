"use client";

import { useEffect, useRef, useState } from "react";
import { api, getToken, WS_URL } from "@/lib/api";
import { useAuth } from "@/lib/store";
import type { ChatMessage } from "@/lib/types";
import { compactNumber } from "@/lib/utils";

interface ChatItem {
  id: number | string;
  username: string;
  content: string;
  created_at: string;
}

export function LiveChat({ matchId }: { matchId: number }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [draft, setDraft] = useState("");
  const [viewers, setViewers] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .chatHistory(matchId)
      .then((hist: ChatMessage[]) => {
        if (!cancelled) setMessages(hist);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  useEffect(() => {
    const token = getToken();
    const url = `${WS_URL}/api/chat/ws/${matchId}${token ? `?token=${token}` : ""}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      const data = JSON.parse(ev.data);
      if (data.type === "message") {
        setMessages((prev) => [
          ...prev.slice(-199),
          {
            id: data.id,
            username: data.username,
            content: data.content,
            created_at: data.created_at,
          },
        ]);
      } else if (data.type === "viewers") {
        setViewers(data.count);
      }
    };

    return () => ws.close();
  }, [matchId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)
      return;
    wsRef.current.send(JSON.stringify({ content: text }));
    setDraft("");
  }

  return (
    <div className="card flex h-[560px] flex-col lg:h-full">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-white">Live Chat</h3>
          <span
            className={`h-2 w-2 rounded-full ${connected ? "bg-brand-400" : "bg-slate-600"}`}
          />
        </div>
        {viewers !== null && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <span className="live-dot animate-pulse" /> {compactNumber(viewers)} watching
          </span>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            Be the first to say something 👋
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="animate-fade-up text-sm">
            <span className="font-semibold text-brand-300">{m.username}</span>
            <span className="ml-2 text-slate-300">{m.content}</span>
          </div>
        ))}
      </div>

      <form onSubmit={send} className="border-t border-white/5 p-3">
        {user ? (
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Send a message…"
              maxLength={500}
              className="input py-2.5"
            />
            <button type="submit" className="btn-primary px-4">
              Send
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">
            <a href="/login" className="font-semibold text-brand-400 hover:underline">
              Log in
            </a>{" "}
            to join the conversation.
          </p>
        )}
      </form>
    </div>
  );
}
