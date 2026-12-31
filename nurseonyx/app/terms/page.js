import Policy from '../site/Policy'

export const metadata = {
  title:'Terms of use | NurseOnyx',
  description:'Guidelines for simulation, school access, pilots and study products on NurseOnyx.'
}

export default function Terms(){
  return <Policy title="Terms of use">
    <p>These terms cover use of NurseOnyx for nursing education. If your program has a written agreement with NurseOnyx, that agreement controls in the event of a conflict about school access or services.</p>
    <h2>Simulation only</h2>
    <p>Use fictional patient details and training materials. Do not enter real patient information or use this system to manage care, communicate emergencies or make decisions about a real patient. Simulated orders, medication records and cases are teaching exercises. Faculty should review materials before assigning them.</p>
    <h2>Accounts and acceptable use</h2>
    <p>Use your own account and only the workspaces and records you are authorized to access. Keep credentials private, sign out on shared devices and notify your instructor or NurseOnyx of unexpected access. Do not interfere with other users, bypass access controls or submit misleading information.</p>
    <h2>School licenses and pilots</h2>
    <p>Submitting a demo request or pilot application does not enroll a class or start a subscription. We confirm dates, scope, fees and access with the program before a pilot begins. Schools manage enrollment and assignments under their agreement. Access may end when an assignment, subscription or pilot ends.</p>
    <h2>Student records</h2>
    <p>Schools should identify the staff who need access, the records they need and the schedule for returning or deleting those records. Use student work only for authorized educational purposes. A pilot or license ending does not automatically erase stored records. See the <a href="/privacy">privacy policy</a> for retention practices and how to request access or deletion.</p>
    <h2>Study products and billing</h2>
    <p>Free previews are separate from paid access. Coming soon items are unavailable for purchase. When enrollment is open, review the price, taxes, access period and payment terms before checkout. Contact us with an order reference for billing, refund or access questions. Do not send payment card information by email.</p>
    <p>Practice items may share scenarios. Scores and feedback are learning aids and do not guarantee exam results, licensure or clinical competency. NurseOnyx is independent of NCSBN.</p>
    <h2>Course materials and content</h2>
    <p>Use the materials within your personal or school access. Do not resell or publicly distribute course content, assessment banks or private class records without permission. Submit only content you have permission to use. We may restrict access to address misuse or protect users.</p>
    <p>Read our <a href="/privacy">privacy policy</a> for details about records and contact preferences.</p>
  </Policy>
}
