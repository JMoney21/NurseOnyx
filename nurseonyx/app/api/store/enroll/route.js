import { enroll, enrollmentStatus } from '../sales.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function POST(req){return enroll(req)}
export async function GET(req){return enrollmentStatus(req)}
