/**
 * Email Service for handling notification emails and triggers
 * Configured with archismanpersonal@gmail.com for production notifications
 */

export interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
  replyTo: string;
}

export interface EmailNotification {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  htmlContent: string;
  textContent?: string;
  templateData?: Record<string, any>;
}

export interface EmailTemplate {
  ideaSubmitted: (data: { ideaTitle: string; submitterName: string; interactionId: string }) => EmailNotification;
  approachNoteReady: (data: { ideaTitle: string; pmoName: string; interactionId: string }) => EmailNotification;
  approvalPending: (data: { ideaTitle: string; samName: string; interactionId: string }) => EmailNotification;
  ideaApproved: (data: { ideaTitle: string; jiraTicketId: string; interactionId: string }) => EmailNotification;
  reworkRequested: (data: { ideaTitle: string; reason: string; comments: string; interactionId: string }) => EmailNotification;
}

class EmailService {
  private config: EmailConfig = {
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    secure: false,
    auth: {
      user: "archismanpersonal@gmail.com",
      pass: process.env.EMAIL_APP_PASSWORD || "", // App-specific password for Gmail
    },
    from: "IPMS System <archismanpersonal@gmail.com>",
    replyTo: "archismanpersonal@gmail.com",
  };

  private notificationEmail = "archismanpersonal@gmail.com";

  /**
   * Email templates for different notification types
   */
  public templates: EmailTemplate = {
    ideaSubmitted: (data) => ({
      to: [this.notificationEmail],
      subject: `🚀 New Idea Submitted - ${data.ideaTitle}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">🚀 New Idea Submitted</h1>
          </div>
          
          <div style="padding: 30px; background: #f9fafb;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Idea Details</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <p><strong>Title:</strong> ${data.ideaTitle}</p>
              <p><strong>Submitted by:</strong> ${data.submitterName}</p>
              <p><strong>Interaction ID:</strong> ${data.interactionId}</p>
              <p><strong>Status:</strong> Approach Notes Awaited</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
              <h3 style="color: #92400e; margin-top: 0;">⏰ Action Required</h3>
              <p style="color: #92400e; margin-bottom: 0;">Please review this idea and create an approach note for SAM approval.</p>
            </div>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from the Integrated Partner Management System (IPMS)</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      `,
      textContent: `New Idea Submitted: ${data.ideaTitle} by ${data.submitterName} (${data.interactionId})`,
    }),

    approachNoteReady: (data) => ({
      to: [this.notificationEmail],
      subject: `📋 Approach Note Ready for Review - ${data.ideaTitle}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">📋 Approach Note Ready</h1>
          </div>
          
          <div style="padding: 30px; background: #f9fafb;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Review Required</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <p><strong>Idea:</strong> ${data.ideaTitle}</p>
              <p><strong>PMO:</strong> ${data.pmoName}</p>
              <p><strong>Interaction ID:</strong> ${data.interactionId}</p>
              <p><strong>Status:</strong> Approval Pending</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: #dbeafe; border-radius: 8px; border-left: 4px solid #3b82f6;">
              <h3 style="color: #1e40af; margin-top: 0;">👀 Action Required</h3>
              <p style="color: #1e40af; margin-bottom: 0;">The PMO team has completed the approach note. Please review and approve for implementation.</p>
            </div>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from the Integrated Partner Management System (IPMS)</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      `,
      textContent: `Approach Note Ready: ${data.ideaTitle} by PMO ${data.pmoName} (${data.interactionId})`,
    }),

    approvalPending: (data) => ({
      to: [this.notificationEmail],
      subject: `⏰ Approval Pending - ${data.ideaTitle}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">⏰ Approval Pending</h1>
          </div>
          
          <div style="padding: 30px; background: #f9fafb;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">SAM Review Required</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <p><strong>Idea:</strong> ${data.ideaTitle}</p>
              <p><strong>SAM:</strong> ${data.samName}</p>
              <p><strong>Interaction ID:</strong> ${data.interactionId}</p>
              <p><strong>Status:</strong> Approval Pending</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
              <h3 style="color: #92400e; margin-top: 0;">🔍 Review Required</h3>
              <p style="color: #92400e; margin-bottom: 0;">This idea is pending your approval. Please review the approach note and take action.</p>
            </div>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from the Integrated Partner Management System (IPMS)</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      `,
      textContent: `Approval Pending: ${data.ideaTitle} for SAM ${data.samName} (${data.interactionId})`,
    }),

    ideaApproved: (data) => ({
      to: [this.notificationEmail],
      subject: `✅ Idea Approved & JIRA Created - ${data.ideaTitle}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">✅ Idea Approved!</h1>
          </div>
          
          <div style="padding: 30px; background: #f9fafb;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Implementation Ready</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <p><strong>Idea:</strong> ${data.ideaTitle}</p>
              <p><strong>Interaction ID:</strong> ${data.interactionId}</p>
              <p><strong>JIRA Ticket:</strong> ${data.jiraTicketId}</p>
              <p><strong>Status:</strong> Conceptualization Completed</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: #d1fae5; border-radius: 8px; border-left: 4px solid #10b981;">
              <h3 style="color: #065f46; margin-top: 0;">🎉 Success!</h3>
              <p style="color: #065f46; margin-bottom: 0;">The idea has been approved and a JIRA ticket has been created for implementation tracking.</p>
            </div>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from the Integrated Partner Management System (IPMS)</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      `,
      textContent: `Idea Approved: ${data.ideaTitle} - JIRA: ${data.jiraTicketId} (${data.interactionId})`,
    }),

    reworkRequested: (data) => ({
      to: [this.notificationEmail],
      subject: `🔄 Rework Requested - ${data.ideaTitle}`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">🔄 Rework Requested</h1>
          </div>
          
          <div style="padding: 30px; background: #f9fafb;">
            <h2 style="color: #1f2937; margin-bottom: 20px;">Revision Required</h2>
            
            <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <p><strong>Idea:</strong> ${data.ideaTitle}</p>
              <p><strong>Interaction ID:</strong> ${data.interactionId}</p>
              <p><strong>Reason:</strong> ${data.reason}</p>
              <p><strong>Status:</strong> Approach Notes Awaited</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <div style="margin-top: 20px; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
              <h3 style="color: #1f2937; margin-top: 0;">💬 Feedback</h3>
              <p style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-bottom: 0;">${data.comments}</p>
            </div>
            
            <div style="margin-top: 30px; padding: 20px; background: #fecaca; border-radius: 8px; border-left: 4px solid #ef4444;">
              <h3 style="color: #991b1b; margin-top: 0;">🔧 Action Required</h3>
              <p style="color: #991b1b; margin-bottom: 0;">Please revise the approach note based on the feedback provided and resubmit for approval.</p>
            </div>
          </div>
          
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 12px; color: #6b7280;">
            <p>This is an automated notification from the Integrated Partner Management System (IPMS)</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      `,
      textContent: `Rework Requested: ${data.ideaTitle} - ${data.reason}: ${data.comments} (${data.interactionId})`,
    }),
  };

  /**
   * Send email notification (simulation for demo purposes)
   */
  async sendEmail(notification: EmailNotification): Promise<boolean> {
    try {
      // In a real implementation, this would use a service like SendGrid, AWS SES, or Nodemailer
      console.log("📧 Email Notification Sent:", {
        to: notification.to,
        subject: notification.subject,
        timestamp: new Date().toISOString(),
      });

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // For demo purposes, log the email content
      console.log("Email Content:", notification.htmlContent);

      return true;
    } catch (error) {
      console.error("Failed to send email:", error);
      return false;
    }
  }

  /**
   * Queue email for later sending (useful for batch processing)
   */
  async queueEmail(notification: EmailNotification): Promise<void> {
    // In production, this would add to a queue like Bull, Agenda, or AWS SQS
    console.log("📮 Email Queued:", notification.subject);
  }

  /**
   * Send notification to Archisman's email for all major events
   */
  async notifyAdmin(eventType: keyof EmailTemplate, data: any): Promise<boolean> {
    try {
      const notification = this.templates[eventType](data);
      return await this.sendEmail(notification);
    } catch (error) {
      console.error(`Failed to send ${eventType} notification:`, error);
      return false;
    }
  }

  /**
   * Get email configuration (useful for debugging)
   */
  getConfig(): Partial<EmailConfig> {
    return {
      smtpHost: this.config.smtpHost,
      smtpPort: this.config.smtpPort,
      from: this.config.from,
      replyTo: this.config.replyTo,
    };
  }
}

export const emailService = new EmailService();
export default emailService;
