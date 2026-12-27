# Manual campaigns

Open Account → Marketing → School prospects or Brand partners as an owner. Install supabase/brand_partners.sql followed by supabase/prospect_campaigns.sql after the marketing email migration. Keep private rosters out of Git. Both workspaces use optimistic revision checks and have a 2 MB limit each.

The Opted in route uses the existing production Resend sender. No scheduler, enrollment by import or bulk sending. Never treat a directory, affiliate portal or support address as permission. Check prior replies and use the school's public contact route to find the right person. Record explicit permission for the sequence, including the date and how it was obtained. Changing the address clears permission. Use Do not contact for opt-outs. Review existing suppressions before external outreach.

Choose the current step, edit, save and use Review & send. Check the single recipient, subject and content. Only Send now submits. The server checks the owner, workspace revision, recipient, opt-in, active stage, suppressions, sequence position, due date and previous attempts before calling Resend. It adds the mailing address and one-click unsubscribe link. Copy and HTML export remain drafts.

Accepted means provider acceptance. If interrupted, check Email campaigns → Recent sends before retrying. Reconcile a confirmed external or previously accepted step with Log external outreach and Save changes. Do not log routine in-app sends manually. Pending, unknown and accepted attempts block duplicates for the same address, campaign and step. Review failures individually.

The brand invitation has two reminders after six and seven calendar days respectively. Schools get one reminder five weekdays after the demo invitation. Eastern time, holidays included. No follow-up sends itself. Update stages manually after replies, demos and pilot decisions. Notes stay private.

Run node --test tests/email.test.mjs tests/partners.test.mjs with mocked delivery.

## Verified US business route

Apply supabase/business_outreach.sql after prospect_campaigns.sql. This optional channel is off by default. Verify nurseonyx.com with Sendcorex on its free plan before enabling. Keep incoming mail routing intact. Set SENDCOREX_API_KEY as a production-only Vercel secret and NOX_B2B_ENABLED to yes, then redeploy. Existing NOX_MAIL_ENABLED and NOX_MAIL_ADDRESS are also required. Never store credentials in the CRM. Disable by removing NOX_B2B_ENABLED and redeploying.

Select a professional contact individually. Check the organization’s published address, record the source URL and date, explain relevance and personalize the email. Address verification is manual. NurseOnyx asks for a new check after 30 days. Never import a purchased list or mark a listing as consent. Use a straightforward invitation to reply or book a demo. No affiliate recruitment. Check the inbox and provider logs before each send. Mark any reply Replied, and mark complaints, opt-outs and permanent bounces Do not contact. Replies and bounces are not automatically imported. The in-message unsubscribe link updates the common suppression list.

Select Verified US business, save, then Review & send. Only Send now submits a single marketing email. Business drafts are separate. No automatic fallback. The app allows 30 business attempts per rolling 24 hours, including unsuccessful submissions to the provider. Provider acceptance is not proof of delivery.
