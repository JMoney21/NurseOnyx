import {randomBytes} from 'node:crypto';
export const runtime='nodejs';
export async function POST(req){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const fail=(error,status=400)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(!url||!key||!secret)return fail('Server configuration missing',503);
 const auth=req.headers.get('authorization');if(!auth?.startsWith('Bearer '))return fail('Sign in required',401);
 const headers={apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'};
 try{const {sid,student,action,patient,password:chosen}=await req.json();if(![sid,student].every(x=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)))return fail('Invalid record');
 const check=await fetch(url+'/rest/v1/rpc/nox_student_target',{method:'POST',headers:{apikey:key,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({sid,student}),cache:'no-store'});if(!check.ok)return fail('Permission denied',403);const s=await check.json();if(!s)return fail('Student not found',404);
 const path=url+'/rest/v1/nox_students?id=eq.'+student+'&school_id=eq.'+sid;
 if(action==='assign'){if(!Array.isArray(patient)||patient.length>5||new Set(patient).size!==patient.length||!patient.every(x=>['1','2','3','4','5'].includes(x)))return fail('Invalid patient');const r=await fetch(path,{method:'PATCH',headers,body:JSON.stringify({assigned_patients:patient,assigned_patient:patient[0]||null})});return r.ok?Response.json({ok:true}):fail('Assignment failed',500)}
 if(action!=='activate'&&action!=='reset')return fail('Unknown action');
 if(chosen!==undefined&&(typeof chosen!=='string'||chosen.length<6||Buffer.byteLength(chosen,'utf8')>72))return fail('Password must be at least 6 characters and at most 72 UTF-8 bytes');
 const password=chosen===undefined?randomBytes(18).toString('base64url')+'!aA7':chosen;
 if(s.auth_user_id){if(action!=='reset')return fail('Already activated');const r=await fetch(url+'/auth/v1/admin/users/'+s.auth_user_id,{method:'PUT',headers,body:JSON.stringify({password})});if(!r.ok)return fail('Password reset rejected by authentication service',400)}else{if(action!=='activate')return fail('Activate first');const email=s.username+'@'+sid+'.students.nurseonyx.com';const r=await fetch(url+'/auth/v1/admin/users',{method:'POST',headers,body:JSON.stringify({email,password,email_confirm:true})});const u=await r.json();if(!r.ok||!u.id)return fail('Account creation failed',409);const m=await fetch(path+'&auth_user_id=is.null',{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({auth_user_id:u.id})});if(!m.ok||!(await m.json()).length){await fetch(url+'/auth/v1/admin/users/'+u.id,{method:'DELETE',headers});return fail('Account linking failed',500)}}
 return Response.json({ok:true,...(chosen===undefined?{password}:{})},{headers:{'Cache-Control':'no-store'}});
 }catch{return fail('Account operation failed',500)}
}
