export class ConvexBridge {
  private siteUrl: string;

  constructor(_convexUrl: string, siteUrl: string) {
    this.siteUrl = siteUrl;
  }

  // Forward incoming WhatsApp message to the chatbot API
  async handleIncomingMessage(
    sellerId: string,
    from: string,
    text: string
  ): Promise<string | null> {
    try {
      // Call the SiteDZ chatbot API endpoint
      const response = await fetch(`${this.siteUrl}/api/whatsapp/incoming`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId, from, text }),
      });

      if (!response.ok) {
        console.error('Failed to forward message:', await response.text());
        return null;
      }

      const data = (await response.json()) as { response?: string };
      return data.response || null; // AI response text to send back
    } catch (err) {
      console.error('Bridge error:', err);
      return null;
    }
  }

  // Update WhatsApp session status in Convex
  async updateSessionStatus(
    sellerId: string,
    status: 'connected' | 'disconnected' | 'qr_pending',
    phoneNumber?: string
  ) {
    try {
      // Call an HTTP endpoint on the SiteDZ site to update session
      await fetch(`${this.siteUrl}/api/whatsapp/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId, status, phoneNumber }),
      });
    } catch (err) {
      console.error('Failed to update session status:', err);
    }
  }
}
