// 협회 공지 수집기: 협회 게시판 목록 첫 페이지를 읽어 assoc.json으로 저장한다.
// GitHub Actions(.github/workflows/assoc-feed.yml)가 하루 한 번 실행한다. 직접 실행: node tools/assoc-feed.mjs
// 협회 사이트 부담을 줄이려고 목록 1페이지만 읽고, 날짜를 알기 위한 본문 읽기는 처음 보는 글에만 한다.
import { readFile, writeFile } from 'node:fs/promises';

const LIST = process.env.ASSOC_LIST || 'http://www.cjfa.co.kr/bbs/board.php?bo_table=notice';
const OUT = process.env.ASSOC_OUT || 'assoc.json';
const KEEP = 30;
const UA = 'Mozilla/5.0 (club notice reader; checks the notice list once a day)';

const get = async url => {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(url + ' → HTTP ' + r.status);
  return r.text();
};
const ent = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ');
const clean = s => ent(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

let old = { items: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
const known = new Map((old.items || []).map(x => [x.id, x]));

const html = await get(LIST);
const rows = html.split(/<tr[\s>]/).slice(1);
const found = [];
for (const row of rows) {
  const a = row.match(/<td class="td_subject"[\s\S]*?<a href="([^"]*wr_id=(\d+)[^"]*)">([\s\S]*?)<\/a>/);
  if (!a) continue;
  const id = Number(a[2]);
  const title = clean(a[3]).replace(/^공지\s+/, '');
  const url = ent(a[1]);
  if (!title || found.some(x => x.id === id)) continue;
  const short = (row.match(/td_datetime">([^<]*)/) || [])[1] || '';
  found.push({ id, title, url, short: short.trim() });
}
if (!found.length) console.error('받은 페이지 ' + html.length + '자, 앞부분: ' + html.slice(0, 400).replace(/\s+/g, ' '));
if (!found.length) throw new Error('목록에서 글을 하나도 찾지 못함: 협회 사이트 모양이 바뀌었는지 확인');

const items = [];
for (const f of found) {
  const k = known.get(f.id);
  let date = k && k.date;
  if (!date) {
    try {
      const v = await get(f.url);
      // 작성일: <strong class="if_date">… 26-04-02 10:33</strong>
      const m = v.match(/class="if_date"[\s\S]*?(\d{2})-(\d{2})-(\d{2})\s/);
      date = m ? '20' + m[1] + '-' + m[2] + '-' + m[3] : '';
    } catch { date = ''; }
    await new Promise(r => setTimeout(r, 1500)); // 연달아 읽지 않도록 잠깐 쉼
  }
  items.push({ id: f.id, title: f.title, url: f.url, date: date || f.short });
}
for (const x of old.items || []) if (!items.some(i => i.id === x.id)) items.push(x);
items.sort((a, b) => b.id - a.id);
const next = { source: LIST, items: items.slice(0, KEEP) };

// 내용이 같으면 파일을 건드리지 않음(시간만 바뀐 커밋이 쌓이지 않게)
if (JSON.stringify(next.items) === JSON.stringify(old.items)) { console.log('변화 없음 (' + next.items.length + '건)'); process.exit(0); }
next.updated = new Date().toISOString();
await writeFile(OUT, JSON.stringify(next, null, 1) + '\n');
console.log('저장: ' + OUT + ' (' + next.items.length + '건, 새 글 ' + next.items.filter(i => !known.has(i.id)).length + '건)');
