// Lancé par Netlify à chaque mise en ligne.
// 1. crée une vraie page par partie (coaching, sponsoring, team-building) à partir d'index.html
// 2. met l'adresse actuelle du site partout
// Titres et descriptions : bloc <script id="pages"> dans index.html
import {readFileSync as rd,writeFileSync as wr} from "node:fs";
const OLD="https://baptistecoaching.netlify.app",U=(process.env.URL||OLD).replace(/^http:/,"https:").replace(/\/$/,"");
const src=rd("index.html","utf8").replaceAll(OLD,U);
const P=JSON.parse(src.match(/<script type="application\/json" id="pages">([\s\S]*?)<\/script>/)[1]);
const esc=t=>t.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const put=(h,re,x)=>{if(!re.test(h))throw new Error("Introuvable : "+re);return h.replace(re,(m,a,b)=>a+x+b)};
const page=(k)=>{const g=P[k],t=esc(g.t[0]),d=esc(g.d[0]);let h=src;
 h=put(h,/(<title>)[^<]*(<\/title>)/,t);
 h=put(h,/(<meta name="description" content=")[^"]*(")/,d);
 h=put(h,/(<meta property="og:title" content=")[^"]*(")/,t);
 h=put(h,/(<meta property="og:description" content=")[^"]*(")/,d);
 h=put(h,/(<meta property="og:url" content=")[^"]*(")/,U+g.u);
 h=put(h,/(<link rel="canonical" href=")[^"]*(")/,U+g.u);
 h=put(h,/(<small id="h1s">)[^<]*(<\/small>)/,esc(g.h));
 if(k==="home")return h;
 h=h.replace(/<!--accueil-->[\s\S]*?<!--\/accueil-->\n?/,""); // texte propre à l'accueil
 return put(h,/(<body)(>)/,` data-v="${k}"`)};
for(const k in P)wr(k==="home"?"index.html":P[k].u.slice(1)+".html",page(k));
const day=new Date().toISOString().slice(0,10);
wr("sitemap.xml",`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.values(P).map(g=>`  <url><loc>${U+g.u}</loc><lastmod>${day}</lastmod></url>`).join("\n")}\n</urlset>\n`);
wr("robots.txt",rd("robots.txt","utf8").replaceAll(OLD,U));
