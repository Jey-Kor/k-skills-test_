// page.html에 자료와 HyperFrames 오프닝을 합쳐 ../index.html을 만든다. 실행: node src/build.mjs
import fs from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => fs.readFileSync(at(p), 'utf8');
const data = JSON.parse(read('data.json')), film = read('../film/index.html');
const part = n => film.split(`<!--FILM-${n}-->`)[1].split(`<!--/FILM-${n}-->`)[0].replaceAll('assets/', 'film/assets/');
const put = { FILM_CSS: part('CSS'), FILM_HTML: part('HTML'), FILM_JS: part('JS'), DATA: JSON.stringify(data).replaceAll('<', '\\u003c'), fetched: data.fetched, braveVote: data.films.brave.vote.toFixed(1), oblVote: data.films.oblivion.vote.toFixed(1) };
const html = read('page.html').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in put)) throw Error(m); return put[k]; });
fs.writeFileSync(at('../index.html'), html);
