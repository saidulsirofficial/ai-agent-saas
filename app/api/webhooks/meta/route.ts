import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateAIReply } from '@/lib/ai-agent';
import { sendMetaReply } from '@/lib/meta-api';

// ১. Meta Webhook ভেরিফিকেশন (GET Request)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    console.log('Webhook verified successfully!');
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse('Forbidden', { status: 403 });
}

// ২. ইনকামিং মেসেজ রিসিভ করা ও AI রিপ্লাই পাঠানো (POST Request)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Facebook Messenger এবং Instagram মেসেজ হ্যান্ডেলিং
    if (body.object === 'page' || body.object === 'instagram') {
      for (const entry of body.entry || []) {
        const pageId = entry.id;
        for (const event of entry.messaging || []) {
          const senderId = event.sender?.id;
          const messageText = event.message?.text;
          const isEcho = event.message?.is_echo;

          // নিজের পাঠানো মেসেজ (echo) ইগনোর করা
          if (!senderId || !messageText || isEcho) continue;

          await handleIncomingMessage({
            pageOrPhoneId: pageId,
            customerExternalId: senderId,
            content: messageText,
          });
        }
      }
      return NextResponse.json({ status: 'EVENT_RECEIVED' }, { status: 200 });
    }

    // WhatsApp Cloud API মেসেজ হ্যান্ডেলিং
    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value;
          const phoneNumberId = value?.metadata?.phone_number_id;

          for (const message of value?.messages || []) {
            const senderId = message.from;
            const messageText = message.text?.body;

            if (!senderId || !messageText) continue;

            await handleIncomingMessage({
              pageOrPhoneId: phoneNumberId,
              customerExternalId: senderId,
              content: messageText,
            });
          }
        }
      }
      return NextResponse.json({ status: 'EVENT_RECEIVED' }, { status: 200 });
    }

    return new NextResponse('Not Found', { status: 404 });
  } catch (error) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// মেসেজ সেভ + AI উত্তর তৈরি + Meta-তে পাঠানো
async function handleIncomingMessage({
  pageOrPhoneId,
  customerExternalId,
  content,
}: {
  pageOrPhoneId: string;
  customerExternalId: string;
  content: string;
}) {
  // ১. কোন Tenant বা বিজনেসের চ্যানেল তা খুঁজে বের করা
  const { data: channel } = await supabaseAdmin
    .from('channels')
    .select('id, tenant_id, platform, page_or_phone_id, access_token')
    .eq('page_or_phone_id', pageOrPhoneId)
    .single();

  if (!channel) {
    console.log('Channel not found in database for ID:', pageOrPhoneId);
    return;
  }

  // ২. আগের কনভার্সেশন আছে কি না চেক করা, না থাকলে নতুন তৈরি করা
  let { data: conversation } = await supabaseAdmin
    .from('conversations')
    .select('id, ai_enabled')
    .eq('channel_id', channel.id)
    .eq('customer_external_id', customerExternalId)
    .single();

  if (!conversation) {
    const { data: newConv } = await supabaseAdmin
      .from('conversations')
      .insert({
        tenant_id: channel.tenant_id,
        channel_id: channel.id,
        customer_external_id: customerExternalId,
        last_message: content,
        ai_enabled: true,
      })
      .select('id, ai_enabled')
      .single();
    conversation = newConv;
  } else {
    await supabaseAdmin
      .from('conversations')
      .update({ last_message: content, updated_at: new Date().toISOString() })
      .eq('id', conversation.id);
  }

  if (!conversation) return;

  // ৩. কাস্টমারের মেসেজ messages টেবিলে সেভ করা
  await supabaseAdmin.from('messages').insert({
    conversation_id: conversation.id,
    sender_type: 'customer',
    content,
  });

  // ৪. যদি এই চ্যাটে AI চালু থাকে, তবে উত্তর তৈরি করে কাস্টমারকে পাঠানো
  if (conversation.ai_enabled) {
    const aiReply = await generateAIReply({
      tenantId: channel.tenant_id,
      conversationId: conversation.id,
    });

    if (aiReply) {
      await sendMetaReply({
        platform: channel.platform as 'messenger' | 'instagram' | 'whatsapp',
        pageOrPhoneId: channel.page_or_phone_id,
        accessToken: channel.access_token,
        recipientId: customerExternalId,
        text: aiReply,
      });

      await supabaseAdmin
        .from('conversations')
        .update({ last_message: aiReply, updated_at: new Date().toISOString() })
        .eq('id', conversation.id);
    }
  }
}