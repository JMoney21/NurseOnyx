import {origin} from './site/info'
export const metadata = {
  metadataBase: new URL(origin),
  verification: {google: 'ZZF-jQTViCXQGZHx9YpFEN0M0aprcVOap9Wgn6fu9C0'},
  title: 'NurseOnyx | Simulated EHR for nursing programs',
  description: 'Teach clinical documentation, medication scanning and shift handoff in a simulated EHR. See the student chart and instructor controls in a 15-minute faculty demo.',
  icons: {icon:'/nurseonyx-icon.png'}
}
export default function Layout({children}){return <html lang="en"><body>{children}</body></html>}
