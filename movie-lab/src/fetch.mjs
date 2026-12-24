// KOBIS와 TMDB에서 자료를 받아 src/data.json과 이미지를 만든다. 키는 ../.env에서만 읽는다.
// 실행: node --env-file=.env src/fetch.mjs
import fs from 'node:fs';
const T = process.env.TMDB_API_KEY, K = process.env.KOBIS_API_KEY;
if (!T || !K) throw Error('.env에 TMDB_API_KEY와 KOBIS_API_KEY가 필요합니다.');
const root = new URL('..', import.meta.url);
async function get(url) {
  for (let i = 0; ; i++) try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw Error('HTTP ' + r.status);
    return r;
  } catch (e) { if (i > 1) throw Error('자료를 받지 못했습니다: ' + new URL(url).pathname + ' ' + e.message); }
}
const kobis = async (p, q) => (await get(`http://www.kobis.or.kr/kobisopenapi/webservice/rest/${p}.json?key=${K}${q}`)).json();
const tmdb = async p => (await get(`https://api.themoviedb.org/3${p}api_key=${T}`)).json();
// [이름, KOBIS 코드, TMDB 번호, 한국 개봉일, 일별 순위를 확인할 일수]
const FILMS = [['tron', '20101225', 20526, '20101229', 60], ['oblivion', '20134181', 75612, '20130411', 60], ['brave', '20178490', 395991, '20180307', 60], ['maverick', '20194376', 361743, '20220622', 150], ['f1', '20254501', 911430, '20250625', 150]];
const films = {}, jobs = [];
for (const [id, code, tid, open, n] of FILMS) {
  const [d, i] = await Promise.all([tmdb(`/movie/${tid}?language=ko-KR&append_to_response=credits&`), kobis('movie/searchMovieInfo', '&movieCd=' + code)]);
  const info = i.movieInfoResult.movieInfo;
  films[id] = { title: d.title, original: d.original_title, open, poster: d.poster_path, runtime: d.runtime, budget: d.budget, revenue: d.revenue, vote: d.vote_average, votes: d.vote_count, genreTmdb: d.genres.map(g => g.name), genreKobis: info.genres.map(g => g.genreNm), people: [...d.credits.cast.map(p => [p.id, p.name, '배우']), ...d.credits.crew.map(p => [p.id, p.name, p.job])], daily: [] };
  for (let k = 0; k < n; k++) jobs.push([id, code, new Date(Date.UTC(+open.slice(0, 4), +open.slice(4, 6) - 1, +open.slice(6) + k)).toISOString().slice(0, 10).replaceAll('-', ''), k + 1]);
}
let at = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (at < jobs.length) {
  const [id, code, dt, day] = jobs[at++], r = await kobis('boxoffice/searchDailyBoxOfficeList', '&targetDt=' + dt);
  const list = r.boxOfficeResult?.dailyBoxOfficeList; if (!list) throw Error('KOBIS 응답 오류 ' + dt);
  const m = list.find(x => x.movieCd === code);
  if (m) films[id].daily.push({ day, date: dt, rank: +m.rank, aud: +m.audiCnt, acc: +m.audiAcc, screens: +m.scrnCnt, shows: +m.showCnt });
} }));
for (const f of Object.values(films)) {
  f.daily.sort((a, b) => a.day - b.day);
  const six = f.daily.filter(x => x.day <= 6), sum = k => six.reduce((n, x) => n + x[k], 0);
  Object.assign(f, { total: f.daily.at(-1).acc, last: f.daily.at(-1).date, days: f.daily.length, screens: Math.max(...f.daily.map(x => x.screens)), perShow: sum('aud') / sum('shows'), shows6: sum('shows'), best: Math.min(...f.daily.map(x => x.rank)) });
}
const both = new Set(films.maverick.people.map(p => p[0]));
const shared = [...new Map(films.brave.people.filter(p => both.has(p[0])).map(p => [p[0], p.slice(1)])).values()];
for (const f of Object.values(films)) delete f.people;
fs.writeFileSync(new URL('src/data.json', root), JSON.stringify({ fetched: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), films, shared }, null, 1));
const shots = { 'fire-stand': 'ybcmJkwCO6dOeusdh7KoCeksTTi', 'sky-stand': 'm1aaLpSnmq72jMu5vIbBEdyR508', 'fire-line': 'jKedaMadYD1nOZaoAvP10qvQTDH', 'fire-teller': '92yVguLcpWufCFaeVMmauelNm4A', 'fire-pair': 'ooks6vWS4KcaU4JtHmvOQy1AcMI', 'sky-cockpit': 'mP1ORf8BGcG0bdtHYhqUt9yUhUT', 'sky-teller': 'oUBuw2s360RwbSMsl39j3ZKyAHI', 'sky-cruise': '6pERIp8Z715MypHIuQraXBJsiYf' };
const save = async (path, size, name) => fs.writeFileSync(new URL(`film/assets/${name}.jpg`, root), Buffer.from(await (await get(`https://image.tmdb.org/t/p/${size}${path}`)).arrayBuffer()));
await Promise.all([...Object.entries(shots).map(([n, p]) => save(`/${p}.jpg`, 'w1280', n)), ...Object.entries(films).map(([n, f]) => save(f.poster, 'w342', 'poster-' + n))]);
for (const f of Object.values(films)) console.log(f.title, f.total, f.last, f.days, f.screens, f.perShow.toFixed(1), f.best);
