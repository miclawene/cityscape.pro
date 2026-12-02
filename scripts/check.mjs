import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { licenseAllowed, logo, about, footer, legalBody, licenseBody, schema } from '../src/components.mjs';
const c=JSON.parse(await readFile('config/practice.json','utf8')), l=JSON.parse(await readFile('src/locales/ru-RU.json','utf8'));
const unverified={...c,licenseVerified:false};
assert.equal(licenseAllowed(unverified),false);assert.equal(licenseAllowed(unverified,true),true);
assert.equal(licenseAllowed({...c,licenseStatus:'expired'}),false);
for(const render of [about,footer,legalBody,licenseBody])assert.doesNotMatch(render(unverified,l),/Licensed Practice|лицензионного соглашения/);
assert.doesNotMatch(logo(unverified,l),/LICENSED PRACTICE/);
assert.match(logo(unverified,l,{preview:true}),/LICENSED PRACTICE/);
for(const variant of ['global','compact'])assert.doesNotMatch(logo(c,l,{variant}),/LICENSED PRACTICE/);
for(const variant of ['regional','legal'])assert.match(logo(c,l,{variant}),/LICENSED PRACTICE/);
assert.doesNotMatch(JSON.stringify(schema(c)),/parentOrganization|subOrganization|ownership/);
assert.equal(schema(c)['@graph'][0].name,c.legalEntity);assert.equal(schema(c)['@graph'][1]['@type'],'Brand');
assert.equal(c.legalDetails.postalCode,null);assert.equal(c.rightsHolder,null);assert.equal(c.licenseRegistryUrl,null);
let files=[];async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else files.push(p);}}await walk('dist');
const htmls=files.filter(p=>p.endsWith('.html'));let checkedLinks=0;
for(const p of htmls){const html=await readFile(p,'utf8');assert.doesNotMatch(html,/\{\{[A-Z_]+\}\}|undefined|®|Филиал Cityscape|Дочерняя компания Cityscape|Официальное представительство/);assert.match(html,/<html lang=/);assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,p);
 for(const match of html.matchAll(/(?:src|href)="([^"#]+)(?:#[^"]*)?"/g)){
  const url=match[1];if(/^(https?:|mailto:|tel:)/.test(url))continue;
  const path=join('dist',url.split('?')[0]);const exists=await stat(path).catch(()=>null);assert.ok(exists,`${p}: missing ${url}`);checkedLinks++;
 }
 const match=html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);if(match){assert.equal(JSON.parse(match[1])['@graph'][0].taxID,'7811533620');const hash=createHash('sha256').update(match[1]).digest('base64');assert.match(await readFile('vercel.json','utf8'),new RegExp(hash.replace(/[+]/g,'\\+')));}
}
assert.ok(!files.some(p=>p.includes('brand-system')));assert.ok(!(await readFile('dist/robots.txt','utf8')).includes('Disallow: /'));
assert.match(await readFile('dist-preview/robots.txt','utf8'),/Disallow: \//);
assert.match(await readFile('dist-preview/brand-system/index.html','utf8'),/noindex,nofollow/);
console.log(`PASS: licence publication gate, four logo variants, Organization/Brand separation, ${htmls.length} pages, ${checkedLinks} local references, CSP hash and preview isolation.`);
