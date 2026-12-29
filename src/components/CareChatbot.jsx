import React, { useState } from 'react';
import {
  Bot,
  ExternalLink,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Video,
  X,
} from 'lucide-react';

const QUICK_PROMPTS = [
  'Neurosurgeon in India',
  'AIG Hospitals Hyderabad robotic surgery',
  '3-day trip from Ireland to Hyderabad',
  'Best doctor for knee replacement?',
];

export default function CareChatbot({
  treatments,
  hospitals,
  onSelectTreatment,
  onBookVirtual,
  onOpenPlanner,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! Ask me for any specialist (e.g., Neurosurgeon, Cardiac, Transplant, Robotic), hospital (e.g., AIG Hospitals Hyderabad), or a 3-day trip from Ireland/UK.',
      suggestedAction: null,
      consultAction: null,
      hospitalLink: null,
      hospitalName: null,
      deskPhone: null,
    },
  ]);

  async function sendMessage(text) {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            data.reply ||
            'Please try asking about a specific specialist, hospital, or travel plan.',
          suggestedAction: data.suggestedAction || null,
          consultAction: data.consultAction || null,
          hospitalLink: data.hospitalLink || null,
          hospitalName: data.hospitalName || null,
          deskPhone: data.deskPhone || null,
          partnerLinks: data.partnerLinks || [],
          livePlaces: data.livePlaces || [],
          webSources: data.webSources || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'I can help you compare surgery budgets, book a virtual doctor consult, or plan flights, Ola/Uber/Rapido rides, and recovery hotels.',
          suggestedAction: { type: 'open_planner', label: 'Open Unified Planner' },
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleAction(action) {
    if (!action) return;
    const t = action.treatmentId
      ? treatments.find((item) => item.id === action.treatmentId)
      : null;
    const h = t ? hospitals.find((item) => item.id === t.hospitalId) : null;

    if (action.type === 'book_virtual' && t && onBookVirtual) {
      onBookVirtual(t, h);
      setOpen(false);
      return;
    }
    if (action.type === 'plan_treatment' && t) {
      onSelectTreatment(t, h);
      setOpen(false);
      return;
    }
    onOpenPlanner();
    setOpen(false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2.5 rounded-full bg-[#0B3B36] px-5 py-3.5 text-sm font-semibold text-white shadow-xl ring-2 ring-amber-400/50 transition hover:scale-105 hover:bg-[#0F524B]"
        >
          <MessageCircle className="h-5 w-5 text-amber-300" />
          <span>Ask Care &amp; Budget AI</span>
        </button>
      ) : (
        <div className="flex h-[520px] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#0B3B36] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10">
                <Bot className="h-4 w-4 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-bold">MedBridge Care AI</div>
                <div className="text-[10px] text-teal-200">
                  Doctors • Hospitals • PA Desk • Budgets
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-teal-100 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF9F6] p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0B3B36] text-white'
                      : 'border border-slate-200 bg-white text-slate-800 shadow-xs'
                  }`}
                >
                  {m.text}
                </div>

                {m.role === 'assistant' &&
                  (m.consultAction ||
                    m.suggestedAction ||
                    m.hospitalLink ||
                    m.deskPhone ||
                    (m.partnerLinks && m.partnerLinks.length > 0)) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.consultAction && (
                        <button
                          type="button"
                          onClick={() => handleAction(m.consultAction)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#0B3B36] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#0F524B]"
                        >
                          <Video className="h-3 w-3 text-amber-300" />
                          {m.consultAction.label}
                        </button>
                      )}
                      {m.suggestedAction && (
                        <button
                          type="button"
                          onClick={() => handleAction(m.suggestedAction)}
                          className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                        >
                          <Sparkles className="h-3 w-3" />
                          {m.suggestedAction.label}
                        </button>
                      )}
                      {m.hospitalLink && (
                        <a
                          href={m.hospitalLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-teal-900 hover:border-teal-600"
                        >
                          Hospital Desk
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {m.deskPhone && (
                        <a
                          href={`tel:${m.deskPhone}`}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-teal-600"
                        >
                          <Phone className="h-3 w-3 text-teal-700" />
                          Call PA
                        </a>
                      )}
                      {(m.partnerLinks || []).map((partner) => (
                        <a
                          key={partner.label}
                          href={partner.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-900 hover:border-teal-600"
                        >
                          {partner.label}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                      {(m.livePlaces || []).map((place) => (
                        <a
                          key={place.id}
                          href={place.mapsUrl || place.website || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-900 hover:border-emerald-600"
                        >
                          <span>
                            {place.rating ? `★ ${place.rating} ` : ''}
                            {place.name}
                          </span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                      {(m.webSources || []).map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:border-teal-600"
                        >
                          {src.title}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                    </div>
                  )}
              </div>
            ))}
            {loading && (
              <div className="text-[11px] font-medium text-slate-400">
                Checking doctors, hospitals &amp; budgets...
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendMessage(qp)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-800"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. Neurosurgeon, AIG Hyderabad, Ireland..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-[#0B3B36] p-2 text-white hover:bg-[#0F524B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
