// page.html에 자료와 HyperFrames 오프닝을 합쳐 ../index.html을 만든다. 실행: node src/build.mjs
import fs from 'node:fs';
const at = p => new URL(p, import.meta.url), read = p => fs.readFileSync(at(p), 'utf8');
const data = JSON.parse(read('data.json')), film = read('../film/index.html');
// 사진은 TMDB 주소에서 불러오고, 받지 못하면 이 컴퓨터의 film/assets 파일을 쓴다
const T = 'https://image.tmdb.org/t/p/', img = { ...Object.fromEntries(Object.entries(JSON.parse(read('shots.json'))).map(([n, p]) => [n, `${T}w1280/${p}.jpg`])), ...Object.fromEntries(Object.entries(data.films).map(([n, f]) => ['poster-' + n, T + 'w342' + f.poster])) };
const online = html => html.replace(/(?:\.\.\/)?film\/assets\/([\w-]+)\.jpg/g, (m, n) => { if (!img[n]) throw Error('사진 주소 없음 ' + n); return img[n]; });
const IMG_BACKUP = (base, names) => `<script>addEventListener("error",e=>{const t=e.target,n=t.tagName==="IMG"&&${JSON.stringify(Object.fromEntries(names.map(n => [img[n], n])))}[t.src];if(n)t.src="${base}film/assets/"+n+".jpg"},true)</script>`;
const part = n => film.split(`<!--FILM-${n}-->`)[1].split(`<!--/FILM-${n}-->`)[0].replaceAll('assets/', 'film/assets/');
const put = { FILM_CSS: part('CSS'), FILM_HTML: part('HTML'), FILM_JS: part('JS'), IMG_BACKUP: IMG_BACKUP("", Object.keys(img)), DATA: JSON.stringify({ ...data, img }).replaceAll('<', '\\u003c'), fetched: data.fetched, braveVote: data.films.brave.vote.toFixed(1), oblVote: data.films.oblivion.vote.toFixed(1) };
const html = read('page.html').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in put)) throw Error(m); return put[k]; });
fs.writeFileSync(at('../index.html'), online(html));
fs.writeFileSync(at('../banner/banner.html'), online(read('banner.html').replace('{{IMG_BACKUP}}', IMG_BACKUP('../', ['fire-line', 'sky-cockpit']))));
