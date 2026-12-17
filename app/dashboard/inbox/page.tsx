'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Bot,
  Send,
  User,
  RefreshCw,
  Search,
  MessageSquareDashed,
  Sparkles,
  CheckCircle2,
  Clock,
  Inbox,
} from 'lucide-react';

type Conversation = {
  id: string;
  customer_external_id: string;
  last_message: string | null;
  ai_enabled: boolean;
  updated_at: string;
};

type Message = {
  id: string;
  conversation_id: string;
  sender_type: 'customer' | 'ai' | 'agent';
  content: string;
  created_at: string;
};

const filterTabs = ['সব চ্যাট', 'AI চালু', 'AI বন্ধ'] as const;

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<(typeof filterTabs)[number]>('সব চ্যাট');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function fetchConversations() {
    setLoading(true);
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });

    if (data) {
      setConversations(data as Conversation[]);
      if (!selectedConv && data.length > 0) {
        setSelectedConv(data[0] as Conversation);
      }
    }
    setLoading(false);
  }

  async function fetchMessages(conversationId: string) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data as Message[]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (!selectedConv) return;
    fetchMessages(selectedConv.id);

    const channel = supabase
      .channel(`messages-${selectedConv.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConv.id}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === (payload.new as Message).id)) return prev;
            return [...prev, payload.new as Message];
          });
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConv?.id]);

  async function toggleAI() {
    if (!selectedConv) return;
    const newValue = !selectedConv.ai_enabled;

    const { error } = await supabase
      .from('conversations')
      .update({ ai_enabled: newValue })
      .eq('id', selectedConv.id);

    if (!error) {
      const updated = { ...selectedConv, ai_enabled: newValue };
      setSelectedConv(updated);
      setConversations((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedConv || !replyText.trim() || sending) return;

    setSending(true);
    const res = await fetch('/api/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: selectedConv.id,
        content: replyText.trim(),
      }),
    });

    if (res.ok) {
      setReplyText('');
      fetchMessages(selectedConv.id);
      fetchConversations();
    } else {
      alert('মেসেজ পাঠাতে সমস্যা হয়েছে।');
    }
    setSending(false);
  }

  const filteredConversations = conversations.filter((c) => {
    const matchSearch =
      c.customer_external_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.last_message || '').toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchSearch) return false;
    if (activeFilter === 'AI চালু') return c.ai_enabled;
    if (activeFilter === 'AI বন্ধ') return !c.ai_enabled;
    return true;
  });

  return (
    <div className="h-[calc(100vh-6.5rem)] flex bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* কলাম ১: কনভার্সেশন লিস্ট */}
      <div className="w-80 border-r border-slate-200/80 flex flex-col shrink-0 bg-white">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-900 text-sm">মেসেজসমূহ</h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {conversations.length}
              </span>
            </div>
            <button
              onClick={fetchConversations}
              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* সার্চ বার */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="কাস্টমার বা মেসেজ খুঁজুন..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
            />
          </div>

          {/* ফিল্টার ট্যাব */}
          <div className="flex gap-1 bg-slate-100/80 p-1 rounded-xl">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                className={`flex-1 text-[11px] font-semibold py-1.5 rounded-lg transition ${
                  activeFilter === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* চ্যাট লিস্ট */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex gap-3 p-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 bg-slate-100 rounded w-2/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center justify-center h-full">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3 text-slate-400">
                <Inbox className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700 mb-1">
                কোনো মেসেজ নেই
              </p>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[210px]">
                Meta Webhook-এ কাস্টমার মেসেজ পাঠালে সেগুলো রিয়েল-টাইমে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedConv(conv)}
                className={`w-full text-left px-4 py-3.5 border-b border-slate-100 hover:bg-slate-50 transition flex items-start gap-3 ${
                  selectedConv?.id === conv.id
                    ? 'bg-indigo-50/60 border-l-4 border-l-indigo-600'
                    : ''
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-600 font-semibold text-xs shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-semibold text-xs text-slate-900 truncate">
                      {conv.customer_external_id}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold shrink-0 ${
                        conv.ai_enabled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {conv.ai_enabled ? 'AI ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {conv.last_message || 'কোনো মেসেজ নেই'}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* কলাম ২: চ্যাট উইন্ডো */}
      <div className="flex-1 flex flex-col bg-[#F8FAFC] min-w-0">
        {!selectedConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center mb-4">
              <MessageSquareDashed className="w-8 h-8 text-indigo-500" />
            </div>
            <h3 className="text-base font-bold text-slate-800 mb-1">
              একটি কনভার্সেশন সিলেক্ট করুন
            </h3>
            <p className="text-xs text-slate-500 max-w-sm leading-relaxed mb-5">
              বাম পাশের তালিকা থেকে যেকোনো কাস্টমারের চ্যাটে ক্লিক করে AI রিপ্লাই মনিটর করুন বা নিজে উত্তর পাঠান।
            </p>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
              <span className="px-3 py-1.5 rounded-full bg-white border border-slate-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Messenger প্রস্তুত
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white border border-slate-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                WhatsApp প্রস্তুত
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white border border-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                AI Auto-Order
              </span>
            </div>
          </div>
        ) : (
          <>
            {/* চ্যাট হেডার */}
            <div className="px-5 py-3.5 bg-white border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {selectedConv.customer_external_id}
                  </h3>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    সর্বশেষ আপডেট:{' '}
                    {new Date(selectedConv.updated_at).toLocaleTimeString('bn-BD', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              <button
                onClick={toggleAI}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition shadow-sm ${
                  selectedConv.ai_enabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                <Bot className="w-4 h-4" />
                {selectedConv.ai_enabled ? 'AI চালু আছে' : 'AI বন্ধ আছে'}
              </button>
            </div>

            {/* মেসেজ এরিয়া */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map((msg) => {
                const isCustomer = msg.sender_type === 'customer';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-md px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                        isCustomer
                          ? 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-sm'
                          : msg.sender_type === 'ai'
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-emerald-600 text-white rounded-br-sm'
                      }`}
                    >
                      <div className="text-[10px] font-semibold opacity-80 mb-0.5 flex items-center gap-1">
                        {isCustomer ? 'কাস্টমার' : msg.sender_type === 'ai' ? 'AI Agent' : 'আপনি'}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* রিপ্লাই ইনপুট বক্স */}
            <form
              onSubmit={handleSendReply}
              className="p-4 bg-white border-t border-slate-200/80 flex items-center gap-2.5"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="কাস্টমারকে রিপ্লাই লিখুন..."
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition"
              />
              <button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2 shadow-sm transition"
              >
                <Send className="w-4 h-4" />
                পাঠান
              </button>
            </form>
          </>
        )}
      </div>

      {/* কলাম ৩: কাস্টমার ডিটেইলস প্যানেল (বড় স্ক্রিনে দেখাবে) */}
      <div className="hidden xl:flex w-72 border-l border-slate-200/80 bg-white flex-col shrink-0 p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
          কাস্টমার ইনফো
        </h3>
        {!selectedConv ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
            কোনো চ্যাট সিলেক্ট করলে এখানে কাস্টমারের আইডি ও AI স্ট্যাটাস দেখা যাবে।
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center pb-4 border-b border-slate-100">
              <div className="w-14 h-14 mx-auto rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2">
                <User className="w-7 h-7" />
              </div>
              <div className="font-bold text-sm text-slate-900 break-all">
                {selectedConv.customer_external_id}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">External User ID</div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                <span className="text-slate-500">AI অটো-রিপ্লাই</span>
                <span
                  className={`font-semibold ${
                    selectedConv.ai_enabled ? 'text-emerald-600' : 'text-slate-500'
                  }`}
                >
                  {selectedConv.ai_enabled ? 'সক্রিয়' : 'বন্ধ'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                <span className="text-slate-500">মোট মেসেজ</span>
                <span className="font-semibold text-slate-800">{messages.length}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}