import Frame from '../outreach/Frame'
import Challenge from './Challenge'
import SignUp from '../outreach/SignUp'
export const metadata={title:'Free 7-day NCLEX® study challenge | NurseOnyx',description:'Try three practice questions and follow a seven-day nursing study plan with a printable worksheet.'}
export default function Page(){return <Frame active="challenge"><Challenge/><div className="wide narrow"><SignUp kind="challenge"/></div></Frame>}
