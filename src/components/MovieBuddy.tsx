import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, User, RefreshCw, Film } from "lucide-react";
import { ChatMessage } from "../types";
import { motion } from "motion/react";

export default function MovieBuddy() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "سلام! من دستیار هوشمند سینمایی شما در MovieBaz هستم. چه فیلم یا سریالی دوست داری تماشا کنی؟ بگید تا فیلم ایده‌آل روحیه و سلیقه‌تون رو براتون پیدا کنم! 🍿🎬",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const quickPrompts = [
    "معرفی فیلم شبیه Interstellar",
    "فیلم کمدی سرگرم‌کننده دنیا",
    "فیلم‌های برتر کریستوفر نولان",
    "ترسناک‌ترین فیلم‌های ۲۰۲۳"
  ];

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/movie-buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg].slice(-8) // Send recent message slice to preserve token weight
        })
      });

      if (!response.ok) throw new Error("Server error responding back");
      const data = await response.json();

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: "ai",
        text: data.text,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error("AI error:", err);
      // Fallback helper response
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: "ai",
        text: "ای واای! در اتصال من به شبکه سینمایی موقت مشکلی پیش اومد. ولی نگران نباش، فیلم‌های برتر مثل 'Inception'، 'The Dark Knight' و عناوینی مثل 'Breaking Bad' همواره جزء شاهکارهای جهان هستند که من به شدت دیدنشون رو پیشنهاد می‌کنم! باز هم تلاش کنید تا با هم صحبت کنیم. ❤️",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: "welcome-fresh",
        sender: "ai",
        text: "گفتگو ریست شد! من آماده‌ام تا دوباره با هم درباره دنیای بی‌نظیر سینما گپ بزنیم. 🍿",
        timestamp: new Date(),
      }
    ]);
  };

  return (
    <div id="ai-movie-buddy-container" className="flex-1 flex flex-col h-full bg-[#0a0b10] overflow-hidden">
      {/* Mini Top Header for chat space */}
      <div className="px-5 py-3.5 bg-[#0f1016] border-b border-white/[0.04] flex items-center justify-between">
        <button 
          onClick={handleClearChat}
          className="p-1.5 bg-white/[0.04] hover:bg-white/[0.1] text-gray-400 rounded-lg hover:text-white transition-all cursor-pointer"
          title="شروع مجدد گپ"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2" dir="rtl">
          <div className="p-2 bg-gradient-to-tr from-rose-600 to-rose-400 text-white rounded-xl shadow-lg shadow-rose-600/20">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-white">دستیار سینمایی هوشمند</h4>
            <span className="text-[9px] text-emerald-400 flex items-center gap-1 justify-end">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              <span>پاسخگویی آنلاین با هوش مصنوعی</span>
            </span>
          </div>
        </div>
      </div>

      {/* Messages container workspace */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 scroll-smooth">
        {messages.map((m) => {
          const isUser = m.sender === "user";
          return (
            <div 
              key={m.id} 
              className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
            >
              {/* Profile Bubble Avatar */}
              <div className={`p-1.5 rounded-xl text-white ${isUser ? "bg-white/10" : "bg-rose-600"} shrink-0 mt-0.5`}>
                {isUser ? <User className="w-3.5 h-3.5" /> : <Film className="w-3.5 h-3.5" />}
              </div>

              {/* Message Bubble Item */}
              <div className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[11.5px] leading-relaxed text-right border transition-all ${
                isUser 
                  ? "bg-[#181922] border-white/5 text-gray-200 rounded-tr-none" 
                  : "bg-[#201015]/60 border-rose-900/30 text-rose-100/95 rounded-tl-none font-medium"
              }`} dir="rtl">
                {m.text}
              </div>
            </div>
          );
        })}

        {/* AI Typing Indicator */}
        {loading && (
          <div className="flex items-center gap-2.5 flex-row">
            <div className="p-1.5 rounded-xl bg-rose-600 text-white shrink-0">
              <Film className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="bg-[#201015]/40 border border-rose-950/20 px-4 py-2.5 rounded-2xl rounded-tl-none">
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce" />
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Quick Prompts Suggestions pills */}
      <div className="px-4 py-2 bg-gradient-to-t from-[#0d0e14] to-transparent overflow-x-auto whitespace-nowrap flex gap-2 scrollbar-none" dir="rtl">
        {quickPrompts.map((p, idx) => (
          <button 
            key={idx}
            onClick={() => handleSendMessage(p)}
            className="flex-shrink-0 px-3 py-1.5 bg-white/[0.04] border border-white/[0.06] text-gray-300 text-[10px] rounded-full hover:bg-rose-900/20 hover:border-rose-900/40 active:scale-95 transition-all cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input panel block */}
      <form 
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(input);
        }}
        className="p-3 bg-[#0d0e14] border-t border-white/[0.04] flex items-center gap-2"
        dir="rtl"
      >
        <input 
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="به فارسی بنویسید (مثلا: پیشنهاد فیلم کمدی)..."
          className="flex-1 bg-[#151620] border border-white/5 rounded-2xl px-4 py-3 text-xs text-gray-200 text-right outline-none focus:border-rose-600 focus:placeholder:opacity-30 transition-all placeholder:text-gray-500"
        />
        <button 
          type="submit" 
          disabled={!input.trim() || loading}
          className="p-3 bg-rose-600 hover:bg-rose-500 disabled:opacity-30 active:scale-95 text-white rounded-2xl shadow-lg shadow-rose-600/10 hover:shadow-rose-600/25 transition-all shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4 -rotate-90 ml-0.5" />
        </button>
      </form>
    </div>
  );
}
