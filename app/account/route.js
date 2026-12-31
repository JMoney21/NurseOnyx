export const dynamic='force-dynamic'
export function GET(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 if(!url||!key)return new Response('Account service unavailable',{status:503})
 const config=JSON.stringify({url,key}).replaceAll('<','\\u003c')
 return new Response(`<!doctype html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>My account | NurseOnyx</title><link href="/customer.css?v=signin6" rel="stylesheet">
<script type="application/json" id="config">${config}</script><script src="/customer.js?v=prep6" defer></script><link rel="stylesheet" href="/partners.css?v=free1"><script src="/partners.js?v=school-demo2" defer></script><script src="/marketing-center.js?v=free1" defer></script><link rel="stylesheet" href="/contracts.css"><script src="/contracts.js" defer></script><link rel="stylesheet" href="/sales.css"><script src="/sales.js?v=prep5" defer></script><link rel="stylesheet" href="/campaigns.css"></head>
<body><header><div class="wrap row"><a href="/"><img src="/gold-brand.webp" alt="NurseOnyx"></a><nav><a href="/schools">For schools</a><a href="/products">Products</a><a href="/resources">Free guides</a><a href="/portal">Portal login</a><button id="logout" hidden>Sign out</button></nav></div></header>
<main class="wrap">
<section id="auth" class="card login" hidden><small>NURSEONYX ACCOUNT</small><h1 id="authTitle">Welcome back</h1><div role="status" id="loginMessage" hidden></div><p id="accountHint">Use your learning portal email to find your courses and receipts.</p>
<div id="notice" role="status">Opening your account…</div>
<form id="credentials"><label>Email address<input type="email" id="email" autocomplete="email" required></label><label>Password<input type="password" id="password" autocomplete="current-password" required></label>
<button class="gold" id="submit">Sign in →</button></form>
<button class="link" id="switch">Create an account</button> · <a href="/learn">School sign-in</a></section>
<section id="desk" hidden>
<div class="intro row"><div><small>STUDENT DASHBOARD</small><h1 id="hello">My account</h1><p id="identity"></p></div><button id="avatar" aria-label="Edit profile"></button></div>
<nav class="tabs"><button data-view="courses">My courses</button><button data-view="orders">Purchases</button><button data-view="profile">Profile</button><button data-view="manage" id="ownerTab" hidden>Products</button><button data-view="marketing" id="marketingTab" hidden>Marketing</button><button id="contractTab" data-view="contracts" hidden>Contracts</button><button data-view="sales" id="salesTab" hidden>Customers &amp; orders</button></nav><section id="sales" hidden></section><section id="contracts" hidden></section>
<section id="marketing" hidden>
<div class="mSide">
<small>MARKETING</small>
<button data-show="overview">Overview</button><button data-show="contacts">Contacts</button><button data-show="emails">Email campaigns</button><button data-show="schools">School prospects</button><button data-show="partners">Brand partners</button><button data-show="referrals">Referrals</button>
<small>PUBLIC PAGES</small>
<a href="/challenge">Student challenge ↗</a><a href="/schools">School programs ↗</a><a href="/ambassadors">Ambassadors ↗</a><a href="/resources">Study resources ↗</a>
<p id="mMode">Manual email only</p>
</div>
<div class="mMain"><div class="row"><h2 id="mTitle">Marketing overview</h2><button class="gold" id="mExport">Export CSV ↓</button></div>
<p id="mNotice" role="status"></p>
<div id="mStats"></div>
<div id="mGraphs"><div class="card"><div class="row"><strong>Challenge sign-ups</strong><select id="mPeriod" aria-label="Chart period"><option value="0">Last 7 days</option><option value="7">Prior week</option></select></div><div id="mChart"></div></div>
<div class="card"><strong>School pipeline</strong><div id="mPipeline"></div></div></div>
<div id="mList" class="card"><div class="row"><strong id="mSub">Recent contacts</strong><button id="mAll">View all →</button></div><input id="mSearch" type="search" placeholder="Search name, school, source or status" aria-label="Search contacts" hidden><div id="mRows"></div><button id="mMore" hidden>Show more</button></div>
<div id="mPartners" hidden></div><div id="mDrafts" class="card" hidden></div></div>
<dialog id="mDialog"><form id="mForm"><div class="row"><h3 id="mName"></h3><button type="button" id="mClose">Close</button></div>
<p id="mDetail"></p><label>Status<select id="mStage"></select></label><label>Next follow-up<input type="date" id="mDue"></label><label>Notes<textarea id="mNotes" rows="4" maxlength="3000"></textarea></label><p role="alert" id="mError"></p><button id="mEmail" type="button">Compose email</button> <button id="mSave" class="gold">Save changes</button></form></dialog></section>
<section id="manage" class="card" hidden>
<div class="row"><div><small>STORE OWNER</small><h3>Products</h3></div><button id="addProduct" class="gold">+ Add product</button></div>
<p>Published study materials appear under Coming soon without prices. Only NCLEX Prep supports checkout. Changing its $49 price or hiding it pauses new sales. Stripe pricing is managed separately. The EHR pilot links to the school application. School pricing is set in the site and outreach copy.</p>
<section aria-label="Owner study materials">
 <small>PRIVATE STUDY MATERIALS</small>
 <h3>Download and print</h3>
 <p>Open a student edition to practice, save a standalone copy or print the materials. The full kit includes PharmMaster. Only the owner can open these editions here.</p>
 <div class="row"><a class="gold" href="/study.html?product=pharm">Open PharmMaster →</a><a class="gold" href="/study.html?product=kit">Open the Survival Kit →</a></div>
 <p>Use fictional case details. These files are separate from the reviewed NCLEX-RN® bank.</p>
</section>
<label>Find a product<input id="findProduct" type="search" placeholder="Search name or category"></label>
<div id="catalogStatus" role="status"></div><div id="catalogRows"></div>
<dialog id="editor" aria-labelledby="editorTitle"><form id="productForm">
<div class="row"><h3 id="editorTitle">Add product</h3><button type="button" id="closeEditor">Cancel</button></div>
<label>Product name<input id="pName" maxlength="90" required></label>
<label>Description<textarea id="pDescription" rows="4" required maxlength="500"></textarea></label>
<label>Price in USD<input id="pPrice" type="number" required min="0" step="0.01" max="999999.99"></label>
<label>Category<select id="pCategory"><option>Study materials</option><option>Digital learning</option><option>Simulation equipment</option><option>Software</option></select></label>
<p id="period"></p>
<label>Product icon<select id="pIcon"><option value="book">Book</option><option value="prep">Digital course</option><option value="cards">Cards</option><option value="kit">Kit</option><option value="med">Medication</option><option value="scan">Barcode</option><option value="monitor">Monitor</option></select></label>
<label><input type="checkbox" id="pPublished"> Publish on the storefront</label>
<div id="editorStatus" role="alert"></div>
<div class="row"><button class="gold" id="saveProduct">Save product</button><button type="button" id="removeProduct">Delete listing</button></div>
</form></dialog></section>
<section id="courses" hidden>
<div class="grid"><article class="feature"><div class="row"><small>EXAM PREP</small><b id="badge"></b></div>
<h2>NCLEX-RN® Prep</h2><div class="sub">8 lessons and 2,000 practice items, including variants that share patient scenarios</div>
<p id="description"></p><a class="gold" id="course" href="/learn">Open course →</a>
<button type="button" class="gold" id="enroll" hidden>Buy 12 months · $49</button>
<div role="status" id="paymentStatus"></div></article>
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
</section></main><footer class="wrap">NurseOnyx　 /　 <a href="/privacy">Privacy policy</a>　 /　 <a href="/terms">Terms of use</a></footer></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; connect-src 'self' "+new URL(url).origin+"; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}})
}
