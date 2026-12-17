
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendMetaReply } from '@/lib/meta-api';

export async function POST(req: NextRequest) {
  try {
    const { conversationId, content } = await req.json();

    if (!conversationId || !content?.trim()) {
      return NextResponse.json({ error: 'conversationId and content required' }, { status: 400 });
    }

    // ১. কনভার্সেশন ও চ্যানেল তথ্য বের করা
    const { data: conv } = await supabaseAdmin
      .from('conversations')
      .select('id, customer_external_id, channel_id')
      .eq('id', conversationId)
      .single();

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const { data: channel } = await supabaseAdmin
      .from('channels')
      .select('platform, page_or_phone_id, access_token')
      .eq('id', conv.channel_id)
      .single();

    if (!channel) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    }

    // ২. Meta-তে মেসেজ পাঠানো
    await sendMetaReply({
      platform: channel.platform as 'messenger' | 'instagram' | 'whatsapp',
      pageOrPhoneId: channel.page_or_phone_id,
      accessToken: channel.access_token,
      recipientId: conv.customer_external_id,
      text: content.trim(),
    });

    // ৩. messages টেবিলে হিউম্যান এজেন্টের মেসেজ সেভ করা
    const { data: savedMsg, error } = await supabaseAdmin
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_type: 'agent',
        content: content.trim(),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // ৪. conversations টেবিলের last_message আপডেট করা
    await supabaseAdmin
      .from('conversations')
      .update({
        last_message: content.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', conversationId);

    return NextResponse.json({ message: savedMsg }, { status: 200 });
  } catch (err) {
    console.error('Send Message Error:', err);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}