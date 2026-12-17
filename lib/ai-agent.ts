import OpenAI from 'openai';
import { supabaseAdmin } from './supabase';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// এআই যে ফাংশনটি কল করে অর্ডার সেভ করতে পারবে
const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'create_order',
      description: 'কাস্টমার অর্ডার কনফার্ম করলে এবং নাম, ফোন নম্বর ও ঠিকানা দিলে এই ফাংশনটি কল করে ডাটাবেজে অর্ডার সেভ করুন।',
      parameters: {
        type: 'object',
        properties: {
          customer_name: { type: 'string', description: 'কাস্টমারের নাম' },
          phone: { type: 'string', description: 'কাস্টমারের ১১ ডিজিটের মোবাইল নম্বর' },
          address: { type: 'string', description: 'ডেলিভারি ঠিকানা' },
          items: {
            type: 'array',
            description: 'অর্ডার করা প্রোডাক্টের তালিকা',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                qty: { type: 'number' },
                price: { type: 'number' },
              },
              required: ['name', 'qty', 'price'],
            },
          },
          total_amount: { type: 'number', description: 'মোট টাকার পরিমাণ' },
        },
        required: ['customer_name', 'phone', 'address', 'items', 'total_amount'],
      },
    },
  },
];

export async function generateAIReply({
  tenantId,
  conversationId,
}: {
  tenantId: string;
  conversationId: string;
}) {
  // ১. বিজনেসের নিয়ম (system_prompt) আনা
  const { data: tenant } = await supabaseAdmin
    .from('tenants')
    .select('business_name, system_prompt')
    .eq('id', tenantId)
    .single();

  // ২. এই বিজনেসের প্রোডাক্ট তালিকা আনা
  const { data: products } = await supabaseAdmin
    .from('products')
    .select('name, price, description, stock_status')
    .eq('tenant_id', tenantId);

  const productListText =
    products && products.length > 0
      ? products
          .map(
            (p) =>
              `- ${p.name} | দাম: ${p.price} টাকা | স্টক: ${p.stock_status} | বিবরণ: ${p.description || 'নেই'}`
          )
          .join('\n')
      : 'এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।';

  // ৩. সর্বশেষ ১০টি মেসেজ হিস্ট্রি আনা
  const { data: history } = await supabaseAdmin
    .from('messages')
    .select('sender_type, content')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(10);

  const systemMessage = `
আপনি "${tenant?.business_name || 'আমাদের প্রতিষ্ঠান'}"-এর একজন বন্ধুত্বপূর্ণ ও দক্ষ এআই কাস্টমার সাপোর্ট এজেন্ট।
সবসময় সংক্ষিপ্ত, স্পষ্ট এবং মার্জিত বাংলায় উত্তর দিন।

ব্যবসার নির্দেশনা:
${tenant?.system_prompt || 'কাস্টমারকে সঠিক তথ্য দিয়ে অর্ডার সম্পন্ন করতে সাহায্য করুন।'}

আমাদের প্রোডাক্টসমূহ:
${productListText}

অর্ডার নেওয়ার নিয়ম:
কাস্টমার কোনো প্রোডাক্ট অর্ডার করতে চাইলে তার নাম, ১১ ডিজিটের মোবাইল নম্বর এবং সম্পূর্ণ ডেলিভারি ঠিকানা চান। এই ৩টি তথ্য পেলে \`create_order\` ফাংশনটি কল করে অর্ডার কনফার্ম করুন।
`;

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemMessage },
    ...(history || []).map((m) => ({
      role: (m.sender_type === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.content || '',
    })),
  ];

  // ৪. OpenAI কল করা
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools,
    tool_choice: 'auto',
  });

  const choice = response.choices[0].message;

  // ৫. যদি এআই create_order ফাংশন কল করে, তবে ডাটাবেজে অর্ডার সেভ করা
  if (choice.tool_calls && choice.tool_calls.length > 0) {
    const toolCall = choice.tool_calls[0];
    if (toolCall.type === 'function' && toolCall.function.name === 'create_order') {
      const orderArgs = JSON.parse(toolCall.function.arguments);

      await supabaseAdmin.from('orders').insert({
        tenant_id: tenantId,
        conversation_id: conversationId,
        customer_name: orderArgs.customer_name,
        phone: orderArgs.phone,
        address: orderArgs.address,
        items: orderArgs.items,
        total_amount: orderArgs.total_amount,
        status: 'pending',
      });

      const confirmText = `ধন্যবাদ ${orderArgs.customer_name}! আপনার অর্ডারটি কনফার্ম করা হয়েছে। মোট বিল: ${orderArgs.total_amount} টাকা। খুব শীঘ্রই আমাদের টিম আপনার ${orderArgs.phone} নম্বরে যোগাযোগ করবে।`;

      await supabaseAdmin.from('messages').insert({
        conversation_id: conversationId,
        sender_type: 'ai',
        content: confirmText,
      });

      return confirmText;
    }
  }

  // ৬. সাধারণ টেক্সট রিপ্লাই সেভ ও রিটার্ন করা
  const replyText = choice.content || 'দুঃখিত, আমি বিষয়টি বুঝতে পারিনি। অনুগ্রহ করে আবার বলবেন?';

  await supabaseAdmin.from('messages').insert({
    conversation_id: conversationId,
    sender_type: 'ai',
    content: replyText,
  });

  return replyText;
}