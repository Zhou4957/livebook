import { deskArrangement, makeHumanities, fanVolumes, volumeBar, volumePose } from './humanitiesDesk.js';
import { contactPad } from './humanitiesProps.js';
import { humanitiesSubjects, humanitiesBooks, humanitiesHref } from './humanitiesRoute.js';
import { viewport } from '../ui/viewport.js';
// 首页：一张书桌。每一科在书桌靠里那一头：一摞这一科的课本，旁边放着这一科的一件东西，前面立着一张桌签——
//   物理：一块三棱镜，一束白光从后面照进去，另一边在桌上散开成一道彩虹（按折射定律算的：红光偏折最少、紫光最多）；
//   化学：一只锥形瓶，瓶里是蓝色的硫酸铜溶液；
//   地理：一个复古的桌面地球仪（黄铜子午圈、胡桃木底座），球面就是地理世界那颗地球：按此刻真实的太阳分出昼夜，夜里亮着城市灯光。
//   英语：三块写着字母的木头积木，B、C 并排，A 摞在上面——说到英语，谁都先想到 ABC。
//   桌签上写着科目、几册、几张活页（宣纸、楷书；九科同桌时往后仰到正面朝着人，下沿压一道贴桌的暗边）。
// 有山河人间时九科同桌：理科五摞在左照原样前后交错，人文四摞（线装书衣）在右围成一道缓弧，卷着的《山河人间》横在弧口前面，是人文四科共用的那件东西。
//   横屏略放低镜头，窄屏抬高看清前后排，按九科实际占的范围取景，并给便签让位。
//   指着人文一摞：下面几本像扑克牌一样错开，画卷往前滚开一小截；指着画卷：滚开更多，露出天头和远山。点画卷进山河人间，点一摞摊开各册。
// 指着一科：那一摞书像扑克牌一样错开一点，那件东西动一下（三棱镜转一点、彩虹跟着摆；瓶子晃一晃，像振荡；地球仪转起来；上面那块积木 A 跳起来转四分之一圈，换成小写 a 朝前）。
// 点一科：物理、化学——这一摞在桌上摊开成一排（下面一张小纸条：翻到哪、活页做了几张）；点一本，它落到书桌中间，和书里一开始的样子一模一样，
//   别的书收回那一摞，就在这个舞台上换成书里那本书。地理——屋里的窗光暗下去、变成夜空，星星出来，地球仪的球离开铜圈飞起来、越来越大，
//   正好飞到地理世界里地球的位置、大小和朝向，换页面时两个叠在一起；从地理世界回来倒着放：地球落回铜圈，屋里的光再亮起来。
// 从书里回来：书先合上，换页面时拿书里最后一帧盖着，这边画好了再揭开，书从书桌中间回到摊开的那一排里。
// 光：傍晚的太阳从左后方的窗户斜照进来，窗格的影子落在桌上，几件东西拖着长长的影子，光里飘着一点浮尘；屋里别处暗下去。
//   物理那束白光就是这窗光。进书时光慢慢回到书里白天的样子（两边交接的那一帧是同一个画面）；从书里回来再慢慢暗下来。
// 屏幕上还有：继续上次 / 接着学（两张便签）、搜一节课或一张活页、活页总览。
import { feedbackButton, githubButton } from '../ui/community.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getBook, bookList, bookHref, manifests, fileUrl, OFFLINE } from '../content/index.js';
import { offlineButton } from './offlinePack.js';
import { FEATURES } from '../features.js';
import { stamps, h } from '../ui/Panel.js';
import { tag, updateTags } from '../ui/tags.js';
import { progress, bookmark } from './progress.js';
import { paint, inked, hull, glassEdge } from '../live/ink.js';
import { glass2, water2 } from '../lessons/kit/chemfx.js';
import { earthCircle, preloadWorld, WORLD_SETTLE } from '../world/GeoWorld.js';
import { earthMaps } from '../live/WorldEarth.js';
import { subsolar } from '../live/WorldEarth.js';
import { ll2v } from '../lessons/kit/plates.js';
import { ANCHORS } from '../lessons/kit/atlas.js';
import reliefUrl from '../lessons/data/earth_relief.jpg';
import nightUrl from '../lessons/data/earth_night.jpg';

const BOOK_H = 0.6;                // 桌上的书高；书里那本书高 2（Book.js），拿到书桌中间时放大过去
const LEAF_T = 0.0017;             // 书里每张纸的厚度（同 Book.js）：按页数有厚有薄
const GAPX = 0.86;                 // 一科和一科之间（左右）
const STAGGER = 0.6;               // 一前一后错开多少
const ROW_Z = -2.3;                // 各科放在书桌靠里那一头；书桌中间（z = 0）是翻开书的地方——镜头低头看书时，这几份都在画面外
const FAN_Z = -0.3;                // 摊开的那一排：离那几摞远一点，镜头低头看这一排时它们在画面外
const FAN_ROW = BOOK_H + 0.32;     // 摊开的书不止一排时，两排之间（书深 + 前面的小纸条）
const STACK = { x: -0.21, z: -0.02 }, THING = { x: 0.31, z: -0.04 }, CARD = { x: -0.2, z: 0.42 };     // 一科里：一摞书、那件东西、桌签（在书前面）放在哪（x, z）
const THING_S = 1.25;              // 那件东西放大一点（下面按真实大小做的），和书的大小相称
const BOOK_ELEV = THREE.MathUtils.degToRad(64);      // 书里合上的书：镜头俯角（同 main.js 的 bookShot）
const D2R = Math.PI / 180, Y = new THREE.Vector3(0, 1, 0);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

/** enterBook(id, handoff)：在同一个舞台上打开那本书（main.js 的 bootBook）；enterWorld(focus)：在同一个舞台上打开地理世界；没有就换页面 */
export async function bootHome(stage, { enterBook = null, enterWorld = null } = {}) {
  // 旧链接 /#live=convex：找到那张活页所在的书，直接打开
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.has('live')) {
    const b = bookList().find((x) => getBook(x.id).lessons[q.get('live')]);
    if (b) { location.replace(`${bookHref(b.id)}${location.hash}`); return; }
  }
  document.body.classList.add('home');
  stage.enableTilt();          // 手机：跟着手机的倾斜轻轻转一点
  document.title = '活页课本';
  const books = bookList().filter((b) => Object.keys(getBook(b.id).lessons).length);     // 还没有做好活页的书先不上桌
  // 有没有书页图片（只在开发时用；线上只放封面，缓存里留着的旧图也不用）：没有的话，活页总览里的缩略图只写图号
  const pagesOk = Object.fromEntries(await Promise.all(books.map(async (b) => { if (OFFLINE || !import.meta.env.DEV) return [b.id, false]; try { const r = await fetch(`${getBook(b.id).base}lo/001.jpg`, { method: 'HEAD' }); return [b.id, r.ok && (r.headers.get('content-type') || '').startsWith('image/')]; } catch (e) { return [b.id, false]; } })));
  const loader = new THREE.TextureLoader();

  // ---- 科目（顺序照 books.json）：一科一份 ----
  const subjects = [];
  for (const b of books) {
    let s = subjects.find((x) => x.name === b.subject && x.publisher === b.publisher);          // 同一科不同版本分开放
    if (!s) subjects.push((s = { name: b.subject, publisher: b.publisher, color: b.color, books: [] }));
    s.books.push(b);
  }
  const mathSlot = subjects.findIndex(s => s.name === '数学'), geoSlot = subjects.findIndex(s => s.name === '地理');
  if (mathSlot >= 0 && geoSlot >= 0) [subjects[mathSlot], subjects[geoSlot]] = [subjects[geoSlot], subjects[mathSlot]];
  // 摆放：一前一后错开着往两边排，两头朝中间转一点；超过 6 科就分成前后两排（每排还是一前一后）
  const N = subjects.length, two = N > 6, front = two ? Math.ceil(N / 2) : N;
  const sparseDesk = OFFLINE && N < 3;
  const tallDesk = () => viewport.width / viewport.height < 0.75 && N <= 4;
  let tall = tallDesk();          // 手机竖着拿：几科从近到远排成一列（左右稍微错开），镜头抬高往下看，每一科都大、好点
  const deskSlot = (i, n, row = 0) => {
    if (tall) return { x: ((i % 2) - 0.5) * 0.18, z: ROW_Z + 0.75 - i * 1.05, yaw: 0 };
    const k = i - (n - 1) / 2;
    return { x: k * GAPX, z: ROW_Z - row * 1.4 - (i % 2) * STAGGER, yaw: -k * 0.08 };
  };
  const group = new THREE.Group();
  stage.scene.add(group);
  const desk = __HAS_SHANHE__ ? makeHumanities(group, tentCard) : null;
  let arrangement;
  const positionSubject = (s, i) => {
    const pos = arrangement?.places[s.name];
    if (pos) { [s.x,s.z,s.yaw] = pos; return; }
    const r = i < front ? 0 : 1;
    Object.assign(s, sparseDesk && N === 1 ? { x: 0, z: ROW_Z, yaw: 0 } : deskSlot(r ? i - front : i, r ? N - front : front, r));
  };
  const arrange = () => {
    if (!desk) return;
    arrangement = deskArrangement(viewport.width, viewport.height);
    desk.arrange(arrangement);
  };
  arrange();
  subjects.forEach((s, i) => {
    positionSubject(s, i);
    s.leaves = s.books.reduce((m, b) => m + Object.keys(getBook(b.id).lessons).length, 0);
    s.hot = 0;
  });

  const deskMid = () => {          // 两组之间的中点：窗光默认照在这里，同时覆盖理科和人文
    const all = [...subjects.map((x) => [x.x, x.z]), ...(arrangement?.human || []).map((h) => [h[0], h[1]])];
    const sx = subjects.reduce((a, x) => a + x.x, 0) / subjects.length, hx = arrangement.human.reduce((a, h) => a + h[0], 0) / arrangement.human.length;
    return new THREE.Vector3((sx + hx) / 2, 0, all.reduce((a, q) => a + q[1], 0) / all.length);
  };
  const mood = windowLight(stage, desk ? deskMid() : new THREE.Vector3(0, 0, ROW_Z - 0.35), desk ? { angle: 0.27, penumbra: 0.62 } : null);
  let moodK = 1, moodT = 1, moodRate = 1;          // 1：窗光（首页）… 0：书里白天的光
  document.body.classList.add('mood');

  // ---- 每一科：一摞书（从下往上是高年级到低年级，最上面是第一册，封面朝上，微微错开）、一件东西、一张桌签 ----
  const items = [];
  for (const s of subjects) {
    const root = (s.root = new THREE.Group()); root.position.set(s.x, 0, s.z); root.rotation.y = s.yaw; group.add(root);
    s.card = tentCard(s, desk ? 30 : 12); s.card.position.set(CARD.x, 0, CARD.z); s.card.rotation.y = (hash(s.x, 5) - 0.5) * 0.08; root.add(s.card);
    let y = 0;
    for (let j = s.books.length - 1; j >= 0; j--) {
      const b = s.books[j], man = manifests[b.id];
      const W = (BOOK_H * man.pageSize[0]) / man.pageSize[1], T = Math.max(0.018, ((Math.floor(man.pageCount / 2) + 1) * LEAF_T * BOOK_H) / 2);
      const g = new THREE.Group();
      const pages = new THREE.MeshLambertMaterial({ color: 0xf1ebde }), back = new THREE.MeshLambertMaterial({ color: b.side });
      const face = deskBookFace(b, g.userData, loader);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, T, BOOK_H), [pages, pages, face, back, pages, pages]);   // 封面在 +y；书脊和书口都是纸色（和书里那本书一样）
      mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); group.add(g);
      if (bookmark.get(b.id)) {          // 翻过的书：书口下沿露出一截红书签带
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0012, 0.05), new THREE.MeshLambertMaterial({ color: 0xb8322c }));
        rib.position.set(W / 2 - 0.08, 0, BOOK_H / 2 + 0.012); rib.castShadow = true; g.add(rib);
      }
      const r1 = hash(j, s.x + 3);
      const stack = { x: STACK.x + (r1 - 0.5) * 0.028, y: y + T / 2, z: STACK.z + (hash(j + 7, s.x) - 0.5) * 0.024, yaw: (r1 - 0.5) * 0.11 };
      y += T;
      Object.assign(g.userData, { id: b.id, b, s, mesh, W, T, j, stack, mode: 'stack', k: 0, from: null, to: null, sv: 2 / BOOK_H, hv: 0 });
      items.push(g);
    }
    s.sp = Math.max(...items.filter((g) => g.userData.s === s).map((g) => g.userData.W)) + 0.14;          // 摊开时一本和一本之间
    if (desk) { s.ao = contactPad(s.sp - 0.14, BOOK_H); s.ao.position.set(STACK.x, 0.0006, STACK.z); root.add(s.ao); }          // 书摞底下压一圈暗影，免得从高处看像浮着
    const level = (b) => (/年级/.test(b.vol) ? 0 : 1);          // 学段：初中（几年级）、高中（必修、选择性必修）
    s.levels = [...new Set(s.books.map(level))].sort().map((lv) => s.books.filter((b) => level(b) === lv));
    s.thing = s.name === '物理' ? prismThing() : s.name === '化学' ? flaskThing() : s.name === '地理' ? deskGlobe() : s.name === '数学' ? compassThing() : s.name === '英语' ? abcThing() : null;
    if (s.thing) { s.thing.position.set(THING.x, 0, THING.z); s.thing.scale.setScalar(THING_S); root.add(s.thing); }
  }

  const geoS = subjects.find((s) => s.name === '地理');
  // ---- 每本书该在哪（书桌的坐标） ----
  const toW = (s, x, y, z, yaw) => ({ p: new THREE.Vector3(x, y, z).applyAxisAngle(Y, s.yaw).add(new THREE.Vector3(s.x, 0, s.z)), yaw: s.yaw + yaw });
  const stackPose = (g) => {
    const u = g.userData, s = u.s;
    if (u.volume) return {p:s.root.position.clone(),yaw:s.yaw,sc:s.root.scale.x};
    const n = s.books.length;
    const a = n > 1 ? s.hot * 0.3 * (u.j / (n - 1)) : 0;          // 指着这一科：绕左后角像扑克牌一样错开（最上面一本不动）
    const px = STACK.x - u.W / 2, pz = STACK.z - BOOK_H / 2;
    const c = new THREE.Vector3(u.stack.x - px, 0, u.stack.z - pz).applyAxisAngle(Y, a);
    return { ...toW(s, px + c.x, u.stack.y, pz + c.z, u.stack.yaw + a), sc: 1 };
  };
  const fanZ = () => tall ? FAN_Z + 0.9 : FAN_Z;          // 手机竖排时最近的那一摞往前挪了，摊开的这一排也往前挪，那几摞才在画面外（不然桌签从标题栏底下露出来）
  // 摊开：一个学段一排（初中在后，高中往前），一排最多 6 本、手机竖着拿 3 本，多了接着往前排
  const fanRows = (s) => { const per = viewport.width / viewport.height < 0.75 ? 3 : 6, rows = []; for (const bs of s.levels) for (let i = 0; i < bs.length; i += per) rows.push(bs.slice(i, i + per)); return rows; };
  const fanX = (s, rows) => Math.min(s.x * 0.6, -0.06 - (Math.max(...rows.map((r) => r.length)) * s.sp - 0.14) / 2);          // 摊在书桌中间偏左：拿一本落到书桌中间（x > 0 那一半）时不会碰到别的书
  const fanPose = (g) => {
    if (g.userData.volume) return volumePose(g, viewport.width < viewport.height);
    const u = g.userData, s = u.s, rows = fanRows(s), r = rows.findIndex((x) => x.includes(u.b)), k = rows[r].indexOf(u.b) - (rows[r].length - 1) / 2;
    return { p: new THREE.Vector3(fanX(s, rows) + k * s.sp, u.T / 2 + 0.001, fanZ() + r * FAN_ROW + Math.abs(k) * 0.04), yaw: -k * 0.035, sc: 1 };
  };
  const deskPose = (g) => { const u = g.userData; return { p: new THREE.Vector3((u.W * u.sv) / 2, (u.T * u.sv) / 2, 0), yaw: 0, sc: u.sv }; };
  // 地球仪的球在屏幕上的圆（圆心 cx、cy，半径 r，像素）：沿镜头的射线往里 D 远，球放到正好那么大——去地理世界的终点、从那边回来的起点
  const ballAt = (C, B, D = 2.4) => {
    const cam = stage.camera; ndc.set((C.cx / viewport.width) * 2 - 1, -(C.cy / viewport.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const Rw = D * Math.sin(Math.atan((C.r / (viewport.height / 2)) * Math.tan((cam.fov * D2R) / 2)));
    return { p: ray.ray.origin.clone().addScaledVector(ray.ray.direction, D), sc: Rw / B.R };
  };
  // 地理世界一打开时地球哪一面朝着镜头：那本书第一面插在具体地方的旗的经度（同 GeoWorld 的算法）；没有就用别的地理书的，再没有就 105°E
  const worldLon0 = (focus) => {
    const firstPlace = (bid) => { for (const sp of getBook(bid).spots) { const a = ANCHORS[sp.lesson]; if (a?.kind === 'place') return a.pins[0].lon; } return null; };
    return firstPlace(focus) ?? books.filter((b) => b.subject === '地理').map((b) => firstPlace(b.id)).find((x) => x != null) ?? 105;
  };
  const fanCenter = (s) => { const rows = fanRows(s); return new THREE.Vector3(fanX(s, rows), 0, fanZ() - 0.05 + ((rows.length - 1) * FAN_ROW) / 2); };          // 摊开的那几本正中（窗光挪过去照它）
  // 在两个位置之间：摊开时先平着往外抽（错开了再落到桌上，几本书不会互相穿过去），收回时先抬到各自的高度再收拢
  const lerpPose = (A, B, k, kind) => {
    const e = ease(k), yk = kind === 'tofan' ? smooth(0.62, 1, k) : kind === 'tostack' ? smooth(0, 0.38, k) : e;
    const p = A.p.clone().lerp(B.p, e);
    p.y = A.p.y + (B.p.y - A.p.y) * yk + Math.sin(Math.PI * k) * (kind === 'todesk' ? 0.24 : kind === 'back' ? 0.15 : 0.07);
    const sk = kind === 'back' ? 1 - Math.pow(1 - k, 3) : e;          // 放回去：先缩小再挪过去（不然又大又近的书迎着镜头冲过来）
    return { p, yaw: A.yaw + (B.yaw - A.yaw) * e, sc: A.sc + (B.sc - A.sc) * sk };
  };
  const place = (g, P) => { g.position.copy(P.p); g.rotation.set(0, P.yaw, 0); g.scale.setScalar(P.sc); };
  const move = (g, to, kind) => { const u = g.userData; u.from = { p: g.position.clone(), yaw: g.rotation.y, sc: g.scale.x }; u.to = to; u.mode = kind; u.k = 0; };
  items.forEach((g) => place(g, stackPose(g)));

  // ---- 屏幕上的东西（都做成纸） ----
  const saved = JSON.parse(localStorage.getItem('livebook.last') || 'null');
  const last = books.some((b) => b.id === saved?.book) ? saved : null;
  const next = nextLesson(books, last);
  const backBtn = h('button', { class: 'paper-btn', hidden: true, onclick: () => closeFan() }, '‹ 全部科目');
  const ui = h('div', { id: 'home' },
    h('header', { class: 'home-top' },
      h('div', { class: 'home-brand' }, h('b', {}, '活页课本'), h('span', {}, '纸上得来，不再浅')),
      h('div', { class: 'home-find' }, searchBox(books, manifests),          // 找内容的放一起：搜索框，下面是活页总览
        h('button', { class: 'home-link home-overview', onclick: () => openOverview(books, manifests, subjects, pagesOk) }, '活页总览'))),
    h('section', { class: 'home-notes' },
      last ? h('a', { class: 'note-card', href: bookHref(last.book) + (last.lesson ? `#live=${last.lesson}` : `#p=${last.page || 0}`) }, h('small', {}, '继续上次'), h('b', {}, last.title), h('span', {}, last.where)) : null,
      next ? h('a', { class: 'note-card next', href: next.href }, h('small', {}, last ? '接着学' : '从这里开始'), h('b', {}, next.title), h('span', {}, next.where)) : null),
    h('footer', { class: 'home-foot' }, backBtn),          // 摊开一科时的“‹ 全部科目”
    homeLine([
      authorCard(),
      h('a', { class: 'home-link home-wechat', href: 'https://derekfuture.club/', target: '_blank', rel: 'noopener', title: '打开个人微信好友二维码' }, '联系我'),
      deskFiles?.group === false ? null : groupCard(),
    ], [
      githubButton(), feedbackButton(),
      OFFLINE ? h('a', { class: 'home-link', href: 'https://livebook.derekfuture.club/', target: '_blank', rel: 'noopener' }, '联网下载新版')
        : (FEATURES.offline || import.meta.env.DEV) ? offlineButton({ link: true }) : null,
    ]));
  const access = h('div', {class:'folio-access'}, ...(desk?.entries || []).map(s=>
    h('button', {type:'button', onclick:()=>select(s)}, s.scroll ? '展开山河人间' : s.name+'课本')));
  if (desk) { ui.classList.add('with-folio'); ui.append(access); }
  document.body.append(ui);
  document.querySelector('#loader')?.classList.add('done');

  // ---- 机位：把要看的东西（几个点）放进屏幕上空出来的那块（上面是标题和搜索框，右边是便签，下面是按钮），尽量大 ----
  let open = null, leaving = null, hoverS = null, hoverB = null;
  const frame = (pts, el, { bottom = 76, minDist = 0, center = false, volumes = false } = {}) => {          // 下面只剩左下角一行小字：给桌上的几科多留点地方
    const ph = viewport.width <= 760, top = ui.querySelector('.home-top')?.getBoundingClientRect();
    const rect = { l: ph ? 8 : 56, r: viewport.width - (ph ? 8 : 56), t: ph && top ? top.bottom + 14 : 150, b: viewport.height - bottom };          // 手机：左右几乎贴边、从标题栏下面开始，桌上的几摞书尽量大、好点
    if (viewport.landscape) {
      rect.l = top.left + 28 * viewport.scale;
      rect.r = top.right - 28 * viewport.scale;
      rect.t = top.bottom + 10 * viewport.scale;
      rect.b = viewport.height - bottom * viewport.scale;
    }
    if (desk && !open) {
      rect.t = top.bottom + 16 * viewport.scale;
      rect.b = viewport.height - 62 * viewport.scale;
      if (viewport.width > 760 && !viewport.landscape) { rect.l = 38; rect.r = viewport.width - 38; }
    }
    if (volumes) {
      const nav = ui.querySelector('.folio-nav').getBoundingClientRect();
      rect.t = nav.bottom + 12 * viewport.scale;
      rect.b = viewport.height - Math.max(70 * viewport.scale,ui.querySelector('.home-line')?.getBoundingClientRect().height+38);
      rect.l = 16; rect.r = viewport.width - 16;
    }
    const nb = ui.querySelector('.home-notes')?.getBoundingClientRect();          // 便签在右边一列（宽屏）或下面一行（4:3）：让开
    if (nb && nb.height > 0) { if (nb.left > viewport.width * 0.5) rect.r = nb.left - 36 * viewport.scale; else rect.b = Math.min(rect.b, nb.top - 24); }
    const cam = new THREE.PerspectiveCamera(stage.camera.fov, viewport.width / viewport.height, 0.02, 60);
    const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)), target = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
    const L = (rect.l / viewport.width) * 2 - 1, R = (rect.r / viewport.width) * 2 - 1, T = 1 - (rect.t / viewport.height) * 2, B = 1 - (rect.b / viewport.height) * 2;
    const cx = center ? 0 : (L + R) / 2;
    const right = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3();
    let dist = Math.max(6, minDist);
    for (let it = 0; it < 40; it++) {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const hh = dist * Math.tan((cam.fov * D2R) / 2);
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, ((x0 + x1) / 2 - cx) * hh * cam.aspect * 0.7).addScaledVector(up, ((y0 + y1) / 2 - (T + B) / 2) * hh * 0.7);
      dist = Math.max(minDist, dist * (1 + (Math.max((x1 - x0) / (R - L), (y1 - y0) / (T - B)) - 1) * 0.7));
    }
    return { target, dir, dist };
  };
  const corners = (obj) => { obj.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(obj), out = []; for (let i = 0; i < 8; i++) out.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)); return out; };
  // 贴着看得见的东西取景：每块网格按它自己的八个角算（斜放的书摞不按外接的方盒子算），
  // 跳过看不见的（卷轴前面的点击区、收着的展开条）和标了 noFrame 的软影子。
  // 只在手机竖着拿时用（手机上没有悬停展开）；电脑上照旧按 corners 取景。
  const shownCorners = (obj) => {
    obj.updateWorldMatrix(true, true);
    const out = [];
    obj.traverseVisible((o) => {
      if (!o.isMesh || o.material?.visible === false || o.userData.noFrame) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) out.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld));
    });
    return out.length ? out : corners(obj);
  };
  const homeShot = (instant = false) => {
    stage.cameraOffsetX = 0;
    const pts = [];
    const fp = arrangement?.phone ? shownCorners : corners;
    for (const s of subjects) { pts.push(...fp(s.card)); if (s.thing) pts.push(...fp(s.thing.userData.body || s.thing)); }
    for (const g of items) { const P = stackPose(g), u = g.userData; for (const sx of [-1, 1]) for (const sz of [-1, 1]) pts.push(new THREE.Vector3((sx * u.W) / 2, u.T / 2, (sz * BOOK_H) / 2).applyAxisAngle(Y, P.yaw).add(P.p)); }
    if (desk) for (const entry of desk.entries) if (entry.root.visible) pts.push(...fp(entry.root));          // 收起来的不算（手机上的四摞、电脑上合起来的那一摞）
    const el = THREE.MathUtils.degToRad(arrangement?.elevation ?? (tall ? 56 : 36));
    let framing;
    if (sparseDesk) {
      // 按网站三科的占地估算取景距离，再把实际有的书和器材摆在画面中央。
      const reference = [];
      for (let i = 0; i < 3; i++) {
        const { x, z } = deskSlot(i, 3);
        for (const dx of [-0.46, 0.46]) for (const dy of [0, 0.34]) for (const dz of [-0.33, 0.46]) reference.push(new THREE.Vector3(x + dx, dy, z + dz));
      }
      framing = frame(pts, el, { minDist: frame(reference, el).dist, center: true });
    } else if (desk && arrangement?.phone) {
      // 手机竖着拿：桌子先被宽度卡住，竖向会空出一截（细长的手机更多）。那就把俯角往上抬，
      // 一次 3°，最多抬 12°，直到竖向也铺满——平放的画和封面也更正对着人。书的大小不变。
      for (let d = 0; d <= 12; d += 3) { framing = fitTight(pts, el + THREE.MathUtils.degToRad(d)); if (framing.fillH >= .95) break; }
    } else framing = desk ? fitTight(pts, el) : frame(pts, el);
    stage.shot({ ...framing, instant, minEl: 0.05 });
  };
  // 九科都在桌上：按书、签和器物实际占的范围贴着取景，不按平均位置居中，免得一边空出一大块。
  // 上面留出标题、搜索框和“从这里开始”的便签，下面留出页脚（竖屏时留出底部的便签）。
  function fitTight(pts, el) {
    const W = viewport.width, H = viewport.height, cam = new THREE.PerspectiveCamera(stage.camera.fov, W / H, 0.02, 60);
    const side = W * .045;
    const top = ui.querySelector('.home-top').getBoundingClientRect().bottom, line = ui.querySelector('.home-line').getBoundingClientRect().top;
    // 手机竖着拿：按标题栏和页脚的实际位置留边（下面再让开便签），不按固定的 110 / 190 像素，屏幕本来就小，多留的都是空桌面。
    const region = arrangement.phone ? [24, top + 14, W - 24, line - 16] : arrangement.narrow ? [24, 110, W - 24, H - 190] : [side, top + 18, W - side, line - 20];
    // 矮横屏的便签在右边排成一列，书桌占左侧，不把书挤到便签下方。
    const notes = ui.querySelector('.home-notes');
    const r = notes?.getBoundingClientRect();
    if (r?.height) {
      if (getComputedStyle(notes).flexDirection === 'column') region[2] = Math.min(region[2], r.left - 18);
      else if (r.top < H / 2) region[1] = Math.max(region[1], r.bottom + 21);
      else region[3] = Math.min(region[3], r.top - 17);
    }
    if (region[3] <= region[1] || region[2] <= region[0]) return frame(pts, el);
    const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el));
    const box = new THREE.Box3().setFromPoints(pts), target = box.getCenter(new THREE.Vector3()); target.y = 0.08;
    let dist = 8;
    const extent = () => {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of pts) { const v = q.clone().project(cam), px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      return { x0, x1, y0, y1 };
    };
    for (let i = 0; i < 40; i++) {
      const e = extent();
      dist *= Math.pow(Math.max((e.x1 - e.x0) / (region[2] - region[0]), (e.y1 - e.y0) / (region[3] - region[1])), 0.6);
      const f = extent(), mpp = dist * Math.tan((cam.fov * D2R) / 2) * 2 / H;
      target.x += ((f.x0 + f.x1) / 2 - (region[0] + region[2]) / 2) * mpp;
      target.z += ((f.y0 + f.y1) / 2 - (region[1] + region[3]) / 2) * mpp / Math.sin(el);
    }
    const e = extent();
    return { target, dir, dist: dist * 1.04, fillH: (e.y1 - e.y0) / (region[3] - region[1]) };
  }
  const fanShot = (s, instant = false) => {
    stage.cameraOffsetX = 0;
    const pts = [];
    for (const g of items) if (g.userData.s === s) { const P = fanPose(g), u = g.userData; for (const sx of [-1, 1]) for (const sz of [-1, 1]) pts.push(new THREE.Vector3((sx * u.W) / 2, u.T / 2, (sz * BOOK_H) / 2 + (sz > 0 ? 0.12 : 0)).applyAxisAngle(Y, P.yaw).add(P.p)); }          // 前面留出小纸条的地方
    stage.shot({ ...frame(pts, THREE.MathUtils.degToRad(s.human ? 68 : 62), { bottom: 150, volumes:s.human }), instant });
  };
  const deskShot = (u, instant = false) => { stage.cameraOffsetX = 0; const Wv = u.W * u.sv; stage.shot({ target: new THREE.Vector3(Wv / 2, 0, 0.06), dir: new THREE.Vector3(0, Math.sin(BOOK_ELEV), Math.cos(BOOK_ELEV)), dist: stage.fitDistance(Wv * 1.25, 2 * 1.2, 1.04), instant }); };

  // 摊开的书下面一张小纸条：哪一册、翻到哪、活页做了几张；点它也能打开这本书
  const slips = new Map();
  const slipOf = (g) => {
    let t = slips.get(g);
    if (!t && g.userData.volume) {
      const u=g.userData, b=u.volume;
      t=tag('', 'desk-slip folio-volumes'+(b.made?'':' empty'), ()=>location.assign(humanitiesHref(u.s.name,b.key)));
      t.el.append(h('button', {type:'button', 'aria-label':u.s.name+' '+b.edition+' '+b.title},
        '入卷 '+b.made+' 课'),
        h('button', {type:'button', class:'folio-read', 'aria-label':'翻阅'+b.subject+b.title+b.edition,
          onclick:e=>{e.stopPropagation(); readVolume(g, e.currentTarget);}}, '翻书'));
      slips.set(g,t);
    }
    if (!t) { const u = g.userData, p = progress(u.id, manifests[u.id]); t = tag(`<b>${u.b.vol}</b><small>${p.where} · 活页 ${p.done}/${p.total}</small>`, 'desk-slip', () => openBook(u.id)); t.show(false); slips.set(g, t); }
    return t;
  };

  // ---- 摊开一科、收回去、拿一本书 ----
  // 只为桌面上当前展开的学段生成装帧和贴图。
  async function readVolume(g, button) {
    if (leaving || !open) return;
    const u = g.userData;
    leaving = { reader: true };
    ui.classList.add('leaving');
    for (const t of slips.values()) t.show(false);
    moodT = 0;
    try {
      const { openHumanitiesReader } = await import('./humanitiesReader.js');
      await openHumanitiesReader(stage, u.volume, u.s.name, {group, ui});
    } catch (error) {
      console.warn('翻书未能打开',error);
      button.textContent = '重试翻书';
    } finally {
      leaving = null;
      moodT = 1;
      ui.classList.remove('leaving');
      stage.onResize();
      button.focus({preventScroll:true});
    }
  }
  function releaseVolumes() {
    for (let i=items.length-1;i>=0;i--) {
      const g=items[i];
      if (!g.userData.volume) continue;
      slips.get(g)?.remove(); slips.delete(g);
      group.remove(g); disposeTree(g); items.splice(i,1);
    }
    ui.querySelector('.folio-nav')?.remove();
    hoverB=null;
  }
  function showVolumes(s, shelf) {
    releaseVolumes();
    s.shelf=shelf;
    ui.classList.add('folio-open');
    ui.append(volumeBar(s, i=>showVolumes(s,i), ()=>closeFan()));
    for (const g of fanVolumes(s)) {
      group.add(g); items.push(g); place(g,stackPose(g));
      move(g,fanPose(g),'tofan');
    }
    fanShot(s);
    mood.focus(new THREE.Vector3(0,0,.48));
  }
  function openFan(s) {
    if (open === s || leaving) return;
    if (open) closeFan(true);
    open = s;
    access.hidden=true;
    if (s.human) { showVolumes(s,s.shelf); return; }
    backBtn.hidden = false;
    for (const g of items) if (g.userData.s === s) { move(g, fanPose(g), 'tofan'); g.userData.hiCover(); }          // 摊开来看得大：换高清封面
    fanShot(s); mood.focus(fanCenter(s));
  }
  function closeFan(quick = false) {
    const s = open; if (!s) return;
    open = null; backBtn.hidden = true; hoverB = null; access.hidden=false;
    if (s.human) { releaseVolumes(); ui.classList.remove('folio-open'); }
    for (const g of items) if (g.userData.s === s) { move(g, stackPose(g), 'tostack'); slipOf(g).show(false); }
    if (!quick) { homeShot(); mood.focus(null); lit = null; }
  }
  function openBook(id) {
    if (leaving) return;
    const s0 = subjects.find((s) => s.books.some((b) => b.id === id));
    if (id.startsWith('dili-')) return goWorld(s0, id);          // 地理：先进地理世界，这本书转到正前方
    const g = items.find((x) => x.userData.id === id);
    if (!g) { location.href = bookHref(id); return; }
    leaving = g; ui.classList.add('leaving'); canvas.style.cursor = ''; g.userData.hiCover();
    for (const t of slips.values()) t.show(false);
    move(g, deskPose(g), 'todesk'); moodT = 0; moodRate = 1 / 0.8;          // 书飞过去的这一秒里，光回到书里白天的样子
    for (const o of items) if (o !== g && o.userData.s === g.userData.s && o.userData.mode !== 'stack') move(o, stackPose(o), 'tostack');          // 别的书收回那一摞（镜头低头看书桌时它们在画面外）
    setTimeout(() => deskShot(g.userData), 160);
  }
  // 地理：地球仪的球从架子上飞起来、越来越大，飞到地理世界一打开时地球在屏幕上的位置和大小（earthCircle），这一帧盖着换页面——两个球叠在一起
  function goWorld(s, focus) {
    if (leaving || !s) return;
    const f = focus || (last?.book && s.books.some((b) => b.id === last.book) ? last.book : s.books[0].id);
    leaving = { world: true, s, t: 0, focus: f }; ui.classList.add('leaving'); canvas.style.cursor = ''; hoverS = null;
    preloadWorld();          // 飞的这一秒半里，先把月亮图下好（地球的贴图书桌上的地球仪本来就用着）
    if (open) closeFan(true);
    stage.calm = true;          // 不跟着鼠标晃
    const ball = s.thing?.userData.ball;
    if (ball) {
      const T = s.thing.userData; T.bake();          // 球自己转过的角度并进铜圈的朝向里，再整个转到地理世界里地球的朝向
      stage.scene.attach(ball); ball.traverse((o) => { o.castShadow = false; });
      leaving.ball = { o: ball, p: ball.position.clone(), q: ball.quaternion.clone(), sc: ball.scale.x, R: T.R, q1: new THREE.Quaternion().setFromAxisAngle(Y, (-90 - worldLon0(f) - WORLD_SETTLE) * D2R) };          // 还差一点没转到：揭开以后地理世界里的地球接着转过去（不在这里停住）
    }
  }

  // 地球仪飞到位：截一张图盖着（和地理世界一打开的画面叠在一起），收走书桌，在这个舞台上搭地理世界；地理世界的地球贴图好了就揭开（window.__dropSnap）
  function toWorld(L) {
    const url = `?subject=dili&focus=${L.focus}`, shot = stage.snapshot();
    if (!enterWorld) { try { sessionStorage.setItem('livebook.snap', shot); } catch { /* 存不下就直接换 */ } location.href = url; return; }
    const img = document.createElement('img'); img.className = 'inpage-snap'; img.src = shot; document.body.append(img);
    const C = earthCircle(), orbit = document.createElement('div'); orbit.className = 'inpage-orbit';          // 地球外面一道转着的金色轨道光：正在进去，不是卡住了
    Object.assign(orbit.style, { left: `${C.cx}px`, top: `${C.cy}px`, width: `${C.r * 2.5}px`, height: `${C.r * 2.5}px` }); document.body.append(orbit); setTimeout(() => orbit.classList.add("on"), 60);
    window.__dropSnap = () => { window.__dropSnap = () => {}; img.classList.add('out'); orbit.classList.add('out'); setTimeout(() => { img.remove(); orbit.remove(); }, 360); };
    img.decode().catch(() => {}).then(() => {          // 截图真的盖上了，再收书桌（不然中间会露出一帧空舞台）
      history.pushState(null, '', url);
      ac.abort(); ui.remove(); for (const t of slips.values()) t.remove(); stage.updaters.delete(tick); mood.dispose();
      document.body.classList.remove('mood', 'home'); document.documentElement.classList.remove('to-home');
      if (L.ball) { stage.scene.remove(L.ball.o); disposeTree(L.ball.o); }
      stage.scene.remove(group); disposeTree(group);
      enterWorld(L.focus, { settle: WORLD_SETTLE });
    });
  }

  // 书落到书桌中间、镜头停稳了：就在这个舞台上换成书里那本书
  function enter(g) {
    const u = g.userData;
    if (!enterBook) { location.href = bookHref(u.id); return; }
    history.pushState(null, '', bookHref(u.id));
    ac.abort(); ui.remove(); for (const t of slips.values()) t.remove(); stage.updaters.delete(tick); mood.dispose(); document.body.classList.remove('mood');
    for (const o of [...group.children]) if (o !== g) { group.remove(o); disposeTree(o); }          // 各科的纸、书、那几件东西都在镜头外面了：先收走；拿下来的这本留着，等书里那本书的封面画好了再收
    document.body.classList.remove('home'); document.body.classList.add('book-enter');
    document.documentElement.classList.remove('to-home');        // 从书里回到首页时 index.html 加的（藏起书里的按钮）：不去掉的话，再拿一本书进来，顶栏的目录、活页和翻页条都不见了
    enterBook(u.id, () => { stage.scene.remove(group); disposeTree(g); });
  }

  // 从纸面进入独立运行的长卷。按原速连续收近，在离开本站前不会请求三维世界。
  function openScroll() {
    if (leaving || !desk) return;
    if (open) closeFan(true);
    if (desk.reduce.matches) { location.assign(humanitiesHref()); return; }
    const rig=stage.rig.cur;
    leaving={scroll:true, start:performance.now(), target:rig.target.clone(), dir:rig.dir.clone(), dist:rig.dist};
    stage.calm=true; stage.resetView(); canvas.style.cursor='';
    ui.classList.add('leaving');
    mood.focus(desk.scroll.view?.().center || desk.scroll.root.position);
  }
  function select(s) {
    if (!s || leaving || landing) return;
    if (s.scroll) return openScroll();
    if (s.human) return openFan(s);
    if (s.name === '地理') goWorld(s); else if (s.books.length === 1) openBook(s.books[0].id); else openFan(s);
  }
  // ---- 指针 ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const aim = (e) => { ndc.set((e.clientX / viewport.width) * 2 - 1, -(e.clientY / viewport.height) * 2 + 1); ray.setFromCamera(ndc, stage.camera); };
  let lit = null;
  const groupCenter = (side) => {
    const list = side === 'human' ? [...desk.subjects.map((x) => x.root.position), desk.scroll.root.position] : subjects.map((x) => x.root.position);
    const c = list.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(list.length); c.y = 0; return c;
  };
  const owners = new Map();
  for (const subject of subjects) {
    for (const part of [subject.card, subject.thing?.userData.body || subject.thing]) part?.traverse(mesh => { if (mesh.isMesh) owners.set(mesh, subject); });
  }
  for (const book of items) owners.set(book.userData.mesh, book.userData.s);
  for (const entry of desk?.entries || []) entry.root.traverse(m=>{ if (m.isMesh) owners.set(m,entry); });
  const surfaces = [...owners.keys()];
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };          // 收起来的书摞点不到
  const pickSubject = () => owners.get(ray.intersectObjects(surfaces, false).find((h) => shown(h.object))?.object);
  const pickBook = () => { const fan = items.filter((g) => g.userData.s === open && g.userData.mode === 'fan'); const hit = ray.intersectObjects(fan.map((g) => g.userData.mesh), false)[0]; return hit ? fan.find((g) => g.userData.mesh === hit.object) : null; };
  const canvas = document.getElementById('c'), ac = new AbortController(), on = { signal: ac.signal };
  canvas.addEventListener('pointermove', (e) => {
    if (leaving || landing) return;
    aim(e);
    hoverB = open ? pickBook() : null;
    hoverS = open ? null : pickSubject();
    if (desk && hoverS) {          // 窗光跟着指向移到那一组（理科或人文），离开后留在原处
      const side = hoverS.human || hoverS.scroll ? 'human' : 'science';
      if (side !== lit) { lit = side; const mid = deskMid(); mood.focus(mid.clone().lerp(groupCenter(side), 0.25), 0.6); }
    }
    const other = open && !hoverB ? pickSubject() : null;
    canvas.style.cursor = hoverB || hoverS || (other && other !== open) ? 'pointer' : '';
  }, on);
  canvas.addEventListener('pointerleave', () => { hoverS = hoverB = null; }, on);
  canvas.addEventListener('click', (e) => {
    if (leaving || landing) return;
    aim(e);
    if (open) {
      const g = pickBook();
      if (g?.userData.volume) return location.assign(humanitiesHref(open.name,g.userData.volume.key));
      if (g) return openBook(g.userData.id);
      const s = pickSubject();
      if (!s || s === open) return closeFan();
      return select(s);
    }
    select(pickSubject());
  }, on);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !leaving && !document.getElementById('overview')) closeFan(); }, on);

  // ---- 从书里回来（点了“‹ 书架”）：那本书先在书桌中间，揭开盖着的截图以后回到摊开的那一排里 ----
  let backFrom = null;
  try { backFrom = sessionStorage.getItem('livebook.homeFrom'); sessionStorage.removeItem('livebook.homeFrom'); } catch { /* 隐私模式 */ }
  const ret = items.find((g) => g.userData.id === backFrom);
  let fromWorld = null;
  try { fromWorld = JSON.parse(sessionStorage.getItem('livebook.homeFromWorld') || 'null'); sessionStorage.removeItem('livebook.homeFromWorld'); } catch { /* 隐私模式 */ }
  let waitCover = null, landing = null;
  if (ret) {
    const u = ret.userData, s = u.s;
    place(ret, deskPose(ret)); u.mode = 'held'; deskShot(u, true); u.hiCover();          // 这本书占满画面，要和书里最后一帧一样清楚
    moodK = moodT = 0; mood.set(0);          // 和书里最后一帧一样亮；揭开截图以后窗光再慢慢出来
    ui.classList.add('leaving');          // 书回到那一排以后，屏幕上的纸片再浮出来
    // 书里最后一帧（合上的书）还盖在上面：等这本书的封面贴图好了（下面已经是同一个画面）再揭开
    waitCover = { g: ret, t: 0, frames: 0, go: () => {
      window.__dropSnap?.();
      setTimeout(() => { moodT = 1; moodRate = 1 / 1.6; }, 340);
      setTimeout(() => {          // 盖着的截图淡出完了再动（不然有一两帧重影）
        if (s.books.length > 1) { open = s; backBtn.hidden = false; move(ret, fanPose(ret), 'back'); for (const g of items) if (g.userData.s === s && g !== ret) { move(g, fanPose(g), 'tofan'); g.userData.hiCover(); } fanShot(s); mood.focus(fanCenter(s)); }
        else { move(ret, stackPose(ret), 'back'); homeShot(); }
      }, 340);
      setTimeout(() => ui.classList.remove('leaving'), 1000);
    } };
  } else if (fromWorld && geoS?.thing) {
    // 从地理世界回来：屋里还是夜空，地球仪的球在地理世界里地球的位置、大小、朝向上；揭开截图以后它落回铜圈，屋里的光再亮起来
    homeShot(true); stage.calm = true; ui.style.transition = 'none'; ui.classList.add('leaving'); void ui.offsetWidth; ui.style.transition = '';          // 屏幕上的纸片先藏起来（不要淡出的过程）
    const T = geoS.thing.userData, ball = T.ball; T.bake(); stage.scene.attach(ball); ball.traverse((o) => { o.castShadow = false; });
    const start = ballAt(fromWorld, T); ball.position.copy(start.p); ball.scale.setScalar(start.sc); ball.quaternion.setFromAxisAngle(Y, fromWorld.spin);
    mood.night(1); T.glow(1);
    landing = { T, ball, p: start.p.clone(), sc: start.sc, q: ball.quaternion.clone(), t: -0.36 };          // 先等盖着的截图淡出（0.34 秒）
    window.__dropSnap?.();
  } else { homeShot(true); window.__dropSnap?.(); }
  addEventListener('pageshow', () => {
    if (!leaving?.scroll) return;
    leaving=null; stage.calm=false; ui.classList.remove('leaving');
    desk.settle();          // 从长卷退回来：画卷回到平时的样子（电脑上合着，手机上摊开那一截）
    mood.focus(null); homeShot(true);
  }, on);
  stage.onResize = () => {
    if (leaving) return;
    if (desk || (viewport.phone && tall !== tallDesk())) {
      arrange();
      tall = tallDesk();
      subjects.forEach((s, i) => {
        positionSubject(s, i);
        s.root.position.set(s.x, 0, s.z);
        s.root.rotation.y = s.yaw;
      });
    }
    for (const g of items) if (g.userData.mode==='tofan') g.userData.to=fanPose(g);
    if (open) fanShot(open, true); else homeShot(true);
  };

  // ---- 每帧 ----
  const tick = (dt) => {
    if (waitCover) { const w = waitCover; w.t += dt; if (w.g.userData.coverHiReady) w.frames++; if (w.frames > 2 || w.t > 1.6) { waitCover = null; w.go(); } }
    const time = performance.now() / 1000;
    if (moodK !== moodT) { moodK = moodT > moodK ? Math.min(moodT, moodK + dt * moodRate) : Math.max(moodT, moodK - dt * moodRate); mood.set(moodK); }
    mood.tick(dt, time);
    if (leaving?.reader) { updateTags(stage.camera); return; }
    if (desk) {
      const travel=leaving?.scroll ? leaving : null;
      const f=travel ? clamp01((performance.now()-travel.start)/1220) : 0;
      desk.tick(dt,time,!open && !leaving ? hoverS : null,smooth(0,.7,f));
      if (travel) {
        const p=ease(f), root=desk.scroll.root, tan2=2*Math.tan(stage.camera.fov*D2R/2);
        // 手机上横着的手卷：对准摊开那一截的正中，俯看时让这一截刚好横着占满屏幕（不对准天杆那一头）
        const view=desk.scroll.view?.(), aimAt=view ? view.center : root.position;
        const end=view ? Math.max(view.width/stage.camera.aspect, view.height)*1.06/tan2 : Math.min(.91,2.52/stage.camera.aspect)*root.scale.x/tan2;
        stage.shot({target:travel.target.clone().lerp(aimAt,p),
          dir:travel.dir.clone().lerp(new THREE.Vector3(0,1,.012),p),
          dist:travel.dist*(1-p)+end*p,instant:true});
        if (f===1 && !travel.sent) { travel.sent=true; location.assign(humanitiesHref()); }
      }
    }
    for (const s of subjects) {
      const want = !open && !leaving && hoverS === s ? 1 : 0;
      s.hot += (want - s.hot) * Math.min(1, dt * 7);
      s.card.userData.face.material.emissiveIntensity = 0.16 + s.hot * 0.12;
      if (s.ao) s.ao.visible = open !== s;
      if (leaving?.world && leaving.s === s) continue;          // 飞去地理世界的那一个：下面单独转（不重复转两次）
      s.thing?.userData.tick(dt, s.hot, time);
    }
    for (const g of items) {
      const u = g.userData;
      if (u.mode === 'stack') place(g, stackPose(g));
      else if (u.mode === 'fan') {
        const P = fanPose(g); u.hv += ((hoverB === g ? 1 : 0) - u.hv) * Math.min(1, dt * 9);
        P.p.y += u.hv * 0.03; place(g, P);
        slipOf(g).at(P.p.x, 0.004, P.p.z + BOOK_H / 2 + (u.volume && viewport.width <= 550 ? .135 : .07)).show(!leaving);
      } else if (u.mode !== 'held') {
        u.k = clamp01(u.k + dt / (u.mode === 'todesk' || u.mode === 'back' ? 1.0 : 0.75));
        place(g, lerpPose(u.from, u.mode === 'tostack' ? stackPose(g) : u.to, u.k, u.mode));
        if (u.k >= 1) {
          if (u.mode === 'todesk') { u.wait = (u.wait || 0) + dt; if (!u.sent && (stage.settled(0.006) || u.wait > 0.9)) { u.sent = true; enter(g); return; } continue; }          // 镜头停稳了再换（两边是同一个画面）
          u.mode = u.mode === 'tostack' || (u.mode === 'back' && open !== u.s) ? 'stack' : 'fan';
        }
      }
    }
    if (landing) {          // 从地理世界回来：球落回铜圈，夜色退去，窗光回来
      const Lg = landing; Lg.t += dt;
      if (Lg.t < 0) { const st = ballAt(fromWorld, Lg.T); Lg.p.copy(st.p); Lg.sc = st.sc; Lg.ball.position.copy(st.p); Lg.ball.scale.setScalar(st.sc); }          // 截图还盖着：按画好的镜头摆准（刚启动时镜头的矩阵还没更新）
      const k = ease(clamp01(Lg.t / 1.7)), th = Lg.T, stand = geoS.thing;
      stand.updateWorldMatrix(true, false);
      const slotP = stand.localToWorld(th.slot.p.clone()), slotQ = stand.getWorldQuaternion(new THREE.Quaternion()).multiply(th.slot.q), slotS = stand.getWorldScale(new THREE.Vector3()).x;
      Lg.ball.position.lerpVectors(Lg.p, slotP, k); Lg.ball.position.y += Math.sin(Math.PI * k) * 0.1;
      Lg.ball.scale.setScalar(Lg.sc + (slotS - Lg.sc) * k); Lg.ball.quaternion.slerpQuaternions(Lg.q, slotQ, k);
      mood.night(1 - ease(clamp01((Lg.t - 0.3) / 1.4))); th.glow(1 - k);
      if (Lg.t >= 1.7) {
        stand.attach(Lg.ball); Lg.ball.position.copy(th.slot.p); Lg.ball.quaternion.copy(th.slot.q); Lg.ball.scale.setScalar(1); Lg.ball.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        mood.night(0); th.glow(0); landing = null; stage.calm = false; ui.classList.remove('leaving');
      }
    }
    if (leaving?.world) {
      const L = leaving, B = L.ball; L.t += dt;
      const k = ease(clamp01((L.t - 0.15) / 1.6));
      mood.night(ease(clamp01(L.t / 1.25)));          // 屋里暗成夜空，星星出来
      if (B) {
        const end = ballAt(earthCircle(), B);          // 终点跟着现在的镜头算
        B.o.position.lerpVectors(B.p, end.p, k); B.o.position.y += Math.sin(Math.PI * k) * 0.12;
        B.o.scale.setScalar(B.sc + (end.sc - B.sc) * k);
        B.o.quaternion.slerpQuaternions(B.q, B.q1, k);          // 地轴转成竖直、经度转到地理世界里地球朝着镜头的那一面
        L.s.thing.userData.glow(k);          // 全按此刻的昼夜亮起来，外面一圈淡蓝的大气
      }
      if (L.t >= 1.76 && !L.sent) { L.sent = true; toWorld(L); }          // 球一停稳就接过去
    }
    updateTags(stage.camera);
  };
  stage.updaters.add(tick);
  stage.start();
  window.__home = { stage, items, subjects, openBook, openFan, closeFan, goWorld, humanities: desk };          // 给测试、录屏脚本用（同书里的 window.__lb）
}

/**
 * 首页的光：一扇窗（在左后方、画面外）透进来的傍晚阳光——一盏带窗格图案的聚光灯，投出窗格和窗外树叶的影子；屋里的天光调暗、偏冷，
 * 远处的桌面没进暗处。set(k)：k = 1 首页的窗光，k = 0 书里白天的光（舞台原来的灯）；dispose()：拿走这盏灯，舞台的灯原样放回。
 */
function windowLight(stage, target, wide = null) {
  const sc = stage.scene, hemi = sc.children.find((o) => o.isHemisphereLight), sun = stage.sun;
  const desk = stage.desk?.material;
  const base = { hI: hemi.intensity, hC: hemi.color.clone(), hG: hemi.groundColor.clone(), sI: sun.intensity, sC: sun.color.clone(), bg: sc.background.clone(), fC: sc.fog.color.clone(), fN: sc.fog.near, fF: sc.fog.far, dC: desk?.color.clone() };
  const dusk = { hI: 0.62, hC: new THREE.Color(0xa7b6d2), hG: new THREE.Color(0x5b4534), sI: 0.22, sC: new THREE.Color(0xffe2bd), bg: new THREE.Color(0x2b231d), fC: new THREE.Color(0x2b231d), fN: 5.2, fF: 12.5, dC: new THREE.Color(0xd6cbbd) };          // 桌面：窗光底下木头不那么橙
  const LIGHT = new THREE.Vector3(-5.4, 6.4, -6.1);          // 窗在哪个方向（离那几科多远）：和物理那束白光的方向一致
  // 九科都在桌上时窗光开大一些、边更柔，默认就照到两组
  const spot = new THREE.SpotLight(0xffe6c8, 0, 0, wide ? wide.angle : 0.19, wide ? wide.penumbra : 0.3, 0);
  spot.position.copy(target).add(LIGHT); spot.target.position.copy(target);
  spot.map = goboTexture(); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0002; spot.shadow.normalBias = 0.008;
  Object.assign(spot.shadow.camera, { near: 3, far: 22 });
  sc.add(spot, spot.target);
  // 镜头这边补一点柔光（不投影）：照亮桌签、器物朝着人的那一面，窗光和长影子还在
  const fill = new THREE.DirectionalLight(0xffeedd, 0); fill.position.copy(target).add(new THREE.Vector3(0.6, 2.2, 5)); fill.target.position.copy(target); sc.add(fill, fill.target);
  // 光里的浮尘：一小团慢慢飘的亮点，只在窗光照到的那一束里
  const NM = 90, mp = new Float32Array(NM * 3), seeds = Array.from({ length: NM }, (_, i) => ({ u: (Math.sin(i * 12.9) * 0.5 + 0.5) * 2 - 1, v: (Math.sin(i * 7.7 + 1) * 0.5 + 0.5) * 2 - 1, t: 0.03 + (Math.sin(i * 3.3) * 0.5 + 0.5) * 0.16, ph: i * 1.7 }));
  const dir = LIGHT.clone().normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), upv = new THREE.Vector3().crossVectors(dir, side).normalize();
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.022, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false; motes.raycast = () => {}; sc.add(motes);
  // 夜空（去地理世界的路上）：屋里的光全暗下去，桌子没进夜色，星星出来——和地理世界的天接得上
  const NIGHT = { hI: 0.05, hC: new THREE.Color(0x1d2c52), hG: new THREE.Color(0x04060c), bg: new THREE.Color(0x0a1330), fN: 0.4, fF: 4.2 };
  const SN = 700, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const u = Math.sin(i * 91.7) * 0.5 + 0.5, v = Math.sin(i * 47.3 + 2) * 0.5 + 0.5, th = u * Math.PI * 2, ph = Math.acos(1 - v * 1.2); sp.set([Math.sin(ph) * Math.cos(th) * 30, Math.cos(ph) * 30 - 4, Math.sin(ph) * Math.sin(th) * 30], i * 3); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.09, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  stars.frustumCulled = false; stars.raycast = () => {}; stars.renderOrder = 55; sc.add(stars);
  // 夜色的幕：罩在镜头四周，把整间屋子（连玻璃、彩虹）一起盖进夜色里；飞起来的地球画在幕的后面（renderOrder 更大），还看得见
  const curtain = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: NIGHT.bg, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  curtain.renderOrder = 50; curtain.frustumCulled = false; curtain.raycast = () => {}; sc.add(curtain);
  const L = (a, b, k) => a + (b - a) * k;
  let kNow = 0, nNow = 0, fogOff = 0;
  // 雾从那几科身后才开始（电脑上看那几科时镜头离它们约 4.7）。手机竖着拿时几科排成一列，镜头要退到 9 左右才框得下，
  // 雾还按电脑的距离算的话，书和桌签都蒙在雾里发黑（作者 2026-11-10：手机首页书本都是黑的）。镜头比这个远多少，雾就往后挪多少
  const FOG_REF = 4.75;
  const fog = () => { sc.fog.near = L(L(base.fN, dusk.fN + fogOff, kNow), NIGHT.fN, nNow); sc.fog.far = L(L(base.fF, dusk.fF + fogOff, kNow), NIGHT.fF, nNow); };
  const aimAt = target.clone(), home = target.clone();          // 窗光照着哪里：平时是那几科，摊开一科时挪到摊开的那一排（光的方向不变，影子还是朝右前方）
  let glide = 2.4;          // 窗光挪过去的快慢：指向时只慢慢偏一点
  const api = {
    /** 窗光挪去照 p（null：回到那几科） */
    focus(p, rate = 2.4) { aimAt.copy(p || home); glide = rate; },
    set(k, n = nNow) {
      kNow = k; nNow = n;
      hemi.intensity = L(L(base.hI, dusk.hI, k), NIGHT.hI, n); hemi.color.copy(base.hC).lerp(dusk.hC, k).lerp(NIGHT.hC, n); hemi.groundColor.copy(base.hG).lerp(dusk.hG, k).lerp(NIGHT.hG, n);
      sun.intensity = L(base.sI, dusk.sI, k) * (1 - n); sun.color.copy(base.sC).lerp(dusk.sC, k);
      sc.background.copy(base.bg).lerp(dusk.bg, k).lerp(NIGHT.bg, n); sc.fog.color.copy(base.fC).lerp(dusk.fC, k).lerp(NIGHT.bg, n);
      fog();
      if (desk) desk.color.copy(base.dC).lerp(dusk.dC, k);
      spot.intensity = 4.4 * k * (1 - n); fill.intensity = 0.55 * k * (1 - n); motes.material.opacity = 0.55 * k * (1 - n); stars.material.opacity = n;
      curtain.material.opacity = Math.min(1, n * 1.15); curtain.visible = n > 0.001;
    },
    /** 去地理世界的路上暗成夜空（n = 0 傍晚 … 1 夜空） */
    night(n) { api.set(kNow, n); },
    tick(dt, t) {
      curtain.position.copy(stage.camera.position);
      const off = Math.max(0, stage.rig.cur.dist * stage.user.cur.zoom - FOG_REF);          // 跟着镜头现在的远近（镜头在走时雾也慢慢跟上，不会一下子变）
      if (Math.abs(off - fogOff) > 0.005) { fogOff = off; fog(); }
      if (target.distanceToSquared(aimAt) > 1e-8) { target.lerp(aimAt, Math.min(1, dt * glide)); spot.target.position.copy(target); spot.position.copy(target).add(LIGHT); }
      if (kNow <= 0.001) return;
      seeds.forEach((m, i) => {
        const along = LIGHT.clone().multiplyScalar(m.t + Math.sin(t * 0.05 + m.ph) * 0.01);
        const p = target.clone().addScaledVector(side, m.u * 1.6 + Math.sin(t * 0.13 + m.ph) * 0.05).addScaledVector(upv, m.v * 0.9 + Math.cos(t * 0.11 + m.ph) * 0.05).add(along);
        mp.set([p.x, Math.max(0.03, p.y), p.z], i * 3);
      });
      motes.geometry.attributes.position.needsUpdate = true;
    },
    dispose() { api.set(0, 0); sc.remove(spot, spot.target, fill, fill.target, motes, stars, curtain); stars.geometry.dispose(); stars.material.dispose(); curtain.geometry.dispose(); curtain.material.dispose(); spot.map?.dispose(); spot.shadow.map?.dispose(); motes.geometry.dispose(); motes.material.map?.dispose(); motes.material.dispose(); },
  };
  api.set(1);
  return api;
}
/** 窗格图案：一扇书房的格子窗（外框 + 两列三行的窗棂），光从格子里透过来，影子边是虚的；右上角窗外有几簇树叶的影子；越往边上光越弱 */
function goboTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  const X0 = 120, X1 = 904, Y0 = 90, Y1 = 934, COLS = 2, ROWS = 3, BAR = 14, cw = (X1 - X0) / COLS, ch = (Y1 - Y0) / ROWS;
  g.filter = 'blur(16px)'; g.fillStyle = '#3a3630'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);          // 窗棂的影子不是全黑：天光从旁边漏进来一点
  g.fillStyle = '#fff3de';
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) g.fillRect(X0 + i * cw + BAR / 2, Y0 + j * ch + BAR / 2, cw - BAR, ch - BAR);
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.filter = 'blur(18px)'; g.fillStyle = 'rgba(0,0,0,0.55)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(X1 - 20 - r() * 280, Y0 - 20 + r() * 260, 16 + r() * 40, 9 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.filter = 'none';
  const gr = g.createRadialGradient(512, 512, 120, 512, 512, 600); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** 浮尘的小亮点 */
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 收走一棵物体树：几何体、材质、贴图都释放（描边的线材质是大家共用的，留着） */
function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) { if (m.isLineMaterial) continue; for (const t of [m.map, m.emissiveMap]) if (t && !t.userData.shared) t.dispose(); m.dispose(); }          // 共用的贴图（地球）不扔
  });
}

// 无教材图片时也能选书。纸签下的烫金线图与桌上的学科教具相呼应。
function deskJacket(b) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 540;
  const x = c.getContext('2d'), kai = '"Kaiti SC", "STKaiti", "KaiTi", serif';
  x.fillStyle = b.color; x.fillRect(0, 0, 384, 540);
  const shade = x.createLinearGradient(0, 0, 384, 540);
  shade.addColorStop(0, '#17212040'); shade.addColorStop(1, '#17212088');
  x.fillStyle = shade; x.fillRect(0, 0, 384, 540);
  x.fillStyle = '#161c233b'; x.fillRect(0, 0, 18, 540);
  x.strokeStyle = '#e2cc91'; x.lineWidth = 2; x.strokeRect(30, 18, 336, 504);
  x.fillStyle = '#f2e6c9'; x.fillRect(39, 27, 318, 234);
  x.strokeStyle = '#a48b58'; x.strokeRect(46, 34, 304, 220);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#675338'; x.font = '700 25px "Songti SC", "STSong", serif';
  x.fillText(b.publisher, 198, 65, 280);
  x.fillStyle = '#202927'; x.font = '700 102px ' + kai; x.fillText(b.subject, 198, 140, 280);
  x.font = '700 46px ' + kai; x.fillText(b.vol, 198, 219, 284);
  x.translate(198, 388);
  x.strokeStyle = '#f4dc9f'; x.beginPath(); x.arc(0, 0, 88, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 4; x.lineJoin = x.lineCap = 'round';
  const emblem = {
    物理: 'M0 -56 L-57 43 H57 Z M-72 12 L-25 -12 H25 L68 5 M25 -12 L65 18 M25 -12 L61 31',
    化学: 'M-23 -54 H23 M-15 -54 V-15 L-51 40 Q-57 51 -41 51 H41 Q57 51 51 40 L15 -15 V-54 M-31 10 Q-17 4 0 10 T31 10',
    地理: 'M0 -60 A60 60 0 1 1 0 60 A60 60 0 1 1 0 -60 M0 -60 C-39 -60 -39 60 0 60 C39 60 39 -60 0 -60 M-60 0 H60 M-51 -31 Q0 -13 51 -31 M-51 31 Q0 13 51 31',
    数学: 'M-43 -57 V43 H57 Z M-43 26 H-26 V43 M27 43 A30 30 0 0 1 36 22',
  }[b.subject];
  if (emblem) x.stroke(new Path2D(emblem));
  else { x.fillStyle = '#f4dc9f'; x.font = 'italic 80px Georgia, serif'; x.fillText('Aa', 0, 5); }
  return new THREE.CanvasTexture(c);
}

// 开发服务器和离线包仍按原有方式读本机资源。
const deskFiles = typeof __DESK_FILES__ === 'undefined' ? null : __DESK_FILES__;

// 始终保留一张可用的贴图。先读中图，摊开或缺中图时再读高清；离线版只读高清。
function deskBookFace(b, u, loader) {
  const tex = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const face = new THREE.MeshLambertMaterial({ map: tex(deskJacket(b)) });
  const base = getBook(b.id).base;
  let hasHi = false;
  function load(high) {
    const size = high ? 'hi' : 'mid';
    if (deskFiles && !deskFiles.covers.includes(b.id + '/' + size)) {
      if (high) u.coverHiReady = true;
      else u.hiCover();
      return;
    }
    loader.load(fileUrl(base + size + '/000.jpg'), t => {
      if (hasHi) { t.dispose(); return; } // 高清先到时，不让迟到的中图覆盖它
      face.map.dispose(); face.map = tex(t);
      if (high) hasHi = u.coverHiReady = true;
    }, undefined, () => {
      if (high) u.coverHiReady = true; // 没有原图，返回书桌也无需再等
      else u.hiCover();
    });
  }
  u.coverReady = true;
  u.hiCover = () => { if (!u.coverHi) { u.coverHi = true; load(true); } };
  if (OFFLINE) u.hiCover(); else load(false);
  return face;
}

/** 桌签：一张对折的卡片立在桌上，正面写着科目（楷体，字距拉开）、版本 · 几册 · 几张活页，顶上一道这一科的颜色 */
function tentCard(s, lean = 12) {
  const CW = 0.52, CH = 0.185, TILT = lean * D2R;          // 镜头高时桌签往后仰得多一些，正面朝着看的人
  const W = 1024, H = Math.round((W * CH) / CW), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // 宣纸：暖白底、细纤维、四边略深；一道细框；科目名用楷书，下面一道这一科颜色的细线，再一行小字
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#f6efdf'); bg.addColorStop(1, '#efe5cf'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  let seed = s.name.charCodeAt(0); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(150,120,80,${rnd() * 0.06})`; g.lineWidth = 0.6 + rnd(); const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, L = 8 + rnd() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(110,80,40,.13)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(90,60,35,.32)'; g.lineWidth = 2; g.strokeRect(14, 14, W - 28, H - 28);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // 科目名两字之间空一格；不空格的（四科合成那一摞的“语文·历史·音乐·美术”）放不下时缩小字号
  const title = s.spaced === false ? s.name : [...s.name].join(' ');
  g.fillStyle = '#231c16'; g.font = '700 140px "Kaiti SC", "STKaiti", "KaiTi", serif';
  const tw = g.measureText(title).width; if (tw > W - 90) g.font = `700 ${Math.floor((140 * (W - 90)) / tw)}px "Kaiti SC", "STKaiti", "KaiTi", serif`;
  g.fillText(title, W / 2, 168);
  g.globalAlpha = 0.85; g.fillStyle = s.color; g.fillRect(W / 2 - 44, 196, 88, 3); g.globalAlpha = 1;
  g.fillStyle = '#7d6b52'; g.font = '44px "Songti SC", "STSong", serif'; g.fillText(s.line ?? `${s.publisher} · ${s.books.length} 册 · ${s.leaves} 张活页`, W / 2, 262);
  g.fillStyle = s.color; g.globalAlpha = 0.8; g.font = '40px "Songti SC", "STSong", serif';          // 点一下会怎样（第一次来的人一看就知道），字小一点、淡一点
  g.fillText(s.hint ?? (s.name === '地理' ? '点一下 · 进入地理世界' : s.books.length > 1 ? '点一下 · 展开课本' : '点一下 · 打开课本'), W / 2, 322); g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const card = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 }));          // 立着的面太阳照得少：自己亮一点，字才清楚
  face.rotation.x = -TILT; face.position.set(0, (CH / 2) * Math.cos(TILT), (CH / 2) * Math.sin(TILT));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ color: 0xf3eee2 }));
  back.rotation.set(TILT, Math.PI, 0); back.position.set(0, (CH / 2) * Math.cos(TILT), -(CH / 2) * Math.sin(TILT));
  for (const m of [face, back]) { m.castShadow = true; m.receiveShadow = true; card.add(m); }
  // 桌签贴桌的那条边：正面下沿往前一小段桌面压暗，紧贴着最深、往前很快淡掉（接触阴影）。
  // 从高处看，背光的桌签和它投在前面的影子容易连成“一块牌子浮在影子上”，这一道暗边让它站稳。
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64;
  const sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(26,15,6,.78)'); gr.addColorStop(.18, 'rgba(26,15,6,.5)'); gr.addColorStop(.55, 'rgba(26,15,6,.16)'); gr.addColorStop(1, 'rgba(26,15,6,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 256, 64);
  const ends = sg.createLinearGradient(0, 0, 256, 0); ends.addColorStop(0, 'rgba(0,0,0,1)'); ends.addColorStop(.05, 'rgba(0,0,0,0)'); ends.addColorStop(.95, 'rgba(0,0,0,0)'); ends.addColorStop(1, 'rgba(0,0,0,1)');
  sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = ends; sg.fillRect(0, 0, 256, 64);
  const foot = CH * Math.sin(TILT);          // 正面下沿离折线有多远（往前）
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(CW * 1.03, 0.05), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, 0.0012, foot + 0.025 - 0.004); contact.renderOrder = 1; contact.userData.noFrame = true; card.add(contact);
  card.userData.face = face;
  return card;
}

// ================= 每一科的那件东西（底面落在 y = 0；userData.tick(dt, hot, time)：hot = 0 平时，1 指着它） =================

/**
 * 英语：三块写着字母的木头积木——B、C 并排，A 摞在上面。说到英语，谁都先想到 ABC，就像说到地理先想到地球仪。
 * 前后两面写大写、左右两面写小写；指着它：上面的 A 跳起来、转四分之一圈落回去（A 和 a 轮着朝前），下面两块跟着一颤。
 */
function abcThing() {
  const g = new THREE.Group(), all = new THREE.Group(); g.add(all); all.rotation.y = -0.18;
  const S = 0.075, H = S / 2;          // 一块积木的边长（三块摞起来跟旁边的地球仪差不多高）
  const INK = { A: '#8b2c2a', B: '#25406a', C: '#2e5b3b' };          // 老式字母积木的三种字色：暗红、藏青、墨绿
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;          // 木纹每次画得一样
  const TEX = new Map();
  const face = (ch, ink) => {
    const key = ch + ink; if (TEX.has(key)) return TEX.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, '#efdcb4'); bg.addColorStop(1, '#e2c592'); x.fillStyle = bg; x.fillRect(0, 0, 256, 256);          // 浅色木头
    for (let i = 0; i < 16; i++) { const y0 = rnd() * 256; x.strokeStyle = `rgba(140, 95, 45, ${0.05 + rnd() * 0.07})`; x.lineWidth = 1 + rnd() * 2.5; x.beginPath(); x.moveTo(-10, y0); x.bezierCurveTo(80, y0 + (rnd() - 0.5) * 14, 170, y0 + (rnd() - 0.5) * 14, 266, y0 + (rnd() - 0.5) * 10); x.stroke(); }          // 木纹
    x.strokeStyle = ink; x.globalAlpha = 0.85; x.lineWidth = 6; x.strokeRect(22, 22, 212, 212); x.globalAlpha = 1;          // 一圈细框
    if (ch) { x.fillStyle = ink; x.font = `600 ${ch === ch.toUpperCase() ? 168 : 182}px Georgia, "Times New Roman", serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(ch); x.fillText(ch, 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(key, t); return t;
  };
  const geo = new RoundedBoxGeometry(S, S, S, 3, S * 0.09);
  const block = (up, low, ink) => {
    const M = (ch) => new THREE.MeshStandardMaterial({ map: face(ch, ink), roughness: 0.62 }), plain = M('');
    const m = new THREE.Mesh(geo, [M(low), M(low), plain, plain, M(up), M(up)]);          // +x −x +y −y +z −z
    m.castShadow = m.receiveShadow = true; all.add(m); return m;
  };
  const B = block('B', 'b', INK.B), C = block('C', 'c', INK.C), A = block('A', 'a', INK.A);
  B.position.set(-S * 0.56, H, 0.004); B.rotation.y = 0.07;
  C.position.set(S * 0.56, H, -0.008); C.rotation.y = -0.12;
  const AY = S + H; A.position.set(-0.002, AY, -0.002); A.rotation.y = 0.16;
  const ease = (t) => t * t * (3 - 2 * t);
  let hop = -1, land = -1, from = 0, was = false;
  g.userData.tick = (dt, hot) => {
    const on = hot > 0.5;
    if (on && !was && hop < 0 && land < 0) { hop = 0; from = A.rotation.y; }          // 刚指上：A 跳一下
    was = on;
    if (hop >= 0) {
      hop += dt / 0.6; const p = Math.min(1, hop);
      A.position.y = AY + Math.sin(Math.PI * p) * S * 0.85; A.rotation.y = from - (Math.PI / 2) * ease(p);
      if (p >= 1) { hop = -1; land = 0; }
    }
    if (land >= 0) {          // 落下来：下面两块一颤
      land += dt; const k = land > 0.6 ? 0 : Math.exp(-land * 9) * Math.sin(land * 34) * 0.05;
      for (const m of [B, C]) { m.scale.y = 1 - k; m.position.y = H * (1 - k); }
      A.position.y = AY - S * k;
      if (land > 0.6) land = -1;
    }
  };
  return g;
}

function compassThing() {
  const group = new THREE.Group(), compass = new THREE.Group(); group.add(compass);
  const finish = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const brass = finish(0xd5a458, 0.60, 0.36), steel = finish(0xc4d0d4, 0.64, 0.32), enamel = finish(0x194e52, 0.18, 0.4);
  const pin = finish(0x483d33, 0.42, 0.48), axis = new THREE.Vector3(0, 1, 0);
  const rod = (parent, start, end, base, tip, material, facets = 16) => {
    const from = new THREE.Vector3(...start), to = new THREE.Vector3(...end), direction = to.clone().sub(from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(tip, base, direction.length(), facets), material);
    mesh.position.copy(from).lerp(to, 0.5); mesh.quaternion.setFromUnitVectors(axis, direction.normalize());
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  };
  compass.position.set(-0.025, 0, -0.10); compass.rotation.y = -0.34;
  const leg = sign => {
    const joint = new THREE.Group(); compass.add(joint); joint.rotation.y = sign * 0.38;
    rod(joint, [0,0.026,0], [0,0.019,0.196], 0.014, 0.012, brass, 6);
    rod(joint, [0,0.019,0.19], [0,0.012,0.258], 0.013, 0.009, sign > 0 ? enamel : steel);
    rod(joint, [0,0.012,0.255], [0,0.002,0.30], 0.009, 0.0009, sign > 0 ? pin : steel);
    return joint;
  };
  leg(-1); const pencil = leg(1);
  rod(compass, [0,0.026,-0.069], [0,0.026,0], 0.012, 0.013, enamel);
  for (const depth of [-0.056,-0.044,-0.032]) rod(compass, [0,0.026,depth], [0,0.026,depth+0.003], 0.013, 0.013, brass);
  rod(compass, [0,0,0], [0,0.048,0], 0.029, 0.029, brass, 32);
  rod(compass, [0,0.048,0], [0,0.051,0], 0.019, 0.017, enamel, 32);
  rod(compass, [0,0.051,0], [0,0.056,0], 0.007, 0.006, steel);
  group.userData.tick = (_dt, hot) => { pencil.rotation.y = 0.38 + hot * 0.16; };
  return group;
}

/**
 * 物理：一块玻璃三棱镜立在纸上，一束白光从后面斜着照过来，从另一边出来散开成彩虹，落在纸上、桌上。
 * 光路按折射定律在桌面这个平面里算（进、出两个面各折射一次）；色散夸大了十几倍，颜色才分得开——红光偏折最少、紫光最多，顺序和真的一样。
 * 指着它：三棱镜来回转几度，彩虹跟着摆（入射角变了，偏折也变了）。
 */
function prismThing() {
  const g = new THREE.Group(), s = 0.17, hh = (s * Math.sqrt(3)) / 2, L = 0.11;
  const P = [[-s / 2, hh / 3], [s / 2, hh / 3], [0, (-2 * hh) / 3]];          // 三角形的三个角（x, z），中心在原点：底边在前、顶角朝后——光往底边那边偏，彩虹落到前面空着的桌面上
  const shape = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);          // 立起来：y 从 0 到 L
  const body = new THREE.Group(); g.add(body);
  const prism = inked(new THREE.Mesh(geo, glass2({ tint: 0xeef6ff, base: 0.07, rim: 0.5, band: 0.6 })), { width: 1.1, color: 0x5d7f95, opacity: 0.85 });
  prism.renderOrder = 9; prism.castShadow = false; body.add(prism);

  // 三条边：外法线朝外
  const edges = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => {
    const A = P[a], B = P[b], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, tx = B[0] - A[0], tz = B[1] - A[1], l = Math.hypot(tx, tz);
    let nx = tz / l, nz = -tx / l; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    return { A, B, n: [nx, nz] };
  });
  const refract = (d, n, eta) => { const ci = -(d[0] * n[0] + d[1] * n[1]), k = 1 - eta * eta * (1 - ci * ci); if (k < 0) return null; const f = eta * ci - Math.sqrt(k); return [eta * d[0] + f * n[0], eta * d[1] + f * n[1]]; };
  const hitEdge = (o, d, skip) => {
    let best = null;
    edges.forEach((e, i) => {
      if (i === skip) return;
      const ex = e.B[0] - e.A[0], ez = e.B[1] - e.A[1], den = d[0] * ez - d[1] * ex; if (Math.abs(den) < 1e-9) return;
      const t = ((e.A[0] - o[0]) * ez - (e.A[1] - o[1]) * ex) / den, u = ((e.A[0] - o[0]) * d[1] - (e.A[1] - o[1]) * d[0]) / den;
      if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, i, p: [o[0] + d[0] * t, o[1] + d[1] * t] };
    });
    return best;
  };
  const nOf = (nm) => 1.5 + (12000 / (nm * nm)) * 3.2;          // 柯西公式，色散夸大到真的玻璃的十几倍（红紫两端差 20° 左右，真的冕牌玻璃只差一两度）
  // 一条光（三棱镜自己的坐标）：从左侧面上的 at（0…1）进去，方向角 a；返回进点、出点、出射方向
  const LEFT = 2;          // 边 2→0：左侧面
  const one = (a, nm, at) => {
    const e = edges[LEFT], p = [e.A[0] + (e.B[0] - e.A[0]) * at, e.A[1] + (e.B[1] - e.A[1]) * at], d = [Math.cos(a), Math.sin(a)];
    const di = refract(d, e.n, 1 / nOf(nm)); if (!di) return null;
    const hit = hitEdge(p, di, LEFT); if (!hit) return null;
    const ni = edges[hit.i].n, dout = refract(di, [-ni[0], -ni[1]], nOf(nm)); if (!dout) return null;
    return { p, q: hit.p, d: dout };
  };
  // 七种色光的分界（纳米）和颜色：红 橙 黄 绿 蓝 靛 紫
  const BOUND = [700, 645, 595, 555, 505, 462, 427, 400];
  const COLS = ['#e8352e', '#f28a1e', '#f2cf26', '#3fb54a', '#2f8fdc', '#3d4fc4', '#8a3fd0'].map((c) => new THREE.Color(c));
  const PSI = 74 * D2R, A_IN = 52 * D2R, LEN_IN = 0.62, LEN_OUT = 0.5, BEAM = 0.04;          // 三棱镜转了多少、白光从哪个方向来（从左后方斜着照过来，擦过那摞书后面）、光带多长多宽

  // 光带：几块平铺在桌面上的四边形（白光一块、白光外面一圈淡淡的光晕、玻璃里一块、七种色光各一块），沿长度方向淡入淡出
  const NQ = 10, pos = new Float32Array(NQ * 12), uv = new Float32Array(NQ * 8), col = new Float32Array(NQ * 12), alp = new Float32Array(NQ * 4);
  const geoR = new THREE.BufferGeometry(), index = [];
  for (let qd = 0; qd < NQ; qd++) { const o = qd * 4; index.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  geoR.setIndex(index);
  geoR.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geoR.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geoR.setAttribute('color', new THREE.BufferAttribute(col, 3)); geoR.setAttribute('alpha', new THREE.BufferAttribute(alp, 1));
  const matR = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0.7 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 color; attribute float alpha; varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ vC = color; vA = alpha; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uK; varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ float side = smoothstep(0.0, 0.35, min(vUv.y, 1.0 - vUv.y) * 2.0); gl_FragColor = vec4(vC, vA * side * uK); }',
  });
  const rays = new THREE.Mesh(geoR, matR); rays.renderOrder = 4; rays.raycast = () => {}; rays.frustumCulled = false; g.add(rays);
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];          // 桌面上转 a（从 +x 转向 +z）
  const quad = (qd, pts, c, a, vs) => {
    pts.forEach((p, i) => { pos.set([p[0], 0.0022, p[1]], qd * 12 + i * 3); col.set([c.r, c.g, c.b], qd * 12 + i * 3); alp[qd * 4 + i] = a[i]; uv.set([i === 1 || i === 2 ? 1 : 0, vs[i]], qd * 8 + i * 2); });
  };
  const WHITE = new THREE.Color(1, 0.99, 0.94);
  const lay = (psi) => {
    body.rotation.y = -psi;          // three 的 rotation.y 是从 +z 转向 +x，和上面 rot 的方向相反
    const a = A_IN - psi, half = BEAM / 2 / s;          // 光进来的方向（三棱镜自己的坐标）；光束宽度换算成左侧面上的一段
    const W = (pt) => rot(pt, psi), back = (p, d, l) => [p[0] - d[0] * l, p[1] - d[1] * l], fwd = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
    const din = [Math.cos(a), Math.sin(a)];
    const e0 = one(a, 555, 0.5 - half), e1 = one(a, 555, 0.5 + half);
    if (!e0 || !e1) return;
    quad(0, [W(back(e0.p, din, LEN_IN)), W(back(e1.p, din, LEN_IN)), W(e1.p), W(e0.p)], WHITE, [0, 0, 0.95, 0.95], [0, 1, 1, 0]);          // 白光：从后面淡进来
    const g0 = one(a, 555, 0.5 - half * 2.6), g1 = one(a, 555, 0.5 + half * 2.6);
    if (g0 && g1) quad(9, [W(back(g0.p, din, LEN_IN)), W(back(g1.p, din, LEN_IN)), W(g1.p), W(g0.p)], WHITE, [0, 0, 0.3, 0.3], [0, 1, 1, 0]);          // 光晕
    const r0 = one(a, BOUND[0], 0.5), r7 = one(a, BOUND[7], 0.5);
    if (r0 && r7) quad(1, [W(e0.p), W(e1.p), W(r7.q), W(r0.q)], WHITE, [0.55, 0.55, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]);          // 玻璃里那一段
    for (let i = 0; i < 7; i++) {
      const A = one(a, BOUND[i], 0.5), B = one(a, BOUND[i + 1], 0.5); if (!A || !B) continue;
      quad(2 + i, [W(A.q), W(B.q), W(fwd(B.q, B.d, LEN_OUT)), W(fwd(A.q, A.d, LEN_OUT))], COLS[i], [1, 1, 0, 0], [i === 0 ? 0 : 0.5, i === 6 ? 1 : 0.5, i === 6 ? 1 : 0.5, i === 0 ? 0 : 0.5]);
    }
    geoR.attributes.position.needsUpdate = geoR.attributes.color.needsUpdate = geoR.attributes.alpha.needsUpdate = geoR.attributes.uv.needsUpdate = true;
  };
  lay(PSI);
  let wob = 0;
  g.userData.tick = (dt, hot, t) => {
    matR.uniforms.uK.value = 0.62 + 0.38 * Math.min(1, hot);
    const w = Math.min(1, hot) * Math.sin(t * 1.6) * 4 * D2R;
    if (Math.abs(w - wob) > 1e-4) { wob = w; lay(PSI + w); }
  };
  g.userData.body = body;          // 取景只框三棱镜本身（光带淡进淡出，不用框进去）
  return g;
}

/** 化学：一只锥形瓶，瓶里是蓝色的硫酸铜溶液。指着它：瓶子轻轻画圈（振荡），液面跟着晃 */
function flaskThing() {
  const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(); g.add(all); all.add(body); all.scale.setScalar(1.2);          // 比 100 毫升的瓶子大一号，和地球仪、三棱镜看起来一样有分量
  const prof = [[0, 0.0015], [0.064, 0.0015], [0.07, 0.006], [0.0705, 0.013], [0.027, 0.124], [0.019, 0.137], [0.019, 0.181], [0.0225, 0.184], [0.0225, 0.189], [0.017, 0.189]];
  const glass = glassEdge(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), glass2({ tint: 0xeaf6fb })), 0.0008);
  glass.renderOrder = 9; body.add(glass);
  const LV = 0.062, rAt = (y) => 0.0705 - (y - 0.013) * (0.0435 / 0.111) - 0.0018;          // 液面高度；瓶壁里面在这个高度的半径
  const lprof = [[0, 0.004], [0.0625, 0.004], [0.0675, 0.012], [rAt(LV), LV]];
  const liqM = water2({ color: 0x2a8de0, base: 0.6, rim: 0.3 });
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(lprof.map(([r, y]) => new THREE.Vector2(r, y)), 64), liqM); liquid.renderOrder = 8; body.add(liquid);
  const surf = new THREE.Mesh(new THREE.CircleGeometry(rAt(LV), 48), water2({ color: 0x4aa2ea, base: 0.7, rim: 0.2 })); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 8.5;
  const surfG = new THREE.Group(); surfG.position.y = LV; surfG.add(surf); all.add(surfG);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.075, 40), new THREE.MeshBasicMaterial({ color: 0x1e5f9c, transparent: true, opacity: 0.12, depthWrite: false }));          // 蓝色溶液透过来的一点淡蓝的影子
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.012, 0.0008, 0.01); all.add(shadow);
  let ph = 0, amp = 0;
  g.userData.tick = (dt, hot) => {
    amp += (Math.min(1, hot) - amp) * Math.min(1, dt * 4); ph += dt * 6.5;
    const ax = new THREE.Vector3(Math.cos(ph), 0, Math.sin(ph));
    body.quaternion.setFromAxisAngle(ax, amp * 0.05);          // 瓶子绕一个小圈
    surfG.position.y = LV + amp * 0.002;
    surfG.quaternion.setFromAxisAngle(ax, -amp * 0.09);          // 液面落后半拍，往反方向斜
  };
  return g;
}

/**
 * 地理：一个复古的桌面地球仪——胡桃木底座、黄铜子午圈；球面就是地理世界那颗地球（同一张地形图），按此刻真实的太阳分出昼夜，夜里那一半亮着城市灯光
 * （NASA 2016 年合成，同地理世界）。在桌上：一半是窗光照出来的样子，一半是它自己的昼夜（nowK）；飞去地理世界时全按此刻的昼夜亮起来，外面一圈淡蓝的大气。
 * 指着它慢慢转。userData：ball（连地轴倾斜的那一层，飞走时整个拿走）、R、bake()、glow(k)、tick。
 */
function deskGlobe() {
  const g = new THREE.Group(), R = 0.088, EPS = 23.5 * D2R, HC = 0.152, RM = R * 1.13;
  const AXIS = new THREE.Vector3(Math.sin(EPS), Math.cos(EPS), 0), C0 = new THREE.Vector3(0, HC, 0), TILT = new THREE.Quaternion().setFromUnitVectors(Y, AXIS);
  const { day, night } = earthMaps();          // 和地理世界的地球同一份贴图：接过去时不用再下、再传显卡
  const sub = subsolar(new Date());
  const U = { sunL: { value: new THREE.Vector3(...ll2v(sub.lat, sub.lon)) }, nightMap: { value: night }, nowK: { value: 0.55 } };
  const ballMat = new THREE.MeshStandardMaterial({ map: day, roughness: 0.5, metalness: 0, transparent: true });          // 透明那一队里画：排在夜色的幕后面
  ballMat.fog = false;          // 暗成夜空时桌子没进雾里，这颗球不能跟着没进去
  ballMat.onBeforeCompile = (sh) => {          // 昼夜、城市灯光、晨昏线一道暖光：和地理世界的地球同一个算法（球自己的坐标里算，跟着球转）
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvObjN = objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjN; uniform vec3 sunL; uniform sampler2D nightMap; uniform float nowK;').replace('#include <opaque_fragment>', `{
      float d = dot(normalize(vObjN), normalize(sunL)), dayK = smoothstep(-0.08, 0.22, d);
      vec3 dayC = diffuseColor.rgb * (0.06 + 1.1 * max(d, 0.0));
      vec3 nightC = diffuseColor.rgb * vec3(0.03, 0.04, 0.07) + texture2D(nightMap, vMapUv).rgb * vec3(1.0, 0.78, 0.48) * 1.6;
      vec3 nowC = mix(nightC, dayC, dayK) + diffuseColor.rgb * vec3(0.9, 0.38, 0.15) * 0.18 * exp(-pow(d / 0.09, 2.0));
      outgoingLight = mix(outgoingLight, nowC, nowK);
    }
    #include <opaque_fragment>`);
  };
  ballMat.customProgramCacheKey = () => 'deskglobe';
  const brass = new THREE.MeshStandardMaterial({ color: 0xc69a4c, metalness: 0.55, roughness: 0.34, emissive: 0x3a2a10, emissiveIntensity: 0.25 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5b3a25, roughness: 0.48, metalness: 0 });
  // 底座：车出来的胡桃木，顶上一截铜柱托着子午圈
  const prof = [[0, 0], [0.047, 0], [0.05, 0.004], [0.046, 0.011], [0.032, 0.017], [0.018, 0.026], [0.012, 0.038], [0.0135, 0.042], [0, 0.042]].map(([r, y]) => new THREE.Vector2(r, y));
  const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), walnut); base.castShadow = base.receiveShadow = true; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, HC - RM - 0.042 + 0.002, 16), brass); stem.position.y = 0.042 + (HC - RM - 0.042) / 2; stem.castShadow = true; g.add(stem);
  // 子午圈：一整圈黄铜，在地轴所在的那个竖直面里；两极各一根铜钉穿进球里
  const tilt = new THREE.Group(); tilt.position.copy(C0); tilt.quaternion.copy(TILT); g.add(tilt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RM, 0.0028, 12, 120), brass); ring.castShadow = true; g.add(ring); ring.position.copy(C0); ring.quaternion.copy(TILT);
  for (const sg of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, RM - R + 0.004, 10), brass); pin.position.copy(C0).addScaledVector(AXIS, sg * (R + (RM - R) / 2)); pin.quaternion.copy(TILT); g.add(pin); }
  const spin = new THREE.Group(); tilt.add(spin);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), ballMat); ball.castShadow = true; ball.receiveShadow = true; ball.renderOrder = 60; spin.add(ball);
  // 大气：背面一层往外晕的淡蓝（飞起来才亮）
  const haloM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.36, 0.58, 0.95), pow(r, 2.6) * 0.75 * k); }' });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 64, 40), haloM); halo.raycast = () => {}; halo.renderOrder = 61; tilt.add(halo);
  g.rotation.y = -0.85;          // 斜着摆：从镜头看过去，子午圈是一道斜着的弧，不是绕着球的一圈
  spin.rotation.y = (-90 - 110) * D2R + 0.85;          // 桌上：亚洲这一面朝着屋里
  Object.assign(g.userData, {
    ball: tilt, R, slot: { p: C0.clone(), q: TILT.clone() },          // 球在铜圈里的位置、朝向（底座自己的坐标）：从地理世界回来时落回这里
    bake() { tilt.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Y, spin.rotation.y)); spin.rotation.y = 0; },          // 球自己转过的并进外面那一层
    glow(k) { U.nowK.value = 0.55 + 0.45 * k; haloM.uniforms.k.value = k; },
    tick(dt, hot) { spin.rotation.y += dt * (0.05 + hot * 0.7); },
  });
  return g;
}

/** 下一张还没做的活页：上次那本书里、上次那张之后的第一张；没有就从第一本书开始。 */
function nextLesson(books, last) {
  const ids = books.map((b) => b.id);
  const order = last && ids.includes(last.book) ? [last.book, ...ids.filter((id) => id !== last.book)] : ids;
  for (const bid of order) {
    const c = getBook(bid);
    const spots = [...new Map(c.spots.map((s) => [s.lesson, s])).values()].sort((a, b) => a.page - b.page);
    const after = last && last.book === bid ? spots.filter((s) => s.page >= last.page && s.lesson !== last.lesson) : spots;
    const s = after.find((x) => !stamps.has(x.lesson)) || spots.find((x) => !stamps.has(x.lesson));
    if (s) {
      const L = c.lessons[s.lesson];
      return { href: `${bookHref(bid)}#live=${s.lesson}`, title: L.title, where: `${c.full} · ${L.fig} · ${L.sec}` };
    }
  }
  return null;
}

/** 搜索：所有书的章、节标题 + 所有活页 */
function searchBox(books, manifests) {
  const entries = [];
  for (const b of books) {
    const c = getBook(b.id), man = manifests[b.id];
    for (const ch of man.chapters) {
      if (ch.page != null) entries.push({ kind: '章', title: ch.title, where: b.full, href: `${bookHref(b.id)}#p=${ch.page}` });
      for (const s of ch.sections) if (s.page != null) entries.push({ kind: '节', title: s.title.replace(/^第.节\s*/, ''), where: `${b.full} · ${ch.title}`, href: `${bookHref(b.id)}#p=${s.page}` });
    }
    for (const [id, L] of Object.entries(c.lessons)) entries.push({ kind: '活页', title: L.title, where: `${b.full} · ${L.fig} · ${L.sec}`, cap: L.cap || '', href: `${bookHref(b.id)}#live=${id}`, done: stamps.has(id) });          // cap：课本图题，搜得到但不显示
  }
  if (__HAS_SHANHE__) {
    entries.push({kind:'长卷', title:'山河人间', where:'语文 · 历史 · 音乐 · 美术', href:humanitiesHref()});
    for (const s of humanitiesSubjects) {
      entries.push({kind:'学科',title:s,where:'山河人间 · 全卷关系',href:humanitiesHref(s)});
      for (const b of humanitiesBooks(s)) entries.push({kind:'课本',title:s+' '+b.title,
        where:b.edition+' · '+b.stage+' · '+(b.made ? '入卷 '+b.made+' 课' : '查看目录'), href:humanitiesHref(s,b.key)});
    }
  }
  const input = h('input', { type: 'search', placeholder: '搜一节课或一张活页，比如“凸透镜”“电解水”' });
  const list = h('div', { class: 'search-list', hidden: true });
  input.addEventListener('input', () => {
    const q = input.value.trim();
    list.innerHTML = '';
    if (!q) { list.hidden = true; return; }
    const hits = entries.filter((e) => e.title.replace(/\s/g,'').includes(q.replace(/\s/g,'')) || e.where.includes(q) || e.cap?.includes(q)).sort((a, b) => (a.kind === '活页' ? -1 : 0) - (b.kind === '活页' ? -1 : 0)).slice(0, 10);
    for (const e of hits) list.append(h('a', { href: e.href, class: 'search-item' }, h('i', { class: `k k-${e.kind}` }, e.kind), h('b', {}, e.title), h('span', {}, e.where)));
    if (!hits.length) list.append(h('div', { class: 'search-empty' }, '没有找到。试试换个词。'));
    list.hidden = false;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') list.querySelector('a')?.click(); });
  return h('div', { class: 'home-search' }, input, list);
}

/** 活页总览：按科目、按书、按章节排的活页卡片，缩略图截取课本上的原图 */
function openOverview(books, manifests, subjects, pagesOk) {
  const body = h('div', { class: 'ov-body' });
  // 先选科目，再选册：上一行五科，下一行是这一科的各册（初中、高中分开）。选中的字变深，下面一道这一科颜色的细线。
  const subjRow = h('div', { class: 'ov-subjects', role: 'group', 'aria-label': '科目' });
  const volRow = h('div', { class: 'ov-volumes', role: 'group', 'aria-label': '册次' });
  const stage = (b) => (/年级/.test(b.vol) ? '初中' : '高中');
  const show = (bid) => {
    body.innerHTML = '';
    body.scrollTop = 0;
    volRow.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === bid)));
    const c = getBook(bid), man = manifests[bid];
    const seen = new Set();
    for (const ch of man.chapters) {
      const end = man.chapters[man.chapters.indexOf(ch) + 1]?.page ?? man.pageCount;
      const spots = c.spots.filter((s) => s.page >= (ch.page ?? 0) && s.page < end && !seen.has(s.lesson) && seen.add(s.lesson));
      if (!spots.length) continue;
      body.append(h('h3', {}, ch.title));
      body.append(h('div', { class: 'ov-grid' }, spots.map((s) => {
        const L = c.lessons[s.lesson], [x0, y0, x1, y1] = s.bbox, PW = man.pageSize[0], PH = man.pageSize[1];
        const thumb = h('div', { class: pagesOk[bid] ? 'ov-thumb' : 'ov-thumb nopage' }, pagesOk[bid] ? null : L.fig);
        if (pagesOk[bid]) Object.assign(thumb.style, {
          backgroundImage: `url(${c.base}hi/${String(s.page).padStart(3, '0')}.jpg)`,
          backgroundSize: `${(PW / (x1 - x0)) * 100}% auto`,
          backgroundPosition: `${(x0 / (PW - (x1 - x0))) * 100}% ${(y0 / (PH - (y1 - y0))) * 100}%`,
          aspectRatio: `${x1 - x0} / ${y1 - y0}`,
        });
        return h('a', { class: 'ov-card', href: `${bookHref(bid)}#live=${s.lesson}` }, thumb,
          h('b', {}, L.title), h('span', {}, `${L.fig} · 第 ${s.page - man.pageOffset} 页`), stamps.has(s.lesson) ? h('i', { class: 'ov-done' }, '已做') : null);
      })));
    }
  };
  const pick = (s, bid) => {
    subjRow.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.s === s.name)));
    volRow.style.setProperty('--c', s.color);
    pub.textContent = s.publisher;
    volRow.replaceChildren(...[...new Set(s.books.map(stage))].map((g) => h('div', { class: 'ov-line' }, h('span', { class: 'ov-stage' }, g),
      ...s.books.filter((x) => stage(x) === g).map((b) => h('button', { type: 'button', 'data-id': b.id, onclick: () => show(b.id) }, b.vol)))));
    show(bid || s.books[0].id);
  };
  for (const s of subjects) subjRow.append(h('button', { type: 'button', 'data-s': s.name, style: `--c:${s.color}`, onclick: () => pick(s) }, s.name));
  const pub = h('span', { class: 'ov-pub' }); subjRow.append(pub);          // 版本写在科目一行的末尾，小字
  const sheet = h('div', { id: 'overview' },
    h('div', { class: 'ov-paper' },
      h('div', { class: 'ov-head' }, h('h2', {}, '活页总览'), h('button', { class: 'ov-close', onclick: () => sheet.remove() }, '合上')),
      h('nav', { class: 'ov-filter' }, subjRow, volRow),
      body));
  const close = (e) => { if (e.key === 'Escape') { sheet.remove(); removeEventListener('keydown', close); } };
  addEventListener('keydown', close);
  document.body.append(sheet);
  pick(subjects[0]);
}

// 宽屏排成一行，手机把作者与项目链接分成两行。
function homeLine(contacts, tools) {
  const sep = () => h('i', { class: 'home-sep', 'aria-hidden': 'true' }, '·');
  const row = (items) => h('div', { class: 'home-link-row' }, ...items.filter(Boolean).flatMap((item, i) => i ? [sep(), item] : [item]));
  return h('nav', { class: 'home-line', 'aria-label': '作者与项目' }, row(contacts), sep(), row(tools));
}

// 交流群：和公众号小签一样，电脑上悬停、手机上点一下弹出。书桌上的一张便条，直接放群二维码（public/group/，7 天过期，每周换），扫了由德里克通过。
// 群二维码没有、过期或加载不出来，以及离线版：换成个人微信。这时要说清怎么备注，所以正面写话，翻过来才是二维码。
// 两种二维码都不进仓库，只在发布目录；个人微信那张也没有（其他学科的工作目录）就不显示入口
function groupCard() {
  const file = typeof __GROUP_QR__ === 'undefined' ? '' : __GROUP_QR__;
  const hello = () => [h('i', { class: 'tape' }), h('p', { class: 'group-hi' }, '你好，我是德里克。'),
    h('p', {}, '最近建了一个 AI 教育交流群，', h('br', {}), '欢迎老师和关心孩子学习的你。')];
  const note = h('div', { class: 'group-note' });
  const byFriend = () => note.replaceChildren(
    h('div', { class: 'face front' }, ...hello(),
      h('p', {}, '加我微信时，简单', h('b', {}, '介绍下自己'), '，', h('br', {}), '再说说', h('b', {}, '想进群交流的内容'), '，', h('br', {}), '不然消息一多，我容易漏掉。', h('br', {}), '看到后，我邀请你进群。'),
      h('button', { class: 'group-turn', type: 'button', onclick: (e) => { e.stopPropagation(); toggle(true); note.classList.add('turned'); } }, '翻过来，加我微信')),
    h('div', { class: 'face back' }, h('img', { src: fileUrl('/brand/wechat-qr.png'), width: 132, height: 132, alt: '德里克的微信二维码', onerror: gone }),
      h('p', {}, '“我是教初中物理的，', h('br', {}), '在用 AI 制作课件，想进群聊聊”'),
      h('p', {}, '“我是初二家长，', h('br', {}), '想进群交流怎么用 AI 辅导孩子”')));
  const gone = () => { if (card.previousSibling?.classList?.contains('home-sep')) card.previousSibling.remove(); card.remove(); };
  const card = h('div', { class: 'home-author home-group' },
    h('div', { class: 'author-qr', role: 'dialog', 'aria-label': '交流群' }, note),
    h('button', { class: 'home-link', 'aria-expanded': 'false', onclick: (e) => { e.stopPropagation(); toggle(); } }, '交流群'));
  const toggle = (open = !card.classList.contains('open')) => {
    card.classList.toggle('open', open); if (!open) note.classList.remove('turned');
    card.querySelector('.home-link').setAttribute('aria-expanded', String(open));
  };
  addEventListener('pointerdown', (e) => { if (!card.contains(e.target)) toggle(false); });
  if (file && Date.now() < Date.parse(file.slice(0, 10) + 'T00:00:00+08:00')) note.append(h('div', { class: 'face front' }, ...hello(),
    h('img', { src: '/group/' + file, width: 144, height: 144, alt: 'AI 教育交流群的微信二维码', onerror: byFriend }),
    h('p', { class: 'group-ask' }, '申请时希望可以简单', h('b', {}, '介绍下自己'), h('br', {}), '和', h('b', {}, '想进群交流的内容'), '。')));
  else byFriend();
  return card;
}

function authorCard() {
  const card = h('div', { class: 'home-author' },
    h('div', { class: 'author-qr', role: 'dialog', 'aria-label': '公众号二维码' },
      h('img', { src: fileUrl('/brand/gzh-qr.jpg'), width: 132, height: 132, alt: '德里克的 AI 教学实验室 公众号二维码' }),
      h('p', {}, '分享新活页和 AI 教学实践，一起探索未来教育。'),
      h('small', {}, '微信扫一扫，或在微信里长按识别')),
    h('button', { class: 'author-chip', 'aria-expanded': 'false', onclick: (e) => { e.stopPropagation(); toggle(); } },
      h('img', { src: fileUrl('/brand/gzh-avatar.jpg'), width: 30, height: 30, alt: '' }),
      h('span', {}, h('b', {}, '德里克的 AI 教学实验室'), h('small', {}, '用 AI 做真实的教学实践，一起探索未来教育'))));
  const toggle = (open = !card.classList.contains('open')) => {
    card.classList.toggle('open', open);
    card.querySelector('.author-chip').setAttribute('aria-expanded', String(open));
  };
  addEventListener('pointerdown', (e) => { if (!card.contains(e.target)) toggle(false); });
  return card;
}
