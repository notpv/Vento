import nodemailer from 'nodemailer';

// Email configuration
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Email templates
const emailTemplates = {
  bookingConfirmation: (data: {
    userName: string;
    eventTitle: string;
    eventDate: string;
    eventLocation: string;
    ticketType: string;
    quantity: number;
    totalAmount: number;
    bookingId: string;
    qrCodeUrl?: string;
  }) => ({
    subject: `🎉 Booking Confirmed: ${data.eventTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Booking Confirmation</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #030712; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; overflow: hidden;">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #0d9488 0%, #10b981 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Booking Confirmed!</h1>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #e2e8f0; font-size: 16px; margin: 0 0 20px;">
                      Hi ${data.userName},
                    </p>
                    <p style="color: #94a3b8; font-size: 16px; margin: 0 0 30px;">
                      Great news! Your booking has been confirmed. Here are your ticket details:
                    </p>
                    
                    <!-- Event Card -->
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: rgba(30, 41, 59, 0.5); border-radius: 12px; margin-bottom: 30px;">
                      <tr>
                        <td style="padding: 25px;">
                          <h2 style="color: #f1f5f9; margin: 0 0 15px; font-size: 22px;">${data.eventTitle}</h2>
                          <table role="presentation" cellspacing="0" cellpadding="0">
                            <tr>
                              <td style="padding: 8px 0;">
                                <span style="color: #06b6d4;">📅</span>
                                <span style="color: #e2e8f0; margin-left: 10px;">${data.eventDate}</span>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0;">
                                <span style="color: #06b6d4;">📍</span>
                                <span style="color: #e2e8f0; margin-left: 10px;">${data.eventLocation}</span>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0;">
                                <span style="color: #06b6d4;">🎫</span>
                                <span style="color: #e2e8f0; margin-left: 10px;">${data.ticketType} × ${data.quantity}</span>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0;">
                                <span style="color: #06b6d4;">💰</span>
                                <span style="color: #10b981; margin-left: 10px; font-weight: bold;">₹${data.totalAmount.toLocaleString('en-IN')}</span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Booking ID -->
                    <div style="background-color: rgba(6, 182, 212, 0.1); border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 8px; padding: 15px; text-align: center; margin-bottom: 30px;">
                      <p style="color: #94a3b8; font-size: 12px; margin: 0 0 5px;">BOOKING ID</p>
                      <p style="color: #06b6d4; font-size: 18px; font-weight: bold; margin: 0; font-family: monospace;">${data.bookingId}</p>
                    </div>
                    
                    <!-- QR Code Placeholder -->
                    ${data.qrCodeUrl ? `
                    <div style="text-align: center; margin-bottom: 30px;">
                      <p style="color: #94a3b8; font-size: 14px; margin: 0 0 10px;">Show this QR code at the venue:</p>
                      <img src="${data.qrCodeUrl}" alt="QR Code" style="width: 150px; height: 150px; border-radius: 8px;">
                    </div>
                    ` : ''}
                    
                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center">
                          <a href="${process.env.FRONTEND_URL}/my-tickets" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #10b981 100%); color: white; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                            View My Tickets
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="padding: 20px 30px; background-color: rgba(15, 23, 42, 0.5); border-top: 1px solid rgba(71, 85, 105, 0.3);">
                    <p style="color: #64748b; font-size: 12px; margin: 0; text-align: center;">
                      Questions? Reply to this email or contact support@Vento.app
                    </p>
                    <p style="color: #64748b; font-size: 12px; margin: 10px 0 0; text-align: center;">
                      © ${new Date().getFullYear()} Vento. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `
Booking Confirmed! 🎉

Hi ${data.userName},

Your booking for "${data.eventTitle}" has been confirmed!

Event Details:
📅 Date: ${data.eventDate}
📍 Location: ${data.eventLocation}
🎫 Tickets: ${data.ticketType} × ${data.quantity}
💰 Total: ₹${data.totalAmount.toLocaleString('en-IN')}

Booking ID: ${data.bookingId}

View your tickets: ${process.env.FRONTEND_URL}/my-tickets

Questions? Contact support@Vento.app

© ${new Date().getFullYear()} Vento
    `
  }),

  eventReminder: (data: {
    userName: string;
    eventTitle: string;
    eventDate: string;
    eventLocation: string;
    hoursUntil: number;
  }) => ({
    subject: `⏰ Reminder: ${data.eventTitle} is ${data.hoursUntil === 24 ? 'tomorrow' : 'starting soon'}!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Event Reminder</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #030712; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">⏰ Event Reminder</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #e2e8f0; font-size: 16px; margin: 0 0 20px;">
                      Hi ${data.userName},
                    </p>
                    <p style="color: #94a3b8; font-size: 16px; margin: 0 0 30px;">
                      Just a friendly reminder that <strong style="color: #f59e0b;">${data.eventTitle}</strong> is happening ${data.hoursUntil === 24 ? 'tomorrow' : `in ${data.hoursUntil} hour(s)`}!
                    </p>
                    
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: rgba(30, 41, 59, 0.5); border-radius: 12px; margin-bottom: 30px;">
                      <tr>
                        <td style="padding: 25px;">
                          <p style="color: #e2e8f0; margin: 8px 0;">📅 <strong>${data.eventDate}</strong></p>
                          <p style="color: #e2e8f0; margin: 8px 0;">📍 ${data.eventLocation}</p>
                        </td>
                      </tr>
                    </table>
                    
                    <p style="color: #94a3b8; font-size: 14px; margin: 0;">
                      Don't forget to bring your ticket (QR code) for check-in!
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `
Event Reminder ⏰

Hi ${data.userName},

Reminder: "${data.eventTitle}" is happening ${data.hoursUntil === 24 ? 'tomorrow' : `in ${data.hoursUntil} hour(s)`}!

📅 ${data.eventDate}
📍 ${data.eventLocation}

Don't forget your ticket!

© ${new Date().getFullYear()} Vento
    `
  }),

  welcomeEmail: (data: { userName: string; email: string }) => ({
    subject: '🎉 Welcome to Vento!',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Welcome to Vento</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #030712; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #0d9488 0%, #10b981 100%); padding: 40px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 36px;">Welcome to Vento! 🎉</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #e2e8f0; font-size: 18px; margin: 0 0 20px;">
                      Hi ${data.userName || 'there'},
                    </p>
                    <p style="color: #94a3b8; font-size: 16px; margin: 0 0 30px;">
                      Thanks for joining Vento - India's AI-powered event platform! We're excited to help you discover amazing events tailored just for you.
                    </p>
                    
                    <h3 style="color: #e2e8f0; margin: 0 0 15px;">Here's what you can do:</h3>
                    <ul style="color: #94a3b8; padding-left: 20px;">
                      <li style="margin: 10px 0;">🔍 Discover events with AI-powered search</li>
                      <li style="margin: 10px 0;">🎫 Book tickets securely</li>
                      <li style="margin: 10px 0;">🤖 Chat with our AI assistant for help</li>
                      <li style="margin: 10px 0;">📊 Create & manage events as an organizer</li>
                    </ul>
                    
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top: 30px;">
                      <tr>
                        <td align="center">
                          <a href="${process.env.FRONTEND_URL}/events" style="display: inline-block; background: linear-gradient(135deg, #0d9488 0%, #10b981 100%); color: white; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                            Explore Events
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `
Welcome to Vento! 🎉

Hi ${data.userName || 'there'},

Thanks for joining Vento - India's AI-powered event platform!

Here's what you can do:
- Discover events with AI-powered search
- Book tickets securely
- Chat with our AI assistant for help
- Create & manage events as an organizer

Start exploring: ${process.env.FRONTEND_URL}/events

© ${new Date().getFullYear()} Vento
    `
  }),

  refundConfirmation: (data: {
    userName: string;
    eventTitle: string;
    refundAmount: number;
    bookingId: string;
  }) => ({
    subject: `💰 Refund Processed: ${data.eventTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Refund Confirmation</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #030712; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">💰 Refund Processed</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #e2e8f0; font-size: 16px; margin: 0 0 20px;">
                      Hi ${data.userName},
                    </p>
                    <p style="color: #94a3b8; font-size: 16px; margin: 0 0 30px;">
                      Your refund for "${data.eventTitle}" has been processed successfully.
                    </p>
                    
                    <div style="background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 12px; padding: 25px; text-align: center; margin-bottom: 30px;">
                      <p style="color: #94a3b8; font-size: 12px; margin: 0 0 5px;">REFUND AMOUNT</p>
                      <p style="color: #10b981; font-size: 32px; font-weight: bold; margin: 0;">₹${data.refundAmount.toLocaleString('en-IN')}</p>
                    </div>
                    
                    <p style="color: #94a3b8; font-size: 14px; margin: 0;">
                      The refund will be credited to your original payment method within 5-10 business days.
                    </p>
                    <p style="color: #64748b; font-size: 12px; margin: 15px 0 0;">
                      Booking ID: ${data.bookingId}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `
Refund Processed 💰

Hi ${data.userName},

Your refund for "${data.eventTitle}" has been processed.

Refund Amount: ₹${data.refundAmount.toLocaleString('en-IN')}

The refund will be credited to your original payment method within 5-10 business days.

Booking ID: ${data.bookingId}

© ${new Date().getFullYear()} Vento
    `
  }),

  passwordReset: (data: { userName: string; resetLink: string }) => ({
    subject: '🔐 Reset Your Password - Vento',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Reset Password</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #030712; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712;">
          <tr>
            <td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px;">🔐 Reset Password</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px 30px;">
                    <p style="color: #e2e8f0; font-size: 16px; margin: 0 0 20px;">
                      Hi ${data.userName || 'there'},
                    </p>
                    <p style="color: #94a3b8; font-size: 16px; margin: 0 0 30px;">
                      We received a request to reset your password. Click the button below to create a new password:
                    </p>
                    
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 30px;">
                      <tr>
                        <td align="center">
                          <a href="${data.resetLink}" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                            Reset Password
                          </a>
                        </td>
                      </tr>
                    </table>
                    
                    <p style="color: #94a3b8; font-size: 14px; margin: 0 0 10px;">
                      This link will expire in 1 hour for security reasons.
                    </p>
                    <p style="color: #ef4444; font-size: 14px; margin: 0;">
                      If you didn't request this, please ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
    text: `
Reset Password

Hi ${data.userName || 'there'},

We received a request to reset your password.

Click here to reset: ${data.resetLink}

This link expires in 1 hour.

If you didn't request this, please ignore this email.

© ${new Date().getFullYear()} Vento
    `
  }),

  ticketTransfer: (data: {
    senderEmail: string;
    eventTitle: string;
    eventDate: string;
    eventTime?: string;
    eventVenue?: string;
    message?: string;
    transferLink: string;
    expiresAt: string;
  }) => ({
    subject: `🎟️ You've received a ticket for ${data.eventTitle}!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; line-height: 1.6; color: #1e293b; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #06b6d4, #10b981); padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
          .brand { font-size: 28px; font-weight: 700; color: white; }
          .content { background: #f8fafc; padding: 30px; border-radius: 0 0 12px 12px; }
          h1 { color: #0f172a; margin-bottom: 20px; }
          .event-card { background: white; border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0; }
          .event-title { font-size: 20px; font-weight: 600; color: #0f172a; margin-bottom: 10px; }
          .event-details { color: #64748b; font-size: 14px; }
          .message-box { background: #f1f5f9; border-left: 4px solid #06b6d4; padding: 15px; margin: 20px 0; font-style: italic; }
          .cta-button { display: inline-block; background: linear-gradient(135deg, #06b6d4, #10b981); color: white !important; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; margin: 20px 0; }
          .expiry-note { color: #ef4444; font-size: 14px; margin-top: 15px; }
          .footer { text-align: center; color: #64748b; font-size: 12px; margin-top: 20px; padding-top: 20px; border-top: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="brand">✨ Vento</div>
          </div>
          <div class="content">
            <h1>Someone wants to share a ticket with you! 🎉</h1>
            
            <p>Great news! A Vento user wants to transfer a ticket to you.</p>
            
            <div class="event-card">
              <div class="event-title">${data.eventTitle}</div>
              <div class="event-details">
                📅 ${data.eventDate}<br/>
                ${data.eventTime ? `🕐 ${data.eventTime}<br/>` : ''}
                ${data.eventVenue ? `📍 ${data.eventVenue}` : ''}
              </div>
            </div>
            
            ${data.message ? `
              <div class="message-box">
                <strong>Message from the sender:</strong><br/>
                "${data.message}"
              </div>
            ` : ''}
            
            <p>Click the button below to accept this ticket transfer:</p>
            
            <a href="${data.transferLink}" class="cta-button">Accept Ticket Transfer</a>
            
            <p class="expiry-note">⏰ This transfer expires in 48 hours. Accept before ${data.expiresAt}.</p>
            
            <p>If you don't want this ticket or don't know the sender, you can safely ignore this email.</p>
          </div>
          <div class="footer">
            <p>This email was sent by Vento on behalf of ${data.senderEmail}</p>
            <p>© ${new Date().getFullYear()} Vento. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    text: `
You've received a ticket for ${data.eventTitle}!

A Vento user wants to transfer a ticket to you.

Event: ${data.eventTitle}
Date: ${data.eventDate}
${data.eventTime ? `Time: ${data.eventTime}` : ''}
${data.eventVenue ? `Venue: ${data.eventVenue}` : ''}

${data.message ? `Message from sender: "${data.message}"` : ''}

Click here to accept: ${data.transferLink}

This transfer expires in 48 hours.

© ${new Date().getFullYear()} Vento
    `
  }),

  transferComplete: (data: {
    eventTitle: string;
    recipientEmail: string;
  }) => ({
    subject: `✅ Your ticket transfer was accepted!`,
    html: `
      <div style="font-family: 'Segoe UI', system-ui, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #0f172a;">Ticket Transfer Completed! 🎉</h1>
        <p>Your ticket for <strong>${data.eventTitle}</strong> has been successfully transferred to ${data.recipientEmail}.</p>
        <p>The new owner now has full access to this ticket.</p>
        <p style="color: #64748b; margin-top: 20px;">— The Vento Team</p>
      </div>
    `,
    text: `
Ticket Transfer Completed!

Your ticket for ${data.eventTitle} has been successfully transferred to ${data.recipientEmail}.

The new owner now has full access to this ticket.

— The Vento Team
    `
  })
};

// Send email function
export async function sendEmail(
  to: string,
  template: keyof typeof emailTemplates,
  data: any
): Promise<boolean> {
  try {
    // Skip sending if SMTP is not configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`[Email] Would send ${template} to ${to} (SMTP not configured)`);
      console.log('[Email] Data:', JSON.stringify(data, null, 2));
      return true; // Return true for development
    }

    const { subject, html, text } = emailTemplates[template](data);
    
    await transporter.sendMail({
      from: `"Vento" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text
    });

    console.log(`[Email] Sent ${template} to ${to}`);
    return true;
  } catch (error) {
    console.error(`[Email] Failed to send ${template} to ${to}:`, error);
    return false;
  }
}

// Batch send emails (for reminders, notifications)
export async function sendBulkEmails(
  recipients: Array<{ email: string; data: any }>,
  template: keyof typeof emailTemplates
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const recipient of recipients) {
    const result = await sendEmail(recipient.email, template, recipient.data);
    if (result) {
      success++;
    } else {
      failed++;
    }
    // Rate limit: wait 100ms between emails
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return { success, failed };
}

export default { sendEmail, sendBulkEmails };
