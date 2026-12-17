export async function sendMetaReply({
  platform,
  pageOrPhoneId,
  accessToken,
  recipientId,
  text,
}: {
  platform: 'messenger' | 'instagram' | 'whatsapp';
  pageOrPhoneId: string;
  accessToken: string;
  recipientId: string;
  text: string;
}) {
  try {
    if (platform === 'messenger' || platform === 'instagram') {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/me/messages?access_token=${accessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: { id: recipientId },
            message: { text },
          }),
        }
      );

      if (!res.ok) {
        const err = await res.text();
        console.error(`Meta ${platform} send error:`, err);
      }
      return;
    }

    if (platform === 'whatsapp') {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${pageOrPhoneId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: recipientId,
            type: 'text',
            text: { body: text },
          }),
        }
      );

      if (!res.ok) {
        const err = await res.text();
        console.error('WhatsApp send error:', err);
      }
    }
  } catch (error) {
    console.error('sendMetaReply failed:', error);
  }
}