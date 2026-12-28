// @ts-nocheck
// All text on the home page. pages/index.astro renders it into the HTML at build time.
const NAME = 'Pouya MozaffarMagham';
const LINKS = [
  ['github.com/pmzi', 'https://github.com/pmzi'],
  ['linkedin.com/in/pomzi', 'https://linkedin.com/in/pomzi'],
  ['pouya.mozafar@gmail.com', 'mailto:pouya.mozafar@gmail.com'],
];
const ROLES = {
  bazaar:  { year: '2018', name: 'Cafe Bazaar', text: "Built the Developers' Panel for 22,000 developers." },
  balad:   { year: '2022', name: 'Balad', text: "Iran's most downloaded maps app. 10M+ monthly active users." },
  divar:   { year: '2022', name: 'Divar', text: 'Front-end chapter lead. 40M+ users, a team of 5.' },
  browse:  { year: '2023', name: 'BrowseAI', text: 'Full-stack. DOM mirroring for robots, plus an AI trainer that builds scrapers from a description.' },
  bug:     { year: '2021', name: 'Bug Hunter', text: "XSS hunting on sites like Apple and Oppo. Credited in Apple's security acknowledgement. Built Ayine, Dozd and Fallparams." },
  shopify: { year: '2024', name: 'Shopify · Payments & Cross Border', text: 'Senior Software Engineer on the team that moves money between countries.' },
  zencats: { year: '2021', name: 'ZenCats', text: 'Co-founder. Web3 collectibles, 200K CAD raised.' },
  teach:   { year: '2022', name: 'Teaching', text: 'Two 40-hour ReactJS courses at Tehran Institute of Technology.' },
  hw:      { year: '2026', name: 'Hardware idea', text: 'Explored physical products: a keyboard, a tiny usage monitor.' },
  lend:    { year: 'now', name: 'Lendbook', text: 'Exploring it now.' },
};
// Extra resume lines, from resume-overleaf.
const MORE = {
  shopify: 'Worked on disputes, fraud prevention and pricing, and now billing. Helped launch identity verification.',
  browse: 'Led the DOM Mirroring Robot Studio. Designed the interview framework for product engineers and interviewed candidates worldwide.',
  divar: 'Regular one-on-ones. Led the rebuild of the user data archiving panel, automated releases, added CSP headers and caching.',
  balad: 'Build time from ~70s to ~600ms, first contentful paint from 2.4s to 1.5s. Interviewed candidates and mentored junior engineers.',
  bazaar: 'Interviewed 100+ front-end candidates. Cut CI/CD time from 14 to 3 minutes. Maintained open-source projects.',
};

const stat = (big, text, where) => `<div class="stat"><strong>${big}</strong><em>${where}</em><p>${text}</p></div>`;
const quest = (id, i) => `<button class="quest" data-q="${i}"><b>${ROLES[id].name}</b><span>${ROLES[id].text}</span></button>`;
const WORK = [
  ['Billing', 'How merchants get billed.', 'now'],
  ['Pricing', 'What it costs to take a payment, at home and across borders.', ''],
  ['Fraud Prevention', 'Helped launch identity verification. Turned research into fraud patterns into roadblocks and signals that stop it.', ''],
  ['Disputes', 'What happens when a payment is challenged, and the money has to find its rightful owner.', ''],
];
export const STEPS = [
  { id: 'start',  name: 'Start',  accent: '#7fe0c4', kicker: 'Tehran to Vancouver', title: 'Pouya Mozaffar&shy;Magham', body: '<p>Senior software engineer at <b>Shopify</b>. I move money across borders. I crossed a few myself.</p>' },
  { id: 'shopify', name: 'Shopify', accent: '#a5d64c', kicker: 'Shopify · 2024 to now', title: 'I work where the money moves.', body: `<div class="quests work">${WORK.map(([name, text, tag], i) => `<button class="quest" data-q="${i}"><b>${name}</b>${tag ? `<em>${tag}</em>` : ''}<span>${text}</span></button>`).join('')}</div>` },
  { id: 'speed',  name: 'Speed',  accent: '#ffd23f', kicker: 'Before Shopify · Speed', title: 'I make slow things fast.', body:
    stat('70s → 600ms', 'build time, by moving the business panel to Vite.', 'Balad') +
    stat('14 → 3 min', "CI/CD, on the panel 22,000 developers ship with.", 'Cafe Bazaar') +
    stat('2.4 → 1.5s', 'first contentful paint.', 'Balad') +
    stat('40M+ users', 'led the rebuild of the panel that helps fight fraud.', 'Divar') },
  { id: 'depth',  name: 'Depth',  accent: '#3DFF8A', kicker: 'Before Shopify · Depth', title: 'I take the web apart.', body:
    stat('Robot Studio', 'Led it: a live mirror of any website that you can click to extract data.', 'BrowseAI') +
    stat('AI trainer', 'Builds the scraper from a plain description.', 'BrowseAI') +
    stat('Apple', 'credited me in its security acknowledgement for XSS hunting.', 'Bug Hunter') },
  { id: 'people', name: 'People', accent: '#c9a4ff', kicker: 'Before Shopify · People', title: 'I grow the team, too.', body:
    stat('100+', 'front-end candidates interviewed, with contests and questions I helped write.', 'Cafe Bazaar') +
    stat('5 engineers', 'led as chapter lead, with regular one-on-ones.', 'Divar') +
    stat('1 framework', 'for interviewing product engineers, designed and run with candidates worldwide.', 'BrowseAI') +
    stat('Mentor', 'to junior engineers.', 'Balad') },
  { id: 'quests', name: 'Side quests', accent: '#ffb37a', kicker: 'Off the clock', title: 'Side quests.', body:
    `<div class="quests">${['zencats', 'teach', 'hw', 'lend'].map(quest).join('')}</div><p class="kicker say">Say hi</p><div class="links">${LINKS.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</div>` },
];

const linksHTML = () => `<div class="links">${LINKS.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</div>`;

export function resumeHTML() {
  const order = ['shopify', 'browse', 'divar', 'balad', 'bazaar', 'bug', 'lend', 'hw', 'teach', 'zencats'];
  return `<section class="resume" id="resume"><h2>${NAME}</h2><p>Senior Software Engineer in Vancouver. Front-end roots, now full-stack and backend.</p>
    <ul>${order.map(id => `<li><i>${ROLES[id].year}</i><span><b>${ROLES[id].name}.</b> ${ROLES[id].text} ${MORE[id] || ''}</span></li>`).join('')}</ul>${linksHTML()}</section>`;
}

export const stepsHTML = () => STEPS.map((c, i) => `<section class="step${i ? '' : ' on'}" id="${c.id}" style="--accent:${c.accent}"><p class="kicker">${c.kicker}</p>
  <${i ? 'h2' : 'h1'}>${c.title}</${i ? 'h2' : 'h1'}>${c.body}</section>`).join('');
export const railHTML = () => STEPS.map((c, i) => `<button aria-label="${c.name}" class="${i === STEPS.length - 1 ? 'gap' : ''}"><span>${c.name}</span></button>`).join('');
