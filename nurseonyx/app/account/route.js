export const dynamic='force-dynamic'
export function GET(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 if(!url||!key)return new Response('Account service unavailable',{status:503})
 const config=JSON.stringify({url,key}).replaceAll('<','\\u003c')
 return new Response(`<!doctype html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>My account | NurseOnyx</title><link href="/customer.css" rel="stylesheet">
<script type="application/json" id="config">${config}</script><script src="/customer.js" defer></script></head>
<body><header><div class="wrap row"><a href="/"><img src="/gold-brand.webp" alt="NurseOnyx"></a><nav><a href="/products">Store</a><a href="/portal">School portal</a><button id="logout" hidden>Sign out</button></nav></div></header>
<main class="wrap">
<section id="auth" class="card login" hidden><small>NURSEONYX ACCOUNT</small><h1 id="authTitle">Welcome back</h1><p>Use your learning portal email to find your courses and receipts.</p>
<form id="credentials"><label>Email address<input type="email" id="email" autocomplete="email" required></label><label>Password<input type="password" id="password" autocomplete="current-password" required></label>
<button class="gold" id="submit">Sign in →</button></form>
<button class="link" id="switch">Create an account</button> · <a href="/learn">School sign-in</a></section>
<div id="notice" role="status">Opening your account…</div>
<section id="desk" hidden>
<div class="intro row"><div><small>STUDENT DASHBOARD</small><h1 id="hello">My account</h1><p id="identity"></p></div><button id="avatar" aria-label="Edit profile"></button></div>
<nav class="tabs"><button data-view="courses">My courses</button><button data-view="orders">Purchases</button><button data-view="profile">Profile</button></nav>
<section id="courses" hidden>
<div class="grid"><article class="feature"><div class="row"><small>EXAM PREP</small><b id="badge"></b></div>
<h2>NCLEX-RN® Prep</h2><div class="sub">8 lessons　 /　 2,000 practice questions</div>
<p id="description"></p><a class="gold" id="course" href="/learn">Open course →</a></article>
<aside class="card"><small>STUDY PLAN</small><h3 id="countdown">Set an exam date</h3><p id="target">See how much study time you have left.</p><button class="link" id="edit">Edit study plan →</button></aside></div>
<div class="card strip row"><div><small>LEARNING PORTAL</small><h3 id="sync"></h3><p id="detail"></p></div><a id="portalLink" href="/learn">Open portal ↗</a></div>
</section>
<section id="orders" class="card" hidden><small>ORDER HISTORY</small><h3>Purchases &amp; receipts</h3><div id="records" aria-live="polite"></div>
<p>Missing a purchase? <a href="mailto:jamie@nurseonyx.com?subject=Course%20access">Contact NurseOnyx</a></p></section>
<section id="profile" class="card" hidden><small>ACCOUNT SETTINGS</small><h3>Your profile</h3>
<form id="preferences"><label>Display name<input id="display" maxlength="60" autocomplete="nickname"></label>
<label>Target NCLEX date (optional)<input type="date" id="exam" min="2000-01-01" max="2100-12-31"></label>
<button class="gold">Save changes</button><span id="saved" role="status"></span></form>
<p id="member"></p><button class="link" id="copy">Copy account ID for support</button></section>
</section></main><footer class="wrap">NurseOnyx　 /　 Independent nursing education</footer></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; connect-src 'self' "+new URL(url).origin+"; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}})
}
