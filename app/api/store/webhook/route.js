import { webhook } from '../sales.mjs'
export const runtime='nodejs'
export async function POST(req){return webhook(req)}
