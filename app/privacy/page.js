import Policy, {Contact} from '../site/Policy'

export const metadata = {
  title:'Privacy policy | NurseOnyx',
  description:'How NurseOnyx handles school, simulation, account and contact information and how to ask about your data.'
}

export default function Privacy(){
  return <Policy title="Privacy policy">
    <p>This notice covers the NurseOnyx website, simulated EHR, school workspaces and study tools. Use fictional patients only. Do not enter real patient names, identifiers, medical records or images.</p>
    <h2>Requests and outreach</h2>
    <p>When you request a demo, apply for a pilot or join a study program, we collect what you submit. This may include your name, email, school, preferred time, class size, interests, referral source and email preferences. We use these details to answer you, arrange access and manage the program.</p>
    <p>We also use business contact information for school outreach. We keep contact history, delivery status and opt-out records. Reply “stop” to a marketing email or contact us to opt out. Account and service messages may still be necessary.</p>
    <h2>School and study records</h2>
    <p>Schools may create accounts, assign students to cohorts and manage simulated patients. NurseOnyx processes sign-in information, assignments, chart entries, simulation messages, scan attempts, timestamps, scores and instructor feedback. Instructors and administrators with access to your school workspace can review activity and reports for teaching and assessment.</p>
    <p>Study accounts may include your profile, exam date, answers, progress and access history. If you purchase access, Stripe handles checkout and payment details. We use transaction references, payment or refund status and enrollment dates to support orders and course access.</p>
    <h2>Technology and service providers</h2>
    <p>Pages may store sign-in sessions, simulation preferences, saved study steps and referral codes in your browser. Some information remains after you close the tab. Sign out and clear saved site data on shared devices. Clearing storage may remove local progress.</p>
    <p>Vercel hosts the site. Supabase supports sign-in and data storage. Email providers such as Resend and SendCorex process outgoing messages. Service providers may process network addresses, request times and error logs. Form submissions use a daily code derived from your IP address to limit repeated requests.</p>
    <h2>Retention and requests</h2>
    <p>Retention depends on the record, school agreement and operational needs. For school-managed records, contact your program first. To ask about access, correction or deletion, email <Contact/> with your account email and school. We may need to confirm your identity or coordinate with your school. Some records may need to be kept for transactions, legal obligations or opt-outs.</p>
    <p>If you think real patient information was entered, contact your instructor and NurseOnyx promptly. Do not repeat the sensitive information in email.</p>
    <p>See our <a href="/terms">terms of use</a>.</p>
  </Policy>
}
