# NurseOnyx manual email

Owner preview. No automation, mail forwarding or mailbox sign-in. The app uses Resend for outbound mail and directs replies to jamie@nurseonyx.com.

1. Apply supabase/marketing_email.sql once after the existing marketing and learning migrations. Deploy both app copies. Leave sending disabled during preview.
2. Verify nurseonyx.com with Resend using the DNS records it supplies. Keep existing inbound mailbox records intact. Create a domain-limited sending key. Store it only in Vercel production as RESEND_API_KEY. Never expose it to the browser or paste it into chat.
3. Set NOX_MAIL_ADDRESS to the approved business postal address for outgoing mail. Keep the existing Supabase environment variables. To enable manual sending set NOX_MAIL_ENABLED to yes in production and redeploy. Omit or unset it and redeploy to disable.
4. Sign in as the owner, open Marketing > Email campaigns and use Send test to myself before customer outreach. Check the received message and domain authentication. Confirm the production unsubscribe route with an opted-in internal contact before external campaigns.
5. Select the matching purpose. Follow up only on requests and opt-ins. Individual addresses are checked again at submission. Review every selected recipient and confirm. Keep the page open during submission. The app allows 25 recipients per batch and 100 attempts per hour. The provider may impose lower limits.
6. Recent sends shows up to 40 attempts. Accepted means the provider accepted the request. Verify actual delivery, bounces and complaints in Resend. Check unresolved or pending attempts before retrying. Mark direct opt-out requests as Opted out. An unsubscribe link suppresses all matching addresses, including future duplicate sign-ups.
