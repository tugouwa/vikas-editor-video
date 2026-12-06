// Vikas Editor Video — "After-Dark Reel Desk" design system.
// Dark warm ground, amber accent, coral secondary; Gabarito display, Public Sans text.
// Linked into every page's head by PageRenderer; tokens, chrome, type, controls, tables.
export const colors = {
  bg: "#1b1116",
  surface: "#2a1b21",
  ink: "#f9f1e6",
  inkSoft: "#cbb7ac",
  green: "#f5a93c",
  greenDeep: "#e3922a",
  greenPress: "#c67d1c",
  maroon: "#d96a55",
  maroonDeep: "#c25a45",
  cream: "#35232b",
  creamDeep: "#402a32",
  line: "#46303a",
};

export const recipeStyles = `
:root{
  --bg:${colors.bg};
  --surface:${colors.surface};
  --ink:${colors.ink};
  --ink-soft:${colors.inkSoft};
  --green:${colors.green};
  --green-deep:${colors.greenDeep};
  --green-press:${colors.greenPress};
  --maroon:${colors.maroon};
  --maroon-deep:${colors.maroonDeep};
  --cream:${colors.cream};
  --cream-deep:${colors.creamDeep};
  --line:${colors.line};
  --radius-card:18px;
  --radius-panel:12px;
  --radius-pill:999px;
  --font-display:"Gabarito","Trebuchet MS",sans-serif;
  --font-body:"Public Sans","Segoe UI",sans-serif;
  --container:1200px;
  --pad:clamp(16px,4vw,32px);
  --measure:72ch;
  --s1:6px;--s2:10px;--s3:16px;--s4:24px;--s5:36px;--s6:56px;--s7:84px;
  /* aliases the control sheet reads */
  --accent:var(--green);--accent-deep:var(--green-deep);--accent-press:var(--green-press);
  --secondary:var(--maroon);--edge:var(--line);--radius:var(--radius-panel);--radius-small:8px;
  --surface-2:var(--cream);
}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0;background:var(--bg);color:var(--ink);
  font-family:var(--font-body);font-size:17px;line-height:1.6;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
h1,h2,h3,h4{font-family:var(--font-display);font-weight:700;line-height:1.18;margin:0;color:var(--ink)}
h1,h2,h3,h4,.lead{text-wrap:balance}
p,li,figcaption{text-wrap:pretty}
p{margin:0 0 var(--s3)}
a{color:inherit}
img,svg{max-width:100%}
img{display:block}
button{font-family:inherit}
:focus-visible{outline:3px solid var(--ink);outline-offset:2px;border-radius:4px}

/* ---------- layout ---------- */
.container{max-width:var(--container);margin-inline:auto;padding-inline:var(--pad)}
main{display:block;padding-bottom:var(--s6)}
.measure{max-width:var(--measure)}
.muted{color:var(--ink-soft)}
.small{font-size:.875rem}
.skip-link{
  position:absolute;left:12px;top:-64px;z-index:80;
  background:var(--accent);color:#3a1f07;padding:12px 18px;font-weight:700;
  border-radius:0 0 10px 10px;text-decoration:none;transition:top .15s ease;
}
.skip-link:focus{top:0}

/* ---------- type scale (five steps) ---------- */
.display{font-size:clamp(2rem,1.1rem + 2.9vw,3.75rem);letter-spacing:-.01em}
.tagline{margin-top:var(--s2);color:var(--accent);font-size:1.3rem;font-family:var(--font-display);text-wrap:balance}
@media (max-width:640px){
  .hero{padding-block:var(--s3) var(--s1)}
  .display{font-size:clamp(1.55rem,1.1rem+3.4vw,2.35rem)}
  .tagline{margin-top:var(--s1);font-size:1.05rem}
  /* Self-hosted webfonts (SIL OFL 1.1 — Gabarito and Public Sans, from Google
 * Fonts). Same-origin files, preloaded in the head, so the swap to the real
 * face lands with first paint instead of reflowing the hero after it. */
@font-face{font-family:"Gabarito";font-style:normal;font-weight:400 900;font-display:swap;src:url("/fonts/gabarito-latin.woff2") format("woff2")}
@font-face{font-family:"Public Sans";font-style:normal;font-weight:400 700;font-display:swap;src:url("/fonts/public-sans-latin.woff2") format("woff2")}

.section-tight{padding-block:var(--s2)}
}
.title{font-size:clamp(1.5rem,1.05rem + 1.4vw,2.1rem)}
.heading{font-size:1.32rem}
.subhead{font-size:1.05rem;font-weight:700}
.lead{font-size:1.08rem;line-height:1.65;margin:var(--s3) 0 0;max-width:var(--measure)}

/* ---------- header ---------- */
.site-header{background:var(--surface);position:relative;z-index:40}
.header-inner{display:flex;align-items:center;gap:var(--s3);min-height:66px;padding-block:10px;position:relative}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-family:var(--font-display);font-weight:700;font-size:1.1rem;line-height:1.15;margin-right:var(--s2)}
.brand img{width:40px;height:40px;flex:none}
.brand .tag{display:block;font-family:var(--font-body);font-size:.8125rem;font-weight:400;color:var(--ink-soft);line-height:1.25}
.nav-group{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
.nav-link{display:inline-flex;align-items:center;padding:10px 12px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.94rem;color:var(--ink)}
.nav-link:hover{background:var(--cream)}
.nav-link[aria-current="page"]{background:var(--green);color:#3a1f07}
.header-actions{margin-left:auto;display:flex;align-items:center;gap:10px}
.menu-btn{display:none;align-items:center;gap:8px;min-height:44px;padding:8px 14px;border-radius:10px;border:2px solid var(--ink);background:var(--surface);font-weight:700;cursor:pointer}
.menu-btn:active{background:var(--cream-deep)}
.menu-panel{position:absolute;top:calc(100% + 6px);left:var(--pad);right:var(--pad);background:var(--surface);border-radius:var(--radius-panel);box-shadow:0 14px 34px rgba(32,20,9,.22);padding:10px;display:none;flex-direction:column;z-index:70}
.menu-panel[data-open="true"]{display:flex}
.menu-panel .nav-link{padding:14px 12px}

/* ---------- footer ---------- */
.site-footer{background:var(--surface);color:var(--ink-soft);border-top:1px solid var(--line);margin-top:var(--s7);padding:var(--s6) 0 var(--s5)}
.footer-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:var(--s5) var(--s4)}
.footer-h{font-family:var(--font-display);font-weight:700;color:var(--green);font-size:1.02rem;margin:0 0 var(--s3)}
.footer-link{display:inline-block;padding:7px 0;color:var(--ink);text-decoration:none;font-size:.95rem}
.footer-link:hover{color:var(--green);text-decoration:underline}
.footer-brand{display:flex;align-items:center;gap:10px;color:var(--ink);font-family:var(--font-display);font-weight:700;font-size:1.1rem;text-decoration:none}
.footer-brand img{width:38px;height:38px}
.footer-note{margin:var(--s5) 0 0;font-size:.9rem;color:var(--ink-soft);max-width:var(--measure);line-height:1.6}
.footer-base{margin-top:var(--s4);font-size:.85rem;color:var(--ink-soft)}
.footer-base a{color:var(--green);text-decoration:underline}

/* ---------- buttons ---------- */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:48px;padding:10px 24px;border-radius:var(--radius-pill);
  font-family:var(--font-body);font-weight:700;font-size:1rem;line-height:1.2;
  text-decoration:none;cursor:pointer;border:2px solid transparent;
  transition:background-color .2s ease,color .2s ease,transform .1s ease;
}
.btn:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.btn-primary{background:var(--green);color:#3a1f07}
.btn-primary:hover{background:var(--green-deep)}
.btn-primary:active{background:var(--green-press);transform:translateY(1px)}
.btn-primary[aria-disabled="true"]{background:#8a5a1c;color:#fdeed4;cursor:not-allowed;transform:none}
.soon-note{margin:0;display:flex;align-items:center;min-height:48px;color:var(--ink-soft);font-weight:600;font-size:1rem}
.btn-secondary{background:var(--surface);color:var(--ink);border-color:var(--ink)}
.btn-secondary:hover{background:var(--cream)}
.btn-secondary:active{background:var(--cream-deep);transform:translateY(1px)}
.btn-secondary[aria-disabled="true"]{border-color:var(--ink-soft);color:var(--ink-soft);cursor:not-allowed;transform:none;background:var(--surface)}
.btn-maroon{background:var(--maroon);color:#2e0d08}
.btn-maroon:hover{background:var(--maroon-deep)}
.btn-maroon:active{background:#5c231b;transform:translateY(1px)}
.btn-sm{min-height:42px;padding:7px 18px;font-size:1rem}
.quiet-link{
  display:inline-block;color:var(--green-deep);font-weight:700;
  text-decoration:underline;text-underline-offset:3px;
  padding:6px 2px;min-height:24px;
}
.quiet-link:hover{color:var(--green-deep)}
.cta-row{display:flex;flex-wrap:wrap;gap:var(--s3);align-items:center;margin-top:var(--s4)}
.cta-row .cta-note{font-size:.9rem;color:var(--ink-soft)}

/* ---------- forms ---------- */
.field{display:flex;flex-direction:column;gap:6px}
.label{font-weight:700;font-size:.95rem}
.input,.select{
  appearance:none;-webkit-appearance:none;width:100%;
  border:1.5px solid var(--ink-soft);background:var(--surface);color:var(--ink);
  border-radius:10px;padding:11px 14px;font-family:var(--font-body);
  font-size:1rem;min-height:48px;
}
.input::placeholder{color:#b3a096}
.input:hover,.select:hover{border-color:var(--ink)}
.input:focus-visible,.select:focus-visible{outline:3px solid var(--green);outline-offset:1px;border-color:var(--green)}
.select{
  padding-right:42px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23f9f1e6' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 16px center;
}
textarea.input{min-height:150px;resize:vertical;line-height:1.55}
.form-grid{display:grid;gap:var(--s3)}
.form-status{min-height:26px;font-weight:700;margin:0}
.form-status.ok{color:var(--green-deep)}
.form-status.err{color:var(--maroon)}

/* ---------- cards, panels, seals ---------- */
.card{background:var(--surface);border-radius:var(--radius-card);padding:var(--s4)}
.panel{background:var(--cream);border-radius:var(--radius-panel);padding:var(--s3) var(--s4)}
.band-soft{background:var(--cream);padding-block:var(--s5)}
.seal{transform:rotate(-6deg)}
.seal svg{display:block}

.card-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--s4) var(--s3);margin-top:var(--s5)}
.two-grid{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:var(--s4)}
.split-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:var(--s4)}
.stamped-card{position:relative;background:var(--surface);border-radius:var(--radius-card);padding:var(--s4);display:flex;flex-direction:column;gap:10px}
.stamped-card .seal{position:absolute;top:-16px;right:16px}
.stamped-card h3{font-size:1.08rem;margin:0}
.stamped-card p{margin:0;font-size:.95rem;color:var(--ink-soft)}
.stamped-card .takeaway{color:var(--ink)}
.stamped-card .card-actions{margin-top:auto;display:flex;flex-direction:column;gap:8px;align-items:flex-start;padding-top:6px}
.media-card{margin:0;background:var(--surface);border-radius:var(--radius-card);padding:var(--s3);position:relative}
.media-card img{border-radius:var(--radius-panel);width:100%;height:100%;object-fit:cover}
.media-card figcaption{font-size:.85rem;color:var(--ink-soft);padding-top:10px;margin:0}
.media-card .seal{position:absolute;top:-16px;left:16px;z-index:2}

/* ---------- sections rhythm ---------- */
.section{padding-block:var(--s6)}
.section-tight{padding-block:var(--s5)}
.section-head{max-width:var(--measure)}
.lead + .section-head{margin-top:var(--s4)}
.section-head p{margin-top:var(--s3)}

/* ---------- steps ---------- */
.steps{list-style:none;counter-reset:step;margin:var(--s4) 0 0;padding:0;display:grid;gap:var(--s3)}
.step{counter-increment:step;display:grid;grid-template-columns:30px 1fr;gap:12px;background:var(--surface);border-radius:var(--radius-panel);padding:var(--s3) var(--s4)}
.step::before{content:counter(step);font-family:var(--font-display);font-weight:700;font-size:1.05rem;color:var(--maroon);padding-top:2px}
.step h3{font-size:1.05rem;margin:0 0 3px}
.step p{margin:0;font-size:.96rem;color:var(--ink-soft)}

/* ---------- tables (real data only) ---------- */
.table-scroll{overflow-x:auto;border-radius:var(--radius-panel)}
table.data{width:100%;border-collapse:separate;border-spacing:0;background:var(--surface);border-radius:var(--radius-panel);font-size:.95rem}
.data th{font-family:var(--font-display);text-align:left;background:var(--cream);padding:11px 14px;border-bottom:2px solid var(--line);white-space:nowrap}
.data td{padding:9px 14px;border-bottom:1px solid var(--line);vertical-align:top}
.data tbody tr:last-child td{border-bottom:none}
.data .rowhead{font-weight:700;white-space:nowrap}
.status-working{display:inline-block;background:rgba(227,146,42,.15);color:var(--green);border-radius:999px;padding:2px 10px;font-size:.8125rem;font-weight:700;white-space:nowrap}
.status-removed{display:inline-block;background:#3a222a;color:var(--maroon);border-radius:999px;padding:2px 10px;font-size:.8125rem;font-weight:700;white-space:nowrap}
.table-note{font-size:.9rem;color:var(--ink-soft);margin:var(--s2) 0 var(--s3)}
.data .rowhead .quiet-link,.data td .quiet-link{padding:0 2px}

/* ---------- FAQ ---------- */
.faq{display:flex;flex-direction:column;gap:10px;margin-top:var(--s4);max-width:var(--measure)}
.faq details{background:var(--surface);border-radius:var(--radius-panel)}
.faq summary{cursor:pointer;min-height:48px;padding:12px 18px;font-weight:700;font-size:1rem;display:flex;align-items:center;gap:12px;border-radius:var(--radius-panel)}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";margin-left:auto;font-family:var(--font-display);font-size:1.35rem;color:var(--maroon);line-height:1}
.faq details[open] summary::after{content:"\\2212"}
.faq details p{margin:0;padding:0 18px 16px;color:var(--ink-soft)}

/* ---------- the grabber (verified-library tool) ---------- */
.grabber{background:var(--surface);border:2px solid var(--ink);border-radius:var(--radius-card);padding:var(--s5) var(--s4);position:relative}
.grab-top{display:flex;flex-wrap:wrap;gap:var(--s1) var(--s3);align-items:baseline;justify-content:space-between}
.grab-title{font-family:var(--font-display);font-weight:700;font-size:1.18rem;margin:0 0 var(--s2)}
.grab-controls{display:grid;grid-template-columns:minmax(210px,250px) minmax(0,1fr);gap:var(--s3);margin-top:var(--s3);align-items:end}
.grab-meta{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;margin-top:var(--s3);font-size:.9rem;color:var(--ink-soft)}
.grab-hint{margin:var(--s3) 0 0;color:var(--ink-soft);font-size:.97rem}
.grab-error{margin:var(--s3) 0 0;padding:12px 18px;border-radius:var(--radius-panel);background:#3a222a;color:var(--maroon);font-weight:700;font-size:.95rem}
.entries{display:flex;flex-direction:column;gap:10px;margin-top:var(--s3)}
.entry{
  display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px 14px;align-items:center;
  background:var(--cream);border-radius:var(--radius-panel);padding:12px 14px;
  animation:stamp-in .35s cubic-bezier(.2,.9,.3,1.15) both;
}
.entry:hover{background:var(--cream-deep)}
.entry-main{min-width:0}
.entry-name{font-weight:700;font-size:1rem;margin:0}
.entry-blurb{font-size:.92rem;color:var(--ink-soft);margin:2px 0 0;overflow-wrap:anywhere}
.entry-stats{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chip{display:inline-flex;align-items:center;gap:5px;background:var(--surface);border-radius:999px;padding:3px 11px;font-size:.8125rem;font-weight:700;color:var(--ink)}
.entry-action{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.entry-note{font-size:.8125rem;line-height:1.45;color:var(--ink-soft);max-width:210px;text-align:right;margin:0}
.entries-note{font-size:.875rem;line-height:1.5;color:var(--ink-soft);margin:0 0 14px;max-width:72ch}
.entry-source{font-size:.82rem}
.entry-media{position:relative;margin:8px 0 0;border-radius:12px;overflow:hidden;background:var(--surface);line-height:0}
.entry-media video,.entry-media img{width:100%;height:150px;object-fit:cover;display:block}
.entry-stats-over{position:absolute;left:0;right:0;bottom:0;margin:0;padding:7px 10px;background:rgba(20,8,12,.62);backdrop-filter:blur(2px)}
.entry-stats-over .chip{background:rgba(249,241,230,.14);color:var(--ink)}
.entry-steps{margin:6px 0 0;padding-left:22px;display:grid;gap:6px;font-size:.9rem;line-height:1.5;color:var(--ink-soft)}
.entry-steps li::marker{font-weight:700;color:var(--ink)}
.qr-panel,.qr-wrap{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:16px;align-items:center;background:var(--surface);border-radius:var(--radius-panel);padding:12px 14px;animation:stamp-in .3s ease both}
.qr-wrap svg{flex:none;background:#fff;padding:6px;border-radius:8px}
.qr-caption{font-weight:700;margin:0}
.qr-note{font-size:.85rem;color:var(--ink-soft);max-width:44ch;margin:4px 0 0}
.grid-auto{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:var(--s4) var(--s3);margin-top:var(--s4)}
.legal-section{margin-bottom:var(--s5)}
.legal-section h2{margin-bottom:var(--s2)}
.legal-item{margin:var(--s3) 0 0;padding-left:0}
.legal-item h3{font-size:1.02rem;margin-bottom:4px}
.legal-item p{margin:0;color:var(--ink-soft)}
.copied{background:var(--green);color:#3a1f07}
@keyframes stamp-in{from{opacity:0;transform:rotate(-3deg) scale(.97)}to{opacity:1;transform:none}}
.grab-footnote{margin:var(--s3) 0 0;font-size:.85rem;color:var(--ink-soft)}
.grab-start{margin-top:var(--s5);min-width:230px}
.band{background:var(--cream)}
.stamp-board{margin:0;background:var(--surface);border-radius:var(--radius-card);padding:var(--s4)}
.stamp-board-title{font-family:var(--font-display);font-weight:700;font-size:1.02rem;margin:0 0 8px}
.stamp-board-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;background:var(--cream);border-radius:var(--radius-panel);padding:9px 14px;margin:0 0 8px}
.stamp-board-row strong{font-size:.95rem}
.stamp-board-row span{color:var(--ink-soft);font-size:.92rem}
.stamp-board figcaption{font-size:.85rem;color:var(--ink-soft);margin-top:2px}
.stamp-row{display:flex;margin-top:auto;padding-top:6px}
.stamp-tag{display:inline-flex;align-items:center;background:var(--surface-2,#35232b);border:1.5px solid var(--line);color:var(--ink);border-radius:999px;padding:3px 12px;font-size:.8125rem;font-weight:700}

/* ---------- pricing ---------- */
.billing-toggle{display:inline-flex;gap:4px;background:var(--surface);border-radius:var(--radius-pill);padding:4px}
.billing-toggle button{min-height:44px;padding:8px 22px;border-radius:var(--radius-pill);border:none;background:transparent;font-weight:700;font-size:.95rem;color:var(--ink);cursor:pointer}
.billing-toggle button[aria-pressed="true"]{background:var(--green);color:#3a1f07}
.billing-toggle button:active{transform:translateY(1px)}
.plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,380px));justify-content:center;gap:var(--s3);margin-top:var(--s4)}
.plan{background:var(--surface);border-radius:var(--radius-card);padding:var(--s4);display:flex;flex-direction:column;gap:12px;min-width:0}
.plan h3{font-size:1.15rem;margin:0}
.plan-featured{box-shadow:none;outline:3px solid var(--green);outline-offset:-3px}
.price-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}
.price-big{font-family:var(--font-display);font-weight:700;font-size:2.55rem;line-height:1;letter-spacing:-.01em}
.price-was{font-size:1.05rem;color:var(--ink-soft);text-decoration:line-through}
.price-note{font-size:.88rem;color:var(--ink-soft);margin:0}
.plan ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.plan li{display:grid;grid-template-columns:1fr;gap:2px;font-size:1rem;padding:9px 12px;background:var(--cream);border-radius:10px}
.plan li strong{font-size:.95rem}
.plan li span{color:var(--ink-soft)}
.plan .btn{margin-top:auto}
[data-billing="month"] .plan[data-period="year"]{display:none}
[data-billing="year"] .plan[data-period="month"]{display:none}
.plan-hidden{display:none}
.entry-prompt{
  grid-column:1/-1;background:var(--surface);border-radius:10px;
  padding:12px 14px;font-size:.87rem;line-height:1.55;color:var(--ink);
  font-family:var(--font-body);
  white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0;
}
.entry-details summary{
  cursor:pointer;font-size:.85rem;font-weight:700;color:var(--green);
  text-decoration:underline;text-underline-offset:3px;min-height:24px;
}
.entry-details[open] summary{margin-bottom:8px}
.hero{padding-block:var(--s4) var(--s2);position:relative}
.hero-grid{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--s4);align-items:start}
.hero-seal{justify-self:end;padding-top:6px}
.list-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--s4) var(--s3);margin-top:var(--s5)}
.prose-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s3);margin-top:var(--s4)}
.form-card{background:var(--surface);border-radius:var(--radius-card);padding:var(--s4)}
.form-card h2{font-size:1.25rem;margin:0 0 var(--s2)}
.trust{display:flex;flex-wrap:wrap;gap:var(--s2) var(--s4);align-items:center;margin-top:var(--s3)}

/* ---------- data rows / account ---------- */
.data-rows{display:grid;gap:10px;margin:var(--s4) 0 0}
.data-row{display:grid;grid-template-columns:minmax(120px,180px) 1fr;gap:12px;background:var(--surface);border-radius:var(--radius-panel);padding:12px 16px}
.data-row dt{font-weight:700;font-size:.95rem;margin:0}
.data-row dd{margin:0;color:var(--ink-soft);font-size:.95rem}

/* ---------- closing action ---------- */
.closing{
  display:flex;flex-wrap:wrap;gap:var(--s3) var(--s4);align-items:center;justify-content:space-between;
}
.closing .btn{min-width:240px;text-align:center}
.closing h2{font-size:1.3rem;max-width:30ch}
.closing p{margin:6px 0 0;color:var(--ink-soft);max-width:52ch}

/* ---------- prose ---------- */
.prose{max-width:var(--measure)}
.prose p{margin:0 0 var(--s3)}
.prose p:last-child{margin-bottom:0}

/* ---------- responsive ---------- */
@media (max-width:1020px){
  .card-grid{grid-template-columns:repeat(2,1fr)}
  .two-grid,.split-grid{grid-template-columns:1fr}
  .plans{grid-template-columns:1fr;max-width:620px;margin-inline:auto;margin-top:var(--s4)}
}
@media (max-width:760px){
  body{font-size:16.5px}
  .header-inner{min-height:58px;gap:var(--s2)}
  .nav-group{display:none}
  .menu-btn{display:inline-flex}
  .header-actions .btn-primary{min-height:42px;padding:8px 16px;font-size:.9rem}
  .hero{padding-block:var(--s3) var(--s4)}
  .display{font-size:1.9rem}
  .hero .lead{font-size:1rem;margin-top:var(--s2)}
  .section{padding-block:var(--s5)}
  .card-grid{grid-template-columns:1fr}
  .grab-controls{grid-template-columns:1fr}
  .entry{grid-template-columns:52px minmax(0,1fr)}
  .entry-action{grid-column:1/-1;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap}
  .entry-note{max-width:none;text-align:left}
  .entry-action .btn{flex:none}
  .brand{font-size:.98rem}
  .brand .tag{display:none}
  .menu-btn .menu-label{display:none}
  .menu-btn{padding:8px 10px}
  .header-actions{gap:6px}
  .grab-start{width:100%}
  .grabber{border-radius:0;padding:var(--s3)}
  .closing{gap:var(--s3)}
  .plan{padding:var(--s3)}
  .price-big{font-size:2.2rem}
  .footer-grid{gap:var(--s4)}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
/* --- late additions (page compositions) --- */
.hero{position:relative}
.hero-stamp{justify-self:end;padding-top:6px}
@media (max-width:1000px){.hero-stamp{display:none}}
.split{display:grid;grid-template-columns:minmax(0,var(--measure)) minmax(0,1fr);gap:var(--s5);align-items:start}
.aside-facts{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:var(--s4)}
.aside-facts-title{font-family:var(--font-display);font-weight:700;margin:0 0 var(--s2)}
.aside-facts ul{list-style:none;margin:0;padding:0;display:grid;gap:var(--s2)}
.aside-facts li{margin:0}
.aside-facts a{color:var(--accent);font-weight:600}
.split>*{min-width:0}
@media(max-width:900px){.split{grid-template-columns:minmax(0,1fr)}}
img,video,canvas{max-width:100%}
.split-form{grid-template-columns:minmax(0,var(--measure)) minmax(0,1fr)}
@media (max-width:1000px){.split,.split-form{grid-template-columns:1fr}}
.panel-grid{display:grid;gap:var(--s3);grid-template-columns:repeat(auto-fit,minmax(250px,1fr));margin-top:var(--s5)}
.panel-grid .panel{margin:0}
.intro-panel{max-width:var(--measure);margin:0 0 var(--s4)}
.table-card{margin-top:var(--s5);padding:var(--s3)}
.plan-badge{display:inline-block;vertical-align:middle;margin-left:10px;background:var(--maroon);color:#2e0d08;border-radius:999px;padding:3px 12px;font-size:.8125rem;font-weight:700}
.price-per{font-size:1rem;font-weight:700;color:var(--ink-soft);margin-left:6px}
.pricing-main .hero-grid{grid-template-columns:1fr}
.pricing-main .hero-grid>div{max-width:72ch;margin-inline:auto}
.pricing-main .prose{margin-inline:auto}
.pricing-main .section-head{max-width:72ch;margin-inline:auto}
.plan-body p{font-size:.95rem;color:var(--ink-soft)}
.contact-guides{display:flex;flex-direction:column;gap:var(--s3)}
.guide-panel h2{margin-bottom:8px}
.guide-item{margin:8px 0 0;font-size:1rem;color:var(--ink-soft)}
.guide-item strong{color:var(--ink)}
.site-footer nav{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.footer-link{display:block}

@media (max-width:760px){.grabber{padding:var(--s4) var(--s3)}}

/* Pro-gated surfaces: house ad slot, full-pack copy, trend chips, lock pages */
.card-links{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.trend-chip{display:inline-block;background:rgba(245,169,60,.14);border:1px solid rgba(245,169,60,.45);color:var(--green);border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:700}
.trend-filter{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.trend-filter .chip{cursor:pointer}
.entry{transition:transform .2s ease}
.btn{transition:transform .2s ease,background-color .2s ease,color .2s ease}
.entry:active{transform:scale(.992)}
.btn:active{transform:translateY(1px)}
.copyall-btn{margin-top:var(--s4)}
.copyall-note{margin-top:8px;font-size:.95rem;color:var(--ink-soft)}
.copyall-note a{color:var(--green);font-weight:700}
.ad-slot{margin-top:var(--s4);border:1px dashed var(--ink-soft);background:var(--surface);border-radius:12px;padding:12px 16px;display:flex;gap:12px;align-items:baseline}
.ad-label{font-size:.72rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft);border:1px solid var(--line);border-radius:6px;padding:2px 8px;flex:none}
.ad-line{margin:0;color:var(--ink-soft);font-size:.95rem}
.ad-line a{color:var(--accent);font-weight:700}
.ratings-line{margin:10px 0 0;font-size:.95rem;color:var(--ink-soft)}
.ratings-line a{color:var(--green);font-weight:700}
.lock-panel{max-width:640px;margin:var(--s5) auto;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:var(--s5);text-align:center}
.lock-panel .lock-icon{font-size:2rem;margin:0 0 8px}
.lock-panel h2{margin:0 0 10px}
.lock-actions{display:flex;gap:14px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:var(--s4)}
.lock-signin{font-size:.9rem;margin-top:var(--s3)}
.digest-status{display:inline-flex;gap:8px;align-items:center;border:1px solid var(--ink-soft);border-radius:999px;padding:4px 12px;font-size:.9rem;color:var(--ink-soft);background:var(--surface)}
.digest-status[data-connected="true"]{border-color:var(--green);color:var(--green)}

/* Gemini prompt detail page: copy-ready prompt cards reuse .panel,
   .entry-prompt and the standard copy button; only spacing and wrap are new. */
.prompt-card h3{margin:0}
.prompt-card pre{margin:var(--s3) 0;white-space:pre-wrap}

/* Reel Maker tool: one bounded panel, two columns on desktop —
   controls left, 9:16 frame right; chips, drop zone, primary, progress,
   result in the approved dark palette. */
.reel-stage{display:grid;gap:var(--s3);align-items:start;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:var(--s4)}
@media (min-width:860px){.reel-stage{grid-template-columns:minmax(0,1fr) 300px}}
.reel-card{background:var(--surface);border:1px solid var(--edge);border-radius:var(--radius);padding:var(--s3);display:grid;gap:var(--s2)}
.reel-tabs{border:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.reel-legend{padding:0;margin:0 0 8px;font-size:.9rem;font-weight:600;color:var(--ink-soft)}
.reel-chip{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--edge);border-radius:999px;padding:9px 16px;min-height:44px;font-size:.95rem;cursor:pointer;color:var(--ink);background:var(--surface-2);transition:border-color .15s ease,background .15s ease}
.reel-chip:hover{border-color:var(--accent)}
.reel-chip input{appearance:none;width:16px;height:16px;margin:0;border:2px solid var(--ink-soft);border-radius:50%;display:grid;place-content:center;cursor:pointer;accent-color:var(--accent)}
.reel-chip input:checked{border-color:var(--accent)}
.reel-chip input:checked::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent)}
.reel-chip:has(input:checked){border-color:var(--accent);background:var(--accent);color:#3a1f07}
.reel-chip:has(input:checked) input{border-color:#3a1f07}
.reel-chip:has(input:checked) input:checked::before{background:#3a1f07}
.reel-select{appearance:none;min-height:44px;padding:10px 40px 10px 14px;border:1px solid var(--ink-soft);border-radius:var(--radius-small);background:var(--surface-2) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23f5a93c' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 14px center;color:var(--ink);font:inherit;cursor:pointer;transition:border-color .15s ease}
.reel-select:hover{border-color:var(--accent)}
.reel-select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.reel-sample{background:none;border:none;padding:10px 14px;margin-top:10px;font:inherit;font-size:.9rem;color:var(--ink-soft);text-decoration:underline;cursor:pointer;min-height:40px;border-radius:8px}
.reel-sample:hover{color:var(--accent)}
.reel-sample:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.reel-drop{display:flex;gap:var(--s2);align-items:center;flex-wrap:wrap;border:2px dashed var(--edge);border-radius:var(--radius-small);padding:var(--s2);transition:border-color .15s ease,background .15s ease}
.reel-drop.reel-dragover{border-color:var(--accent);background:rgba(245,169,60,.08)}
.reel-choose{flex:none}
.reel-hint{margin:0;font-size:.9rem;color:var(--ink-soft)}
.reel-actions{margin:0}
.reel-primary{width:100%;min-height:52px}
.reel-error{color:#ffb3a7;background:rgba(217,106,85,.14);border:1px solid var(--secondary);border-radius:var(--radius-small);padding:10px 14px;margin:0;font-size:.95rem}
.frame916{position:relative;border-radius:var(--radius);overflow:hidden;background:#120a0e;align-self:stretch;display:flex;flex-direction:column}
.frame916[data-state="idle"]{background:var(--surface-2);border:2px dashed var(--line);aspect-ratio:9/16;display:flex;align-items:center;justify-content:center}
.frame916[data-state="idle"] canvas{display:none}
.frame916[data-state="idle"] .frame-note{position:static;background:none;padding:16px;text-align:center;color:var(--ink-soft)}
.frame916 canvas{width:100%;aspect-ratio:9/16;display:block}
.reel-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}
.frame-note{position:absolute;inset:auto 0 0 0;margin:0;padding:12px 16px;font-size:.9rem;color:var(--ink-soft);background:rgba(18,10,14,.7)}
.frame-count{position:absolute;top:12px;left:12px;background:rgba(18,10,14,.72);color:var(--accent);border-radius:999px;padding:4px 12px;font-size:.9rem;font-family:var(--font-display);font-variant-numeric:tabular-nums}
.frame-progress{position:absolute;inset:auto 0 0 0;padding:12px 16px;background:rgba(18,10,14,.78)}
.frame-progress progress{width:100%;height:12px;accent-color:var(--accent)}
.frame-progress p{margin:6px 0 0;font-size:.9rem;color:var(--ink)}
.frame-actions{position:absolute;inset:auto 0 0 0;display:grid;gap:8px;padding:12px 16px;background:rgba(18,10,14,.78)}
.frame-actions .reel-meta{margin:0;font-size:.85rem;color:var(--ink-soft)}
.frame-actions .btn{width:100%}
.reel-stage[data-state="success"] .frame916{animation:reel-in .35s ease}
@keyframes reel-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.reel-stage[data-state="success"] .frame916{animation:none}}

/* VN code page: real scannable QR cards above the verified settings table. */
.qr-grid{display:grid;gap:var(--s3);grid-template-columns:repeat(auto-fit,minmax(230px,1fr));margin:var(--s3) 0}
.qr-card{display:grid;gap:10px;justify-items:start;background:var(--surface);border:1px solid var(--edge);border-radius:var(--radius);padding:var(--s3)}
.qr-card canvas{border-radius:8px;border:1px solid var(--line);background:#fff}
.qr-checked{margin:0;font-size:.85rem;font-weight:700;color:var(--green)}
.qr-style{margin:0;font-size:1.05rem}
.qr-note{margin:0;font-size:.9rem;color:var(--ink-soft)}
.qr-hint{margin:0;font-size:.95rem;color:var(--ink-soft);max-width:64ch}

`;
