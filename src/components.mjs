export const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const licenseAllowed = (c, preview = false) => preview || (c.licenseVerified === true && c.licenseStatus === 'executed');
export function translator(c, l) {
  const values = { ...c, siteHost: new URL(c.siteUrl).hostname, legalEmail: c.legalDetails.email || c.contacts.email };
  return str => String(str).replace(/\{(\w+)\}/g, (_, key) => esc(values[key] ?? ''));
}
export function logo(c, l, {variant = 'regional', theme = 'light', preview = false} = {}) {
  const show = licenseAllowed(c, preview) && ['regional', 'legal'].includes(variant);
  return `<span class="brand-lockup brand-${variant} theme-${theme}" data-logo-variant="${variant}"><img src="/assets/light.svg" alt="${esc(c.brandName)}" width="296" height="78">${show ? `<span class="brand-signature">${esc(c.practiceType.toUpperCase())} · ${esc(l.regionLabel.toUpperCase())}</span>` : ''}${variant === 'legal' ? `<span class="brand-entity">${esc(c.legalEntity)}</span>` : ''}</span>`;
}
export function header(c, l, preview = false) {
  return `<header class="header"><a href="/" class="logo" aria-label="${esc(c.practiceName)} — ${l.nav.home}">${logo(c,l,{preview})}</a><button class="menu-toggle" aria-expanded="false" aria-controls="navigation">${l.nav.menu} <span aria-hidden="true">☰</span></button><nav id="navigation" aria-label="${l.nav.menu}"><a href="/#about">${l.nav.about}</a><a href="/#services">${l.nav.services}</a><a href="/#projects">${l.nav.projects}</a><a href="/#team">${l.nav.team}</a><a class="nav-contact" href="/#contact">${l.nav.contact}</a></nav></header>`;
}
export function footer(c, l, preview = false) {
  const t = translator(c,l), licensed = licenseAllowed(c,preview), prefix=l.language==='en'?'/en':'';
  return `<footer class="footer">
    <div class="footer-identity">
      <a href="/" aria-label="${esc(c.practiceName)} — ${l.nav.home}">${logo(c,l,{variant:'regional',preview})}</a>
      <div class="footer-contact">
        <p>The Science of Urban Perception</p>
        <p>${esc(c.legalEntity)}</p>
        <p>${esc(c.contacts.address)}</p>
        <a href="mailto:${esc(c.contacts.email)}">${esc(c.contacts.email)}</a>
      </div>
    </div>
    <a class="footer-top" href="#main">${l.nav.top}</a>
    <div class="footer-legal">${licensed ? `<h2>${esc(c.brandName)} ${esc(c.practiceType)} · ${esc(l.regionLabel)}</h2><p>${t(l.footerLicense)}</p>` : ''}<p>${t(l.footerEntity)}</p><nav aria-label="${l.legalTitle}"><a href="${prefix}/legal">${l.legalTitle}</a><a href="${prefix}/brand-license">${l.brandTitle}</a><a href="${prefix}/legal#details">${l.detailsTitle}</a><a href="${prefix}/privacy">${l.privacyTitle}</a></nav></div><span>© ${esc(c.practiceName)} 2026 · ${esc(c.legalEntity)}</span></footer>`;
}
export function about(c,l,preview=false) {
  const t=translator(c,l), allowed=licenseAllowed(c,preview), texts=allowed?l.about:[l.unverifiedAbout];
  return `<section class="about section" id="about"><div class="section-label">${l.nav.about}</div><div class="about-content"><h2>${allowed?l.aboutTitle:esc(c.practiceName)}</h2><p class="lead">${t(texts[0])}</p><div class="about-columns">${texts.slice(1).map(p=>`<p>${t(p)}</p>`).join('')}</div><a class="text-link" href="/legal">${l.legalTitle}</a></div></section>`;
}
export function schema(c) {
  return {'@context':'https://schema.org','@graph':[
    {'@type':'Organization','@id':`${c.siteUrl}/#organization`,name:c.legalEntity,legalName:c.legalDetails.fullName,url:c.siteUrl,email:c.contacts.email,taxID:c.legalDetails.inn,identifier:[{'@type':'PropertyValue',propertyID:'OGRN',value:c.legalDetails.ogrn}],brand:{'@id':`${c.siteUrl}/#brand`},areaServed:{'@type':'Country',name:c.regionName},address:{'@type':'PostalAddress',streetAddress:c.legalDetails.address,addressCountry:c.regionCode}},
    {'@type':'Brand','@id':`${c.siteUrl}/#brand`,name:c.brandName,...(c.globalBrandUrl?{url:c.globalBrandUrl}:{})}
  ]};
}
export function facts(rows) { return `<dl class="legal-facts">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`; }
export function legalDetails(c,l) {
  return `<section id="details"><h2>${l.detailsTitle}</h2>${facts(['fullName','inn','kpp','ogrn','address','email','phone','sro'].map(k=>[l.fields[k],esc(c.legalDetails[k]||l.notPublished)]))}</section>`;
}
function paragraphs(sections,t) { return sections.map(s=>`<section><h2>${s.title}</h2>${s.paragraphs.map(p=>`<p>${t(p)}</p>`).join('')}</section>`).join(''); }
export function legalBody(c,l,preview=false) {
  const t=translator(c,l);
  return (licenseAllowed(c,preview)?paragraphs(l.legalSections,t):`<section><p>${t(l.footerEntity)}</p><p>${l.pendingLicense}</p></section>`)+legalDetails(c,l);
}
export function licenseBody(c,l,preview=false) {
  const t=translator(c,l);if(!licenseAllowed(c,preview))return `<p>${l.pendingLicense}</p>`;
  const keys=['brandName','practiceType','regionName','legalEntity','rightsHolder','licenseType','licenseTerritory','licenseRegistration','licenseStatus','globalBrandUrl','licenseRegistryUrl'];
  const rows=keys.map(k=>{let value=c[k];if(k==='licenseStatus'&&c.licenseStatus==='executed')value=l.licenseExecuted;
    if(['globalBrandUrl','licenseRegistryUrl'].includes(k)&&value){const u=new URL(value);if(!['http:','https:'].includes(u.protocol))throw new Error('Invalid brand URL');value=`<a href="${esc(value)}">${esc(value)}</a>`;}else value=esc(value||l.notPublished);return [l.fields[k],value];});
  return `<p class="lead">${esc(c.brandName)} ${esc(c.practiceType)} · ${esc(l.regionLabel)}</p>${facts(rows)}<p>${t(l.licenseMeaning)}</p><div class="brand-hierarchy"><section><h2>${l.globalTitle}</h2><p>${l.globalDescription}</p></section><section><h2>${l.regionalTitle}</h2><p>${l.regionalDescription}</p></section></div>`;
}
export const privacyBody=(c,l)=>paragraphs(l.privacySections,translator(c,l));
