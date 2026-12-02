import { cp, mkdir, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { esc, header, footer, about, schema, translator, legalBody, licenseBody, privacyBody, logo } from '../src/components.mjs';
const c=JSON.parse(await readFile('config/practice.json','utf8'));
const preview=process.argv.includes('--preview');
const out=preview?'dist-preview':'dist';
const locales={};for(const name of ['ru-RU','en'])locales[name]=JSON.parse(await readFile(`src/locales/${name}.json`,'utf8'));
const l=locales[c.locale];if(!l)throw new Error(`Unsupported locale: ${c.locale}`);
for(const key of ['brandName','practiceName','practiceType','regionName','regionCode','legalEntity','locale','siteUrl'])if(!c[key])throw new Error(`Missing config: ${key}`);
if(c.licenseVerified && c.licenseStatus!=='executed')throw new Error('Verified licence requires executed status');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await cp('public',out,{recursive:true});
const pages=[];
const json=JSON.stringify(schema(c)).replaceAll('<','\\u003c');
const structured=`<script type="application/ld+json">${json}</script>`;
const previewMeta=preview?'<meta name="robots" content="noindex,nofollow">':'';
async function save(path,text){await mkdir(dirname(join(out,path)),{recursive:true});await writeFile(join(out,path),text);pages.push(path);}
async function walk(dir,base=''){for(const entry of await readdir(dir,{withFileTypes:true})){const rel=join(base,entry.name);if(entry.isDirectory())await walk(join(dir,entry.name),rel);else if((entry.name.endsWith('.html')||entry.name.endsWith('.txt'))){
 const t=translator(c,l), replacements={HEADER:header(c,l,preview),FOOTER:footer(c,l,preview),ABOUT:about(c,l,preview),EMAIL:esc(c.contacts.email),SITE_URL:esc(c.siteUrl),CONTACT_ADDRESS:esc(c.contacts.address),TITLE:t(l.title),DESCRIPTION:t(l.description),TEAM_LEAD:`<div class="team-lead"><h3>${esc(c.legalDetails.director)}</h3><p>Генеральный директор ${esc(c.legalEntity)}</p></div>`,SEO:structured+previewMeta};
 const html=(await readFile(join(dir,entry.name),'utf8')).replace(/\{\{([A-Z_]+)\}\}/g,(_,key)=>{if(!(key in replacements))throw new Error(`Unknown template: ${key}`);return replacements[key];});
 await save(rel,html);
}}}
await walk('src/templates');
for(const [locale,loc] of Object.entries(locales)) {
 const prefix=locale==='ru-RU'?'':'en/';
 for(const [slug,title,body] of [['legal',loc.legalTitle,legalBody(c,loc,preview)],['brand-license',loc.brandTitle,licenseBody(c,loc,preview)],['privacy',loc.privacyTitle,privacyBody(c,loc)]]){
  const other=locale==='ru-RU'?`/en/${slug}`:`/${slug}`;
  await save(`${prefix}${slug}/index.html`,`<!doctype html><html lang="${loc.language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} — ${esc(c.practiceName)}</title><meta name="description" content="${title}. ${esc(c.legalEntity)}. ${esc(c.practiceName)}."><link rel="canonical" href="${esc(c.siteUrl)}/${prefix}${slug}"><link rel="alternate" hreflang="ru" href="${esc(c.siteUrl)}/${slug}"><link rel="alternate" hreflang="en" href="${esc(c.siteUrl)}/en/${slug}"><link rel="stylesheet" href="/styles.css"><link rel="icon" href="/assets/light.svg" type="image/svg+xml"><script src="/app.js" defer></script>${structured}${previewMeta}</head><body>${header(c,loc,preview)}<main id="main" class="legal-page section"><div class="legal-page-heading"><p class="eyebrow">${esc(c.practiceName)}</p><a href="${other}" lang="${loc.language==='ru'?'en':'ru'}">${loc.language==='ru'?'English':'Русский'}</a></div><h1>${title}</h1>${preview?`<p class="preview-note">${loc.preview}</p>`:''}${body}</main>${footer(c,loc,preview)}</body></html>`);
 }
}
if(preview){await save('brand-system/index.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Logo variants — Cityscape</title><link rel="stylesheet" href="/styles.css"></head><body><main class="section"><h1>Cityscape · Logo system</h1><p>${l.preview}</p><div class="logo-gallery">${['light','dark'].flatMap(theme=>['global','regional','compact','legal'].map(variant=>`<section class="logo-sample ${theme}"><h2>${variant} · ${theme}</h2>${logo(c,l,{variant,theme,preview:true})}</section>`)).join('')}</div></main></body></html>`);}
await writeFile(join(out,'robots.txt'),preview?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nSitemap: ${c.siteUrl}/sitemap.xml\n`);
await writeFile(join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.filter(p=>p.endsWith('.html')&&!['404.html','brand-system/index.html'].includes(p)).map(p=>`<url><loc>${esc(c.siteUrl)}/${p.replace(/index\.html$/,'').replace(/\/$/,'')}</loc></url>`).join('')+'</urlset>');
const hash=createHash('sha256').update(json).digest('base64');
const vercel=JSON.parse(await readFile('vercel.json','utf8'));
for(const rule of vercel.headers)for(const h of rule.headers)if(h.key==='Content-Security-Policy')h.value=h.value.replace(/script-src 'self'(?: 'sha256-[^']+')?/,`script-src 'self' 'sha256-${hash}'`);
if(!preview)await writeFile('vercel.json',JSON.stringify(vercel,null,2)+'\n');
console.log(`Built ${pages.length} pages into ${out}/; licence ${c.licenseVerified?'confirmed by user':'not confirmed'}; mode ${preview?'local preview':'public'}`);
