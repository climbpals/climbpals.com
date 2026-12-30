// Guides. Every step uses the app's own words (docs/design/website-2026-12-29/app-labels.md in the app repo). Recheck when the app changes.
import { ORIGIN, EMAIL } from '../config.mjs';
import { phone, paper, storeButton, crumbs, attr } from '../layout.mjs';
import { city } from '../gyms.mjs';
import { GRADES } from './03-gyms.mjs';
import fs from 'node:fs';
import { posts } from '../posts.mjs';

const shot = (s, alt, art = 'layers', o = {}) => `<div class="shot on-paper">${paper(art, o)}${phone({ shot: s, alt, cls: 'flat', sizes: '240px' })}</div>`;
const toronto = city('canada', 'toronto');
const DATE = '2026-12-29';

export const guides = [
  { slug: 'how-to-log-a-climbing-session', group: 'Use the app', title: 'How to log a climbing session', sum: 'Log your climbs in ClimbPals, from the first tap to the finished day.', next: ['share-your-climbing-recap', 'v-grades-and-font-grades-compared', 'your-first-bouldering-session'], body: () => `
<section><h2 id="start">Start a log</h2><p>Tap <b>Create</b> in the middle of the bottom bar, then <b>Log climbs</b>. The day is set to <b>Today</b>. Tap it to pick one of the last seven days instead.</p><p>Next to it is the place. Tap <b>Where?</b> and choose <b>Gym</b>, <b>Outdoors</b> or <b>Hike</b>. For a gym you can search any gym or city, or tap <b>Near me</b>. Next time, your last gym is already filled in.</p></section>
<section><h2 id="grades">Tap a grade for each climb</h2><p>The grades you usually climb come first. <b>All grades</b> opens the rest, from VB to V17, or 3 to 9A if you use Font. Every tap adds one climb, marked <b>Flash</b>.</p>${shot('climb', 'A log with nine climbs, from V2 to V7, some with a video.', 'stairs', { colour: 'plum' })}<p>Not a flash? Tap the row and set your <b>Tries</b>. You can also say what type of climb it was, like slab or overhang. If you didn’t get to the top, untick it and it’s saved as <b>Not sent</b>.</p></section>
<section><h2 id="video">Add a video</h2><p>The camera on each row takes one video per climb, up to 60 seconds. Videos stay on your phone and are never uploaded, so only you can see them. If you delete the app, they go too.</p></section>
<section><h2 id="details">Add details, if you like</h2><p>Open <b>Details</b> for how long you climbed, how it felt, and notes. Only you see your notes. You can skip all of it.</p></section>
<section><h2 id="save">Save or post</h2><p>Tap <b>Next</b>. Add photos and a caption, then choose who sees the day: <b>Only you can see it</b> or <b>Everyone can see it</b>. Then tap <b>Save</b> or <b>Post</b>.</p><p>You get 100 XP for a climbing day, and the day goes into your calendar in <b>Activities</b>. Made a mistake? Open the day there and change it at any time.</p></section>` },

  { slug: 'share-your-climbing-recap', group: 'Use the app', title: 'How to share your climbing recap', sum: 'Put a climbing day on your story, or share your month and your year as a picture or a video.', next: ['how-to-become-a-climbpals-creator', 'how-to-log-a-climbing-session'], body: () => `
<section><h2 id="day">Share one day</h2><p>Right after you save a log, tap <b>Share</b>. For an older day, open <b>Activities</b>, go to <b>Journal</b> and tap the share icon on that day.</p>${shot('share-templates', 'Share designs for one climbing day.', 'tiles', { colour: 'green' })}<p>Swipe to a design, then choose what to do with it:</p><ul><li><b>Copy</b> puts it on your clipboard, so you can paste it over your own video.</li><li><b>Save</b> keeps it in your photos.</li><li><b>Story</b> opens Instagram with the design ready.</li><li><b>More</b> sends it anywhere else.</li></ul><p>Five designs are free. Plus adds five more.</p></section>
<section><h2 id="month">Share your month</h2><p>In the last two weeks of a month, and the first week of the next one, your profile shows a banner with your recap. Tap it and swipe through the pages. Under each page are two buttons: <b>Video</b> and <b>Image</b>.</p>${shot('share-month', 'Your December: the cover of a month recap.', 'layers', { colour: 'purple', outer: 0.7 })}</section>
<section><h2 id="year">Share your year</h2><p>The year works the same way. Its banner is there from December 25 to January 7.</p><p>Missed the banner? Open your profile, tap the gear, then <b>How to use ClimbPals</b>, <b>Share your climbing</b> and <b>Open my recap</b>. That works on any day.</p></section>
<section><h2 id="free">What’s free</h2><p>The cover and your climbing days are free to share. The other pages, like your hardest send and your style, come with <a href="/plus/">Plus</a>.</p></section>` },

  { slug: 'v-grades-and-font-grades-compared', group: 'Start climbing', title: 'V grades and Font grades, compared', sum: 'Two scales for the same boulders. How they line up, and where each one comes from.', next: ['your-first-bouldering-session', 'how-to-log-a-climbing-session'], body: () => `
<section><h2 id="short">The short answer</h2><p>V4 is about 6B. V6 is 7A. V10 is 7C+. Both scales measure how hard a boulder is, and neither has anything to do with how high or how dangerous it is.</p><div class="table"><table class="grades"><thead><tr><th scope="col">V scale</th><th scope="col">Font</th></tr></thead><tbody>${GRADES.map((g) => `<tr><th scope="row">${g[0]}</th><td>${g.slice(1).join(' / ')}</td></tr>`).join('')}</tbody></table></div><p>Want to look one up quickly? Use the <a href="/grade-converter/">grade converter</a>.</p></section>
<section><h2 id="v">Where the V scale comes from</h2><p>The V stands for Verm, the nickname of the American climber John Sherman. He published it in 1991 in his guidebook to Hueco Tanks, in Texas. It starts at V0, with VB below it for the easiest climbs, and goes up one number at a time.</p></section>
<section><h2 id="font">Where Font comes from</h2><p>Font is short for Fontainebleau, the forest near Paris full of sandstone boulders. Its grades use a number, a letter and sometimes a plus: 6A, 6A+, 6B and so on. The letters are capitals. A small letter, like 6b, is a French route grade, and that is a different scale.</p></section>
<section><h2 id="match">Do they match exactly?</h2><p>From V9 and 7C upwards, one V grade is one Font grade. Below that, Font has more steps, so V3, V4, V5 and V8 each cover two Font grades. Treat those as close, not exact.</p><p>Grades are also opinions. The same number can feel easy in one gym and hard in another, and many gyms use colours instead.</p></section>
<section><h2 id="app">Which one ClimbPals shows</h2><p>Either. Open your profile, tap the gear, then <b>Grade scale</b>, and pick <b>V scale</b> or <b>Font</b>. Climbs you already logged change with it.</p></section>
<p class="fine" style="margin-top:32px">Source for the table and the history: <a href="https://en.wikipedia.org/wiki/Grade_(climbing)" rel="noopener">Wikipedia, Grade (climbing)</a>.</p>` },

  { slug: 'your-first-bouldering-session', group: 'Start climbing', title: 'Your first bouldering session', sum: 'What to bring, what the colours mean, and how to fall. What we’d tell a friend before their first time.', next: ['v-grades-and-font-grades-compared', 'find-people-to-climb-with-in-toronto', 'how-to-log-a-climbing-session'], body: () => `
<section><h2 id="what">What bouldering is</h2><p>Bouldering is climbing on low walls without a rope, above thick mats. Each climb is called a problem. You start on the marked holds, use only the holds of that problem, and finish at the top.</p></section>
<section><h2 id="bring">What to bring</h2><ul><li>Clothes you can move in.</li><li>Socks, if you’re renting shoes. Most gyms rent climbing shoes and chalk.</li><li>Water.</li></ul><p>Take off rings before you climb, and leave phones and keys off the mats. Most gyms ask you to sign a waiver, so check the website first to save time.</p></section>
<section><h2 id="grades">What the colours and numbers mean</h2><p>All the holds of one problem usually share a colour. How hard it is comes from a tag, a colour chart on the wall, or a V or Font grade. Every gym does this a little differently, so ask at the desk. Start with the easiest ones, even if they look like ladders.</p><p>More about the numbers: <a href="/guides/v-grades-and-font-grades-compared/">V grades and Font grades, compared</a>.</p></section>
<section><h2 id="fall">How to come down</h2><p>Climb down when you can. When you fall, land on both feet with bent knees, then roll onto your back, and keep your arms in instead of reaching behind you. The staff will show you if you ask. Look before you walk under anyone, and before you jump off.</p></section>
<section><h2 id="people">Be nice to climb next to</h2><ul><li>One person on a stretch of wall at a time. Look at who was there first.</li><li>Rest off the mats.</li><li>Ask before you tell someone how to do their climb.</li><li>Cheer. Everyone likes it.</li></ul></section>
<section><h2 id="after">Keep the first one</h2><p>Your first day is fun to look back on. <a href="/guides/how-to-log-a-climbing-session/">Log it in ClimbPals</a>, even if it was three climbs and all of them VB.</p></section>` },

  { slug: 'find-people-to-climb-with-in-toronto', group: 'Start climbing', title: 'Find people to climb with in Toronto', sum: `${toronto.gyms.length} gyms, and a few easy ways to meet the people climbing there.`, next: ['how-to-host-a-climbing-meetup', 'your-first-bouldering-session'], body: () => `
<section><h2 id="where">Where people climb</h2><p>These are the climbing gyms we know in Toronto:</p><ul>${toronto.gyms.map((g) => `<li>${g.web ? `<a href="${attr(g.web)}" rel="nofollow noopener">${g.name}</a>` : `<b>${g.name}</b>`}${g.address ? `, ${g.address.replace(/ Toronto$/, '')}` : ''}</li>`).join('')}</ul><p>Addresses and maps are on the <a href="${toronto.path}">Toronto gyms page</a>.</p></section>
<section><h2 id="app">Join a session</h2><p>Open <b>Sessions</b> in ClimbPals. Pick your level, like <b>V3–V5</b>, then a day. Each card shows the gym, the time, the grades and who’s going. Tap <b>Join</b>, and you’re in the session’s group chat. Some hosts approve people first. Then the button says <b>Request</b>.</p>${shot('sessions', 'Sessions in ClimbPals, with the level filter and two board nights.', 'domes', { colour: 'purple', density: 0.6 })}<p>Plans change. You can leave a session any time before it starts.</p></section>
<section><h2 id="host">Nothing on your day? Host it</h2><p>ClimbPals is new in Toronto, so the session you want may not exist yet. Make it: pick your gym, a time and the grades you climb. <a href="/guides/how-to-host-a-climbing-meetup/">Here’s how to host one</a>.</p></section>
<section><h2 id="gym">Meet people at the gym</h2><ul><li>Go at the same time every week. You start to see the same faces.</li><li>Ask someone working on the same problem what they tried. It’s the easiest first line in climbing.</li><li>Look at the gym’s own calendar. Many run social nights, classes and competitions.</li></ul></section>
<section><h2 id="safe">Meeting someone new</h2><p>ClimbPals is for people 18 and older. Meet at the gym, look at the person’s profile first, and block or report anyone who makes you uncomfortable. We review reports within 24 hours.</p></section>` },

  { slug: 'how-to-host-a-climbing-meetup', group: 'Host', title: 'How to host a climbing meetup', sum: 'Make a session in ClimbPals, fill it, and make sure nobody stands around alone.', next: ['how-to-run-a-climbing-club', 'find-people-to-climb-with-in-toronto'], body: () => `
<section><h2 id="make">Make the session</h2><p>Tap <b>Create</b>, then <b>New session</b>.</p><ol><li>Give it a name people understand, like “Wednesday night boulders”. Leave it blank and it uses the place.</li><li>Tap <b>Set a date…</b> and choose the day, the start and the length.</li><li>Choose the location: <b>Gym</b>, <b>Outdoors</b> or <b>Hike</b>. Outside, you can drop a pin.</li><li>Leave it on <b>All levels</b>, or set a <b>Grade range</b>.</li><li>Set the <b>Spots</b>, from 2 to 10, including you.</li><li>Choose <b>Anyone can join</b> or <b>You approve who joins</b>.</li><li>Write a line or two: what you’ll climb, and exactly where to meet.</li><li>Tap <b>Host</b>.</li></ol>${shot('session', 'A session page: time, gym, group chat and who’s going.', 'layers', { colour: 'purple', outer: 0.7 })}</section>
<section><h2 id="fill">Fill it</h2><p>After you tap Host, choose <b>Send to your group chat</b> or <b>Share the picture</b>. One message to a chat you’re already in fills more spots than anything else. Post it two or three days before, and once more on the day.</p></section>
<section><h2 id="day">On the day</h2><ul><li>Be there ten minutes early, and say in the group chat where you are and what you’re wearing.</li><li>Learn names first. Introduce the people who came alone.</li><li>Start on something everyone can climb.</li><li>Take one photo together before people leave.</li></ul></section>
<section><h2 id="again">Do it again</h2><p>Same day, same time, same gym. A meetup people can count on fills itself after a few weeks. When it gets bigger than ten people, <a href="/guides/how-to-run-a-climbing-club/">start a club</a>.</p></section>` },

  { slug: 'how-to-run-a-climbing-club', group: 'Host', title: 'How to run a climbing club', sum: 'From a weekly meetup to a club with members, events and tickets.', next: ['how-to-host-a-climbing-meetup', 'how-to-become-a-climbpals-creator'], body: () => `
<section><h2 id="first">Start with a habit, then name it</h2><p>A club is a meetup that keeps happening. Host the same evening at the same gym a few times. When people ask when the next one is, you have a club.</p></section>
<section><h2 id="page">Make the club page</h2><p>Clubs come with the Host plan, which is for Canada only for now. Open your profile, tap the gear, then <b>Start a club</b>. Add the name, a handle, your city, your Instagram and a few words about the club, then tap <b>Start club</b>.</p><p>Your club page shows your members, what’s coming up and past events. People find it in the search on Home and tap <b>Join</b>.</p></section>
<section><h2 id="events">Post events</h2><p>Make a session as usual, and choose your club under <b>Hosted as</b>. A club event can have up to 100 people.</p></section>
<section><h2 id="tickets">Sell tickets, when it makes sense</h2><p>Set a price and people pay in the app. You keep the full price. The buyer pays a 3.5% service fee plus the card fee on top. On a $10 ticket, the buyer pays $10.97 and your club gets $10. You cash out to your bank through Stripe.</p><p>If you cancel the event, everyone gets all of their money back. If one guest can’t come, they ask for a refund in the app and you decide.</p></section>
<section><h2 id="door">Check people in</h2><p>From the day before, open the event and tap <b>Check in guests</b>. Type a name or a ticket code and tap <b>Check in</b>. Guests show their ticket on their phone.</p></section>
<section><h2 id="gym">Talk to your gym early</h2><p>Tell the gym before you bring twenty people. Ask about quiet evenings, group prices and where you can gather. Most gyms are happy to have a club, as long as it’s no surprise.</p></section>
<section><h2 id="help">We’d like to help</h2><p>If you run a club, write to <a href="mailto:${EMAIL}?subject=Our%20climbing%20club">${EMAIL}</a> with its name and city. We’ll turn on the Host plan for your first three months. More on the <a href="/hosts/">page for hosts</a>.</p></section>` },

  { slug: 'how-to-become-a-climbpals-creator', group: 'Create', title: 'How to become a ClimbPals creator', sum: 'You already film your climbs. Here’s how to put your numbers on them, and how to work with us.', next: ['share-your-climbing-recap', 'how-to-host-a-climbing-meetup'], body: () => `
<section><h2 id="who">Who it’s for</h2><p>Anyone who climbs and films it. You don’t need a certain number of followers or a certain grade.</p></section>
<section><h2 id="use">Use the app for real first</h2><p>Log a week of climbing. Join a session. Then you’ll know what’s worth showing, and what you’d change. We want to hear both.</p></section>
<section><h2 id="video">Put your day on your video</h2><ol><li><a href="/guides/how-to-log-a-climbing-session/">Log the session</a>.</li><li>Tap the <b>Share</b> button at the top of your log and pick a design.</li><li>Tap <b>Copy</b>, then paste it onto your reel or story. Or tap <b>Story</b> to open Instagram with it.</li></ol>${shot('share-templates', 'Share designs for a climbing day.', 'ridges', { colour: 'amber', top: 0.3 })}</section>
<section><h2 id="ideas">What to film</h2><ul><li><b>One session, start to finish.</b> End on the day’s card.</li><li><b>One feature, thirty seconds.</b> How you log, how you find a session, how you share.</li><li><b>Climbing with someone new.</b> Join a session and film it, if they’re happy to be filmed.</li><li><b>Your month.</b> The recap, and the climbs behind the numbers.</li></ul><p>Ask before you film other people, and check your gym’s rules on filming.</p></section>
<section><h2 id="us">Get Plus for it</h2><p>The first 100 creators get 3 months of ClimbPals Plus, free.</p><ol><li>Post a climbing day you logged on your Instagram story, with a share design on it.</li><li>Mention <b>@climbpals.app</b>, and say in your own words that you get Plus for it.</li><li>DM us your ClimbPals username.</li></ol><p>With 10,000 followers or more, post a reel about ClimbPals and get a year: Plus, or Host if you’re in Canada. Everything is on the <a href="/creators/">creators page</a>.</p></section>` },
];
const GROUPS = ['Start climbing', 'Use the app', 'Host', 'Create'];
const url = (g) => (g.page ? g.page : `/guides/${g.slug}/`);
const long = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const photo = (g, eager) => `<img src="/assets/guides/${g.slug}.webp" width="900" height="600" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

export default function ({ ROOT }) {
  // The guides above, and the ones written as text in tools/site/posts. Newest first.
  const all = [...posts(ROOT, shot).sort((a, b) => b.date.localeCompare(a.date)), ...guides.map((g) => ({ date: DATE, updated: DATE, ...g }))];
  const by = Object.fromEntries(all.map((g) => [g.slug, g]));
  for (const g of all) { if (!fs.existsSync(`${ROOT}/assets/guides/${g.slug}.webp`)) throw new Error(`${g.slug}: no cover in assets/guides`); for (const n of g.next) if (!by[n]) throw new Error(`${g.slug}: "next" names ${n}, which isn't a guide`); }
  const tool = { slug: 'grade-converter', page: '/grade-converter/', group: 'Start climbing', title: 'Grade converter', sum: 'From V to Font, and back.' };
  const card = (g, i) => `<li data-group="${g.group}"${i ? '' : ' class="first"'}><a href="${url(g)}">${photo(g, !i)}<div><span>${g.group}</span><h2>${g.title}</h2><p>${g.sum}</p></div></a></li>`;
  const map = { slug: 'climbing-gym-map', page: '/climbing-gym-map/', group: 'Start climbing', title: 'The world’s climbing gyms, mapped', sum: 'Which city has the most, and which country has the most for its size.' };
  const list = [map, ...all.slice(0, 4), tool, ...all.slice(4)];
  const index = {
    path: '/guides/', title: 'Climbing guides', hero: false, description: 'Short guides for climbers: your first session, grades, climbing words, finding people to climb with, hosting a meetup, and using ClimbPals.',
    schema: [crumbs([['ClimbPals', '/'], ['Guides', '/guides/']])],
    body: `<section class="stories wrap"><h1 class="wide h1">Guides</h1>
  <div class="topics" role="group" aria-label="Topic" hidden><button type="button" aria-pressed="true">All</button>${GROUPS.map((g) => `<button type="button" data-topic="${g}" aria-pressed="false">${g}</button>`).join('')}</div>
  <ul>${list.map(card).join('')}</ul></section>`,
  };
  return [index, ...all.map((g) => ({
    path: url(g), title: g.title, type: 'article', updated: g.updated, description: g.sum, main: 'class="doc post guide"', image: `/assets/guides/${g.slug}.jpg`, imageAlt: g.title,
    schema: [crumbs([['ClimbPals', '/'], ['Guides', '/guides/'], [g.title, url(g)]]), { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.sum, datePublished: g.date, dateModified: g.updated, mainEntityOfPage: ORIGIN + url(g), image: `${ORIGIN}/assets/guides/${g.slug}.jpg`, author: { '@type': 'Organization', name: 'ClimbPals', url: ORIGIN + '/' }, publisher: { '@type': 'Organization', name: 'ClimbPals', logo: { '@type': 'ImageObject', url: ORIGIN + '/assets/icon.png' } } }],
    body: `  <article class="wrap">
    <a class="back" href="/guides/">← Guides</a>
    <p class="updated">${g.group} · <time datetime="${g.updated}">${long(g.updated)}</time></p>
    <h1>${g.title}</h1>
    <p class="intro">${g.sum}</p>
    <div class="lead-photo">${photo(g, true)}</div>
    ${g.body()}
    <div class="do"><h2>Get ClimbPals</h2><p>Free on iPhone. Coming to Android.</p>${storeButton()}</div>
    <section class="next"><h2>Read next</h2><ul class="next-cards">${g.next.slice(0, 3).map((s) => `<li><a href="${url(by[s])}">${photo(by[s])}<b>${by[s].title}</b></a></li>`).join('')}</ul></section>
  </article>`,
  }))];
}
