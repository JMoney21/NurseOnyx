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
    <h2>Student records and FERPA</h2>
    <p>Our patient cases are fictional. Work linked to a student, such as an assessment, a medication scan or an instructor’s grade, may be part of that student’s education record under the Family Educational Rights and Privacy Act (FERPA).</p>
    <p>For school-managed records, your program determines who needs access for teaching or assessment. When a school uses NurseOnyx under FERPA’s school official exception, the school directs how its education records are used and maintained. Use and sharing are limited to the authorized educational purpose and any other disclosures permitted by law.</p>
    <p>To view or request a correction to a school record, start with your program’s records office or designated administrator. We can help your program locate the record. For an individual study account, contact us directly.</p>
    <h2>Technology and service providers</h2>
    <p>Pages may store sign-in sessions, simulation preferences, saved study steps and referral codes in your browser. Some information remains after you close the tab. Sign out and clear saved site data on shared devices. Clearing storage may remove local progress.</p>
    <p>Vercel hosts the site. Supabase supports sign-in and data storage. Email providers such as Resend and SendCorex process outgoing messages. Service providers may process network addresses, request times and error logs. Form submissions use a daily code derived from your IP address to limit repeated requests.</p>
    <h2>How long we keep information</h2>
    <p><strong>School records.</strong> The school agreement or the program’s instructions determine when we return or delete assignments, charts, messages, scan logs and grades. A two-week pilot or annual license ending does not automatically delete these records. Without a specified deadline, they can remain on file indefinitely until an authorized deletion is completed.</p>
    <p><strong>Study accounts and inquiries.</strong> We have no fixed automatic deletion period for account information, progress, demo requests or outreach history. These records can remain on file until deleted. A course access period limits access to the course and does not set a deletion date. We may retain transaction records to meet legal obligations and opt-out records to honor your preferences.</p>
    <p><strong>Browser storage.</strong> Signing out clears the active sign-in session in that tab. Saved challenge progress and referral information may remain on the device until you clear site data.</p>
    <h2>Requests and support</h2>
    <p>For help with access, correction, return or deletion, email <Contact/> with your account email and school, if applicable. We may need to verify your identity or confirm the request with your school. Outstanding records requests and legal preservation obligations may delay deletion.</p>
    <p>If you think real patient information was entered, contact your instructor and NurseOnyx promptly. Do not repeat the sensitive information in email.</p>
    <p>See our <a href="/terms">terms of use</a>.</p>
  </Policy>
}
