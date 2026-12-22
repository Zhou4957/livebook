import * as THREE from 'three';
import { humanStack, humanBundle, closedScroll, realVolume } from './humanitiesProps.js';
import { humanitiesSubjects, humanitiesBooks, humanitiesHref } from './humanitiesRoute.js';
import { h } from '../ui/Panel.js';
import './humanitiesDesk.css';

// 理科五科在左，照原来的样子前后交错；人文四科在右，围成一道缓弧，卷着的《山河人间》横在弧口前面。
// 竖屏时理科在上两排，人文的弧在下面，画卷在最下面。镜头抬高，往下看。
export function deskArrangement(width, height) {
  const narrow = width / height < 1.17;
  // 手机竖着拿：理科五摞照原来竖屏的样子摆（间距、旁边的器物都不变），放在近处、画面中间；
  // 人文在后面一行：左边四科合成的一摞，右边横着打开的手卷，天杆在最右。不让人文压在最前面、把理科挤到顶上。
  const phone = width / height < 0.75;
  const L = phone ? {
    places: { 物理:[-1.0,-2.85,.08], 化学:[.02,-3.0,0], 地理:[1.04,-2.85,-.08], 数学:[-.56,-1.85,.06], 英语:[.6,-1.85,-.06] },
    // 后一行居中：左边四本书摊成扇形，右边画卷摊开一半（像这几本书旁边的“那件东西”），整行和理科中线对齐。
    // 四摞单独的书收起来，位置记在扇形那一组上。
    human: Array(4).fill([-.53,-4.3,0]),
    bundle: [-.53,-4.3,0],
    roll: [.95,-4.2,-Math.PI/2,1],          // 画卷的前后中线和扇形（连桌签）对齐，不一高一低
    hand: true,
  } : narrow ? {
    places: { 物理:[-1.0,-5.0,.08], 化学:[.02,-5.15,0], 地理:[1.04,-5.0,-.08], 数学:[-.56,-4.0,.06], 英语:[.6,-4.0,-.06] },
    human: [[-.62,-2.3,.3],[-.16,-2.86,.1],[.38,-2.86,-.1],[.84,-2.3,-.3]],
    roll: [.11,-1.62,0,.92],
  } : {
    places: { 物理:[-2.48,-2.35,.1], 化学:[-1.98,-3.3,.06], 数学:[-1.48,-2.35,.03], 地理:[-.98,-3.3,0], 英语:[-.48,-2.35,-.03] },
    human: [[.15,-2.64,.3],[.63,-3.28,.1],[1.17,-3.28,-.1],[1.65,-2.64,-.3]],
    roll: [.89,-1.98,0,.92],
  };
  return { ...L, narrow, phone, scale: 1, elevation: phone ? 52 : narrow ? 42 : 38 };
}

function shelves(subject) {
  const groups = new Map();
  for (const b of humanitiesBooks(subject)) {
    const notation = b.edition.match(/（(.+谱)）/)?.[1] || '';
    const name = b.subject === '艺术' ? '高中艺术' : b.stage;
    const key = name + notation;
    if (!groups.has(key)) groups.set(key, { name, notation, books: [] });
    groups.get(key).books.push(b);
  }
  return [...groups.values()];
}

export function makeHumanities(group, tentCard) {
  const roll = closedScroll(1.2);
  const root = new THREE.Group();
  root.add(roll);
  const scroll = { name:'山河人间', scroll:true, hot:0, root,
    unroll: k => roll.userData.unroll(roll.userData.reach * k) };
  // 画卷是人文四科共用的那件东西：指着画卷，它往前滚开一截，露出山尖；指着四本书里的任一本，也滚开一点。
  scroll.open = 0;
  scroll.tick = (time, hot, k) => scroll.unroll(Math.max(scroll.open, k || 0));
  group.add(scroll.root);
  const subjects = humanitiesSubjects.map(name => {
    const root = new THREE.Group();
    const stack = humanStack(name); root.add(stack);
    const volumes = humanitiesBooks(name);
    const shared = volumes.filter(b=>b.subject==='艺术').length;
    const line = (volumes.length-shared) + ' 册' + (shared ? ' · 共用艺术 ' + shared + ' 册' : ' · ' + stack.userData.book.edition);
    const slip = tentCard({ name, line, books: volumes, color: '#a44631' }, 30);
    // 后排两摞相向摆，桌签略收窄，给相邻的折角留缝。
    slip.scale.setScalar(.83);
    const groups = shelves(name);
    const shelf = groups.findIndex(g=>g.books.some(b=>b.key === stack.userData.book.key));
    slip.position.set(0, 0, .4); root.add(slip);
    group.add(root);
    return {name, root, stack, human:true, hot:0, shelves:groups, shelf:Math.max(0, shelf)};
  });
  // 手机竖着拿时，四摞换成合在一起的一摞（每科一本），旁边就是摊开的画；点书、点画都直接进长卷，不再展开书架。
  const bundleRoot = new THREE.Group();
  const pile = humanBundle(humanitiesSubjects);
  bundleRoot.add(pile);
  const owned = humanitiesSubjects.flatMap(name => humanitiesBooks(name).filter(b => b.subject === name));
  // 桌签用四科的头一个字，大字看得清；下面一行只说点了会怎样。
  const bundleSlip = tentCard({ name: '语史音美', line: '', hint: '点一下 · 走进《山河人间》', books: owned, color: '#a44631' }, 30);
  const pb = pile.userData.box;          // 桌签立在书的正前方，留一点缝，不碰书
  bundleSlip.scale.setScalar(.9); bundleSlip.position.set((pb.min.x + pb.max.x) / 2, 0, pb.max.z + .1); bundleRoot.add(bundleSlip);
  bundleRoot.visible = false; group.add(bundleRoot);
  const bundle = { name: '山河人间', scroll: true, bundle: true, hot: 0, root: bundleRoot };
  // 手机竖着拿时换成横着打开的手卷：天杆在右，轴往左滚，露出一段山水，卷轴上竖写“山河人间”。
  // 它只摊开到平时那一截：指着它、点了它飞进去时都不再往左滚，免得轴压到左边的书上。
  const handRoll = closedScroll(.62, { reach: 1.5, hand: true });
  const handRoot = new THREE.Group(); handRoot.add(handRoll); handRoot.visible = false; group.add(handRoot);
  const handScroll = { name:'山河人间', scroll:true, hot:0, root:handRoot, unroll: k => handRoll.userData.unroll(handRoll.userData.reach * k) };
  handScroll.open = 0;
  handScroll.tick = () => handScroll.unroll(handScroll.open);
  // 点了飞进去时对准摊开那一截的正中，取景按它的宽和高（见 Home 里的 openScroll 之后那段）
  handScroll.view = () => {
    const d = handRoll.userData.reach * handScroll.open, s = handRoot.scale.x;
    const center = new THREE.Vector3(0, 0, d / 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), handRoot.rotation.y).multiplyScalar(s).add(handRoot.position);
    return { center, width: d * s, height: handRoll.userData.length * s };
  };
  let handMode = false;
  function arrange(A) {
    handMode = !!A.hand;
    const [rx, rz, ry, rs] = A.roll, live = handMode ? handRoot : scroll.root;
    live.position.set(rx, 0, rz); live.rotation.y = ry; live.scale.setScalar(rs);
    scroll.root.visible = !handMode; handRoot.visible = handMode;
    subjects.forEach((s, i) => {
      const [x, z, yaw] = A.human[i];
      s.x = x; s.z = z; s.yaw = yaw;
      s.root.position.set(x, 0, z); s.root.rotation.y = yaw; s.root.scale.setScalar(1);
      s.root.visible = !A.bundle;
    });
    bundleRoot.visible = !!A.bundle;
    if (A.bundle) { const [bx, bz, by] = A.bundle; bundleRoot.position.set(bx, 0, bz); bundleRoot.rotation.y = by; }
  }
  const entries = [scroll,...subjects,bundle,handScroll];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // 手机上没有悬停，卷着就看不出里面是画。手卷一出来就是摊开一半的样子：轴正好滚过两整圈，露出一段山水，
  // 卷轴上竖写的题签朝上；不先摆一根合着的轴再滚开（合着横放时只是一根看不出是什么的棍子）。
  // 电脑上照旧：平时合着，指着才滚开。
  const ease = (t) => t * t * (3 - 2 * t);
  const unease = (y) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ease(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  const HAND_REST = unease(2 * 2 * Math.PI * handRoll.userData.radius / handRoll.userData.reach);          // 滚两整圈，约 0.78，摊开一半左右
  const settle = () => { handScroll.raw = HAND_REST; handScroll.open = ease(HAND_REST); handScroll.tick(); scroll.raw = scroll.open = 0; scroll.unroll(0); };
  settle();
  function tick(dt, time, hover, k) {
    for (const s of entries) s.hot += ((s === hover ? 1 : 0) - s.hot)*Math.min(1,dt*9);
    for (const s of subjects) s.stack.userData.fan(reduce.matches ? 0 : s.hot);          // 和理科一样：错开，不抬起
    const s = handMode ? handScroll : scroll, rest = handMode ? HAND_REST : 0;
    const want = reduce.matches ? rest : (hover === s || hover === bundle) && !handMode ? 1 : subjects.includes(hover) ? .5 : rest;
    if (reduce.matches) s.raw = want;
    s.raw = (s.raw || 0) + (want - (s.raw || 0)) * Math.min(1, dt * 4);
    s.open = ease(s.raw);
    s.tick(time,s.hot,k,reduce.matches);
  }
  // 首页取的“那一卷画”跟着摆法换：手机竖着拿时是横着的手卷
  // settle：从长卷退回首页时用，画卷回到平时的样子（电脑上合着，手机上摊开那一截），不播滚动
  return { entries, get scroll() { return handMode ? handScroll : scroll; }, subjects, arrange, tick, reduce, settle };
}

// 书仍然在三维桌面上摊开。学段、曲谱版本在桌面上方切换，整科可直接看关系图。
export function volumeBar(s, change, home) {
  const current=s.shelves[s.shelf];
  const choose = (label, selected, target) => h('button',{
    type:'button','aria-pressed':String(selected),
    onclick:()=>{ if(!selected) change(s.shelves.indexOf(target)); },
  },label);
  const stages = [...new Set(s.shelves.map(b=>b.name))];
  const editions=s.shelves.filter(b=>b.name===current.name);
  return h('nav',{class:'folio-nav','aria-label':s.name+'教材'},
    h('button',{class:'folio-home',onclick:home},'‹ 全部科目'),
    h('div',{class:'folio-nav-head'}, h('b',{},s.name),
      stages.map(name=>choose(name,current.name===name,
        s.shelves.find(b=>b.name===name && b.notation===current.notation)||s.shelves.find(b=>b.name===name)))),
    h('a',{href:humanitiesHref(s.name),class:'folio-all'},'全科关系图 ›'),
    editions.length>1 ? h('div',{class:'folio-editions'},editions.map(b=>choose(b.notation,b===current,b))) : null,
  );
}

export function fanVolumes(s) {
  return s.shelves[s.shelf].books.map(b=>{
    const g=realVolume(b);
    const id='human-'+b.key;
    Object.assign(g.userData,{s, id, volume:b, mode:'stack', hv:0});
    return g;
  });
}

export function volumePose(g, vertical) {
  const u=g.userData, shelf=u.s.shelves[u.s.shelf];
  const cols = vertical ? (shelf.books.length<=6 ? 2 : 3) : (shelf.books.length<=6 ? shelf.books.length : 5);
  const i=shelf.books.indexOf(u.volume), row=Math.floor(i/cols);
  const count=Math.min(cols,shelf.books.length-row*cols);
  const pos=i%cols-(count-1)/2;
  return { p:new THREE.Vector3(pos*.615,u.T/2, .22+row*.89), yaw:-pos*.027, sc:1 };
}
