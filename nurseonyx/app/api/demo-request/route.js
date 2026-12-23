export async function POST(req) {
  const fail = status => Response.json({saved:false},{status});
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  if (Number(req.headers.get('content-length')) > 4096) return fail(413);
  const input = await req.json().catch(()=>null);
  if (!input || input.website) return fail(400);
  const record = {};
  for (const [key,max] of Object.entries({name:100, school:160, email:254})) {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim() || value.length>max || /[\r\n\0]/.test(value)) return fail(400);
    record[key]=value.trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) return fail(400);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return fail(503);
  try {
    const response = await fetch(new URL('/rest/v1/demo_requests',base),{
      method:'POST', headers:{apikey:key,Authorization:'Bearer '+key,
        'Content-Type':'application/json',Prefer:'return=minimal'},
      body:JSON.stringify(record),signal:AbortSignal.timeout(9000),redirect:'error'
    });
    if (response.status===201) return Response.json({saved:true});
  } catch {}
  return fail(502);
}
