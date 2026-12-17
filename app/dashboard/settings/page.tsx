'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Bot,
  Save,
  Plus,
  Trash2,
  Link2,
  Copy,
  Check,
  Sparkles,
  Globe,
} from 'lucide-react';

type Tenant = {
  id: string;
  business_name: string;
  system_prompt: string | null;
};

type Channel = {
  id: string;
  tenant_id: string;
  platform: 'messenger' | 'instagram' | 'whatsapp';
  page_or_phone_id: string;
  access_token: string;
  created_at: string;
};

export default function SettingsPage() {
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [savingTenant, setSavingTenant] = useState(false);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [platform, setPlatform] = useState<'messenger' | 'instagram' | 'whatsapp'>('messenger');
  const [pageOrPhoneId, setPageOrPhoneId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [addingChannel, setAddingChannel] = useState(false);

  const [copiedToken, setCopiedToken] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadSettings() {
    setLoading(true);
    const { data: tenants } = await supabase
      .from('tenants')
      .select('id, business_name, system_prompt')
      .order('created_at', { ascending: true })
      .limit(1);

    if (tenants && tenants.length > 0) {
      const current = tenants[0] as Tenant;
      setTenant(current);
      setBusinessName(current.business_name || '');
      setSystemPrompt(current.system_prompt || '');

      const { data: channelList } = await supabase
        .from('channels')
        .select('*')
        .eq('tenant_id', current.id)
        .order('created_at', { ascending: false });

      if (channelList) setChannels(channelList as Channel[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSaveTenant(e: React.FormEvent) {
    e.preventDefault();
    if (!businessName.trim()) return;
    setSavingTenant(true);

    if (tenant) {
      const { error } = await supabase
        .from('tenants')
        .update({
          business_name: businessName.trim(),
          system_prompt: systemPrompt.trim() || null,
        })
        .eq('id', tenant.id);

      if (error) {
        alert('সেভ করতে সমস্যা হয়েছে: ' + error.message);
      } else {
        alert('বিজনেস ও AI সেটিংস সফলভাবে আপডেট হয়েছে!');
      }
    } else {
      const { data, error } = await supabase
        .from('tenants')
        .insert({
          business_name: businessName.trim(),
          system_prompt: systemPrompt.trim() || null,
        })
        .select('id, business_name, system_prompt')
        .single();

      if (error) {
        alert('সেভ করতে সমস্যা হয়েছে: ' + error.message);
      } else if (data) {
        setTenant(data as Tenant);
        alert('বিজনেস প্রোফাইল তৈরি হয়েছে!');
      }
    }
    setSavingTenant(false);
  }

  async function handleAddChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant) {
      alert('প্রথমে ওপরের ফর্ম থেকে বিজনেস প্রোফাইল সেভ করুন।');
      return;
    }
    if (!pageOrPhoneId.trim() || !accessToken.trim()) return;

    setAddingChannel(true);
    const { error } = await supabase.from('channels').insert({
      tenant_id: tenant.id,
      platform,
      page_or_phone_id: pageOrPhoneId.trim(),
      access_token: accessToken.trim(),
    });

    if (error) {
      alert('চ্যানেল যোগ করতে সমস্যা হয়েছে: ' + error.message);
    } else {
      setPageOrPhoneId('');
      setAccessToken('');
      loadSettings();
    }
    setAddingChannel(false);
  }

  async function handleDeleteChannel(id: string) {
    if (!confirm('এই চ্যানেলটি ডিলিট করতে চান?')) return;
    const { error } = await supabase.from('channels').delete().eq('id', id);
    if (!error) loadSettings();
  }

  function copyVerifyToken() {
    navigator.clipboard.writeText('jobfocus_secret_123');
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  }

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">সেটিংস লোড হচ্ছে...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8 overflow-y-auto h-[calc(100vh-6.5rem)] pr-1">
      {/* ১. বিজনেস প্রোফাইল ও AI নির্দেশনা */}
      <form
        onSubmit={handleSaveTenant}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-base">
                বিজনেস ও AI এজেন্ট সেটিংস
              </h2>
              <p className="text-xs text-slate-500">
                কাস্টমারদের সাথে AI কীভাবে কথা বলবে তা এখান থেকে নির্ধারণ করুন।
              </p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingTenant}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm"
          >
            <Save className="w-4 h-4" />
            {savingTenant ? 'সেভ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              বিজনেসের নাম *
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="যেমন: JOB FOCUS"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              AI System Prompt (নির্দেশনা)
            </label>
            <textarea
              rows={4}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="যেমন: আপনি একজন বন্ধুত্বপূর্ণ সাপোর্ট এজেন্ট। সবসময় ভদ্র বাংলায় উত্তর দিন এবং অর্ডার নিতে নাম, ফোন ও ঠিকানা চান..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 leading-relaxed"
            />
          </div>
        </div>
      </form>

      {/* ২. Meta Webhook তথ্য */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Meta Webhook কনফিগারেশন
            </h2>
            <p className="text-xs text-slate-500">
              Facebook Developers ড্যাশবোর্ডে এই তথ্যগুলো ব্যবহার করুন।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-slate-500 font-medium mb-1">Callback URL পাথ</div>
            <code className="font-mono text-slate-800 font-semibold">
              https://your-domain.com/api/webhooks/meta
            </code>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
            <div>
              <div className="text-slate-500 font-medium mb-1">Verify Token</div>
              <code className="font-mono text-slate-800 font-semibold">
                jobfocus_secret_123
              </code>
            </div>
            <button
              type="button"
              onClick={copyVerifyToken}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 font-semibold"
            >
              {copiedToken ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> কপি হয়েছে
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> কপি
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ৩. চ্যানেল কানেক্ট (Messenger / Instagram / WhatsApp) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              কানেক্টেড চ্যানেলসমূহ
            </h2>
            <p className="text-xs text-slate-500">
              আপনার Facebook Page, Instagram বা WhatsApp Cloud API এখানে যুক্ত করুন।
            </p>
          </div>
        </div>

        <form onSubmit={handleAddChannel} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={platform}
            onChange={(e) =>
              setPlatform(e.target.value as 'messenger' | 'instagram' | 'whatsapp')
            }
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="messenger">Facebook Messenger</option>
            <option value="instagram">Instagram DM</option>
            <option value="whatsapp">WhatsApp Cloud API</option>
          </select>

          <input
            type="text"
            required
            value={pageOrPhoneId}
            onChange={(e) => setPageOrPhoneId(e.target.value)}
            placeholder="Page ID বা Phone Number ID"
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <input
            type="password"
            required
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder="Meta Access Token"
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <button
            type="submit"
            disabled={addingChannel}
            className="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            {addingChannel ? 'যুক্ত হচ্ছে...' : 'চ্যানেল যোগ করুন'}
          </button>
        </form>

        {/* চ্যানেল লিস্ট */}
        {channels.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400">
            এখনো কোনো চ্যানেল যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between p-4 bg-white hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase bg-indigo-50 text-indigo-700">
                    {ch.platform}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      ID: {ch.page_or_phone_id}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Token সংরক্ষিত (গোপনীয়)
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteChannel(ch.id)}
                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                  title="ডিলিট করুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}