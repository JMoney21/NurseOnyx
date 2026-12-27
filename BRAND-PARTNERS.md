# Manual campaigns

Open Account → Marketing → School prospects or Brand partners as an owner. Install supabase/brand_partners.sql followed by supabase/prospect_campaigns.sql after the marketing email migration. Keep private rosters out of Git. Both workspaces use optimistic revision checks and have a 2 MB limit each.

The two campaigns use the existing production Resend sender. No scheduler, enrollment by import or bulk sending. Never treat a directory, affiliate portal or support address as permission. Check prior replies and use the school's public contact route to find the right person. Record explicit permission for the sequence, including the date and how it was obtained. Changing the address clears permission. Use Do not contact for opt-outs. Review existing suppressions before external outreach.

Choose the current step, edit, save and use Review & send. Check the single recipient, subject and content. Only Send now submits. The server checks the owner, workspace revision, recipient, opt-in, active stage, suppressions, sequence position, due date and previous attempts before calling Resend. It adds the mailing address and one-click unsubscribe link. Copy and HTML export remain drafts.

Accepted means provider acceptance. If interrupted, check Email campaigns → Recent sends before retrying. Reconcile a confirmed external or previously accepted step with Log external outreach and Save changes. Do not log routine in-app sends manually. Pending, unknown and accepted attempts block duplicates for the same address, campaign and step. Review failures individually.

The brand invitation has two reminders after six and seven calendar days respectively. Schools get one reminder five weekdays after the demo invitation. Eastern time, holidays included. No follow-up sends itself. Update stages manually after replies, demos and pilot decisions. Notes stay private.

Run node --test tests/email.test.mjs tests/partners.test.mjs with mocked delivery.
