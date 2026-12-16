// 협회 공지 수집기: tools/assoc-sources.json에 적힌 협회 게시판들의 목록 첫 페이지를 읽어 assoc.json으로 저장한다.
// 이 컴퓨터의 작업 스케줄러가 하루 한 번 tools/assoc-local.ps1로 실행한다. 직접 실행: node tools/assoc-feed.mjs
// 협회 사이트 부담을 줄이려고 목록 1페이지만 읽고, 본문(날짜·전체 제목)은 처음 보는 글만 한 번 읽는다.
// 그누보드 게시판(목록에 wr_id 링크)을 읽는다. 새 협회를 더하려면 assoc-sources.json에 한 줄 추가.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SOURCES = JSON.parse(await readFile(fileURLToPath(new URL('./assoc-sources.json', import.meta.url)), 'utf8'));
const OUT = process.env.ASSOC_OUT || 'assoc.json';
const KEEP_PER_SOURCE = 20;
const UA = 'Mozilla/5.0 (club notice reader; checks the notice list once a day)';

const get = async (url, charset) => {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(url + ' → HTTP ' + r.status);
  return new TextDecoder(charset || 'utf-8').decode(await r.arrayBuffer());
};
const ent = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const clean = s => ent(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

let old = { items: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
for (const x of old.items || []) if (!x.src) { x.src = 'cjfa'; x.key = String(x.id); } // 예전 형식(청주시만) 이어받기
const known = new Map((old.items || []).map(x => [x.src + '#' + x.id, x]));

const items = [], errors = [];
for (const S of SOURCES) {
  try {
    const html = await get(S.list, S.charset);
    const found = [];
    // 목록의 글 링크: href="...wr_id=숫자...">제목</a>  (분류 링크 [어르신대회] 등은 wr_id가 없어서 빠짐)
    const re = /<a href=['"]([^'"]*[?&;]wr_id=(\d+)[^'"]*)['"][^>]*>([\s\S]*?)<\/a>/g;
    const board = new URL(S.list).searchParams.get('bo_table');
    let m;
    while ((m = re.exec(html))) {
      const id = Number(m[2]), title = clean(m[3]).replace(/^공지\s+/, '');
      if (new URL(ent(m[1]), S.list).searchParams.get('bo_table') !== board) continue; // 옆 메뉴의 다른 게시판 글은 제외
      if (!title || /^\[?\d+\]?$/.test(title) || found.some(f => f.id === id)) continue;
      const ld = (html.slice(m.index, m.index + 1500).match(/datetime">\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || '';
      found.push({ id, title, url: new URL(ent(m[1]), S.list).href, ld });
    }
    if (!found.length) throw new Error('목록에서 글을 못 찾음 (받은 페이지 ' + html.length + '자, 앞부분: ' + html.slice(0, 200).replace(/\s+/g, ' ') + ')');
    for (const f of found.slice(0, KEEP_PER_SOURCE)) {
      const k = known.get(S.src + '#' + f.id);
      let { date, title } = k || {};
      if (!/…|\.\.\.$/.test(f.title)) title = f.title; // 잘리지 않은 제목은 늘 목록의 최신 제목을 씀
      if (!date) {
        try {
          const v = await get(f.url, S.charset);
          const d = v.match(/DATE\s*:\s*(\d{4}-\d{2}-\d{2})/) || v.match(/class="if_date"[\s\S]*?(\d{2}-\d{2}-\d{2})\s/);
          date = d ? (d[1].length === 8 ? '20' + d[1] : d[1]) : f.ld;
          // 목록 제목이 '…'로 잘렸으면 본문 <title>의 마지막 부분(전체 제목)을 쓴다
          const t = (v.match(/<title>([^<]*)/) || [])[1];
          const full = t ? clean(t).split(' > ').filter(Boolean) : [];
          title = /…|\.\.\.$/.test(f.title) && full.length ? full[full.length - 1].replace(/\s*\|\s*[^|]*$/, '') : f.title;
          if (/ > |\| /.test(title)) title = f.title;
        } catch { date = f.ld; title = f.title; }
        await sleep(1500); // 연달아 읽지 않도록 잠깐 쉼
      }
      items.push({ src: S.src, key: S.keyPrefix + f.id, id: f.id, title: title || f.title, url: f.url, date });
    }
  } catch (e) {
    errors.push(S.name + ': ' + (e.message || e));
    for (const x of old.items || []) if (x.src === S.src) items.push(x); // 실패한 협회는 예전 목록 유지
  }
}
items.sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id);
const next = { sources: SOURCES.map(({ src, name, tag }) => ({ src, name, tag })), items };
if (errors.length) console.error('일부 실패: ' + errors.join(' / '));

// 내용이 같으면 파일을 건드리지 않음(시간만 바뀐 커밋이 쌓이지 않게)
if (JSON.stringify({ s: next.sources, i: next.items }) === JSON.stringify({ s: old.sources, i: old.items })) {
  console.log('변화 없음 (' + items.length + '건)');
} else {
  next.updated = new Date().toISOString();
  await writeFile(OUT, JSON.stringify(next, null, 1) + '\n');
  const fresh = items.filter(i => !known.has(i.src + '#' + i.id)).length;
  console.log('저장: ' + OUT + ' (' + items.length + '건, 새 글 ' + fresh + '건)');
}
if (errors.length && errors.length === SOURCES.length) process.exit(1);
