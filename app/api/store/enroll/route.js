import { enroll } from '../sales.mjs'
export const runtime='nodejs'
export async function POST(req){return enroll(req)}
import {available,reply} from '../sales.mjs'
export const dynamic='force-dynamic'
export async function GET(){return reply({available:await available()})}
