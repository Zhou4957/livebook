// 人教版化学九上第 30–31 页、图 2-2（PDF 索引 36）。
// 定量部分是归一化教学模型：初始气体 100 份，其中氧气 21 份；其余 79 份合并表示。
// 反应进度只用于压缩历史过程，不拟合汞氧化速率。反应自动加速呈现；炉门、瓶塞、药匙由学生直接操作。
// 体积统一比较冷却后同温同压的值，忽略装置死体积和汞蒸气。
// 2Hg + O2 → 2HgO；强热时 2HgO → 2Hg + O2，正反过程共享同一氧量。
import * as THREE from 'three';
import { paint, inked } from '../live/ink.js';
import { glass2, flame2 } from './kit/chemfx.js';
import { glassTube, spatula } from './kit/chem.js';
import { textPlate } from './kit/props.js';
import { buttons } from './kit/ui.js';
import { draggable } from './kit/interact.js';
import { lessonBar } from './kit/lessonbar.js';
import { paperSheet, sandbox, wrapPointer, mountXuean, moreBox, think, qaFlow, demoActs } from './kit/chemlesson.js';
import { microWorld } from './kit/microworld.js';
import { h } from '../ui/Panel.js';

const V = THREE.Vector3;
const INITIAL = 100, OXYGEN = 21;
const HEAT_SECONDS = 4.5, DECOMPOSE_SECONDS = 3.5;
const LEFT = -0.19, BELL = -0.035, RIGHT = 0.14, COLLECT = 0.26;
const RED = 0xba4732, SILVER = 0xb8c1cd, BLUE = 0x2f7fd8;

// 微观图按配比画 HgO 单位，属于组成示意，不表示独立 HgO 分子或晶体结构。
function mercuryScene() {
  let pairs = 0;
  const mark = c => { const seen = new Set(); for (const m of c.mols) { m.rep = !seen.has(m.kind); seen.add(m.kind); } };
  return {
    labels: (kind, molecule) => molecule.rep,
    labelOnly: (kind, molecule) => molecule.rep,
    init(c, st) {
      c.view.film = 0; c.view.paper = null;
      pairs = Math.round(5 * (st.bound / OXYGEN));
      for (let i = 0; i < (st.transferred ? 10 : 16); i++) {
        const m = c.add(i < pairs * 2 ? 'HgO' : 'Hg', c.V([(i % 5 - 2) * 1.8, 0.8, Math.floor(i / 5) * 1.7 - 2]), { fixed: true });
        m.excess = !st.transferred && i >= 10;
      }
      for (let i = 0; i < 5 - pairs; i++) c.add('O2', c.inGas(), { gas: true });
      if (!st.transferred) for (let i = 0; i < 20; i++) c.add('N2', c.inGas(), { gas: true });
      mark(c);
    },
    step(c, st) {
      mark(c);
      for (const m of c.mols) if (m.gas && !m.busy && m.g.position.y < 3) { m.g.position.y = 3; m.v.y = Math.abs(m.v.y); }
      if (c.events.length) return;
      const want = Math.round(5 * st.bound / OXYGEN);
      if (want > pairs) {
        const metal = c.free('Hg').filter(m => !m.excess).slice(0, 2), oxygen = c.free('O2')[0];
        if (metal.length < 2 || !oxygen) return;
        const positions = metal.map((m) => m.g.position.clone());
        c.start({ in: ['Hg', 'Hg', 'O2'], out: ['HgO', 'HgO'], host: -1,
          atAbs: () => positions[0].clone().lerp(positions[1], 0.5),
          placeAbs: () => positions, dur: 1.4, approach: 0.6,
          after: [{ fixed: true }, { fixed: true }] }, [...metal, oxygen]);
        pairs++;
      } else if (want < pairs) {
        const oxide = c.free('HgO').slice(0, 2);
        if (oxide.length < 2) return;
        const positions = oxide.map((m) => m.g.position.clone());
        c.start({ in: ['HgO', 'HgO'], out: ['Hg', 'Hg', 'O2'], host: -1,
          atAbs: () => positions[0].clone().lerp(positions[1], 0.5),
          placeAbs: () => [...positions, positions[0].clone().add(c.V([0, 3, 0]))],
          dur: 1.4, approach: 0, after: [{ fixed: true }, { fixed: true }, { gas: true }] }, oxide);
        pairs--;
      }
    },
    text(c, st) {
      return {
        eq: st.transferred ? '2HgO —强热→ 2Hg + O₂' : '2Hg + O₂ —加热→ 2HgO',
        cap: '银灰色为汞原子、红色为氧原子、蓝色为氮原子。HgO 按组成配比示意；粒子数量与尺度经过简化；未画空气中的微量成分，粒子数不表示体积分数。' +
          (st.transferred ? '两个氧原子重新组成氧分子，回到气体中。' : '空气中的氧与汞结合，留在红色固体中；氮气不参加这个反应。汞过量，因此仍有银白色汞剩余。'),
      };
    },
  };
}

export default {
  id: 'lavoisier',
  fig: '图2-2',
  title: '拉瓦锡研究空气成分',
  stampText: '探究',
  style: 'paper',
  predict: {
    q: '汞加热后生成红色粉末，容器里的气体减少了。把红色粉末收集起来再加强热，会怎样？',
    hint: '跟着拉瓦锡寻找“减少的那部分气体”。',
    options: ['得到汞和气体，气体的体积与原来减少的相等', '粉末一直不变，气体已经消失了', '只得到汞，不会再有气体'],
    answer: 0,
  },
  need: '加热汞并冷却读数，再收集粉末强热，比较收回的氧气与原来减少的气体。',
  conclusion: {
    crops: [{ page: 36, rect: [185, 282, 460, 473] }, { page: 37, rect: [63, 52, 338, 156] }],
    quote: '氧气的体积恰好等于密闭容器里所减小的体积。他把得到的氧气加到前一个容器里剩下的气体中，结果所得气体的性质与空气的完全一样。',
    formula: '汞 + 氧气 —加热→ 氧化汞<br>氧化汞 —强热→ 汞 + 氧气',
    why: '减少的氧气与汞结合，成为红色的氧化汞。强热红色粉末，又能把这部分氧气收回来。拉瓦锡据此认识到空气含有性质不同的成分。<br>当时他把剩余气体都看作氮气；今天知道其中还有稀有气体等成分。模型以初始气体为 100 份，按现代空气组成取氧气 21 份、其余气体 79 份；这些份数用于同温同压比较，并非拉瓦锡原始实测数据。模型假设氧气被充分消耗；历史实验本身不能精确测出氧气占 21%。',
    src: '人教版化学九年级上册（2024 年新版）第 30–31 页，图2-2；反应时间、粒子数量、器材比例为教学示意。',
  },
  create({ tag, look, back }) {
    const root = new THREE.Group(), group = new THREE.Group();
    root.add(group);
    paperSheet(group, { w: 0.66, d: 0.27, x: 0.02 });
    let W = null, renderedRecords = '', renderedMessage = '';
    const fresh = () => ({
      message: '向右拉开左侧炉门，观察汞表面的变化。', heated: 0, decomposed: 0, heating: false, strong: false, heat: 0,
      read: false, transferred: false, recovered: false,
      gates: [0, 0], capOff: [false, false], capCarry: [null, null], capMotion: [null, null], sealed: false, valveTurn: 0, rightTurn: 0,
      spoonHeld: false, spoonCarry: null, spoonPos: null, spoonZ: null, capZ: [0, 0], returnFrom: null, returnT: 0, powder: 'retort', pouring: 0, lastRead: -1, lastRecovery: -1,
      mixed: false, mix: 0, syringeGas: 0, delivered: 0, drawn: 0, rightSealed: false, dock: 1, connectorPos: null, records: [], demo: false, near: false,
    });
    let S = fresh();
    const consumed = () => OXYGEN * S.heated;
    const recovered = () => consumed() * S.decomposed;
    const bound = () => consumed() - recovered();
    const status = (text) => { S.message=text; if(S.demo)bar.caption(text); else W?.status(text); };
    const done = (id) => { if (!S.demo) bar.done(id); };
    const log = (row) => {
      S.records.push(row);

    };
    const metal = paint(SILVER, { keep: true });
    const red = paint(RED, { keep: true });
    function mesh(geometry, material, x, y, z = 0) {
      const obj = new THREE.Mesh(geometry, material);
      obj.position.set(x, y, z); group.add(obj); return obj;
    }
    function label(text, x, y, z, width = 0.09) {
      const obj = textPlate(text, { w: width, h: 0.012, color: '#2b3142', bg: '#fffaf0', font: `bold ${Math.floor(Math.min(64, 460 / text.length, 512 * 0.012 / width * 0.75))}px PingFang SC, sans-serif` });
      obj.raycast = THREE.Mesh.prototype.raycast;
      obj.position.set(x, y, z); group.add(obj); return obj;
    }
    function furnace(x, radius, height) {
      const body = inked(mesh(new THREE.CylinderGeometry(radius, radius * 1.05, height, 32),
        paint(0xc8a484), x, height / 2), { width: 0.6 });
      for (const y of [0.005, height * 0.67, height - 0.004]) {
        const rim = mesh(new THREE.TorusGeometry(radius * 1.02, 0.0018, 8, 40), paint(0x796552), x, y);
        rim.rotation.x = Math.PI / 2;
      }
      const door = mesh(new THREE.PlaneGeometry(radius, height * 0.48), paint(0x3a3029), x, height * 0.45, radius * 1.05 + 0.001);
      const fire = flame2({ w: radius * 0.7, h: height * 0.43, core: 0xfff1bd, mid: 0xffb54c, edge: 0xe96535 });
      fire.position.set(x, height * 0.22, radius * 1.05 + 0.002); group.add(fire); fire.setOn(false);
      for (let i = -2; i <= 2; i++) mesh(new THREE.BoxGeometry(0.0015, height * 0.38, 0.0015), paint(0x51463c), x + i * radius * 0.16, height * 0.45, radius * 1.05 + 0.003);
      return { body, door, fire };
    }
    const stove = furnace(LEFT, 0.044, 0.085);
    const burner = furnace(RIGHT, 0.028, 0.06);
    const retort = mesh(new THREE.SphereGeometry(0.037, 40, 24, 0, Math.PI * 2, Math.asin(0.011 / 0.037), Math.PI - Math.asin(0.011 / 0.037)), glass2({ base: 0.05, rim: 0.4 }), LEFT, 0.117);
    retort.renderOrder = 9;
    const mercuryProfile = [new THREE.Vector2(0, 0.081)];
    for (let j = 0; j <= 20; j++) {
      const y = 0.081 + j / 20 * 0.020;
      mercuryProfile.push(new THREE.Vector2(Math.max(0.001, Math.sqrt(0.037 ** 2 - (y - 0.117) ** 2) - 0.001), y));
    }
    mercuryProfile.push(new THREE.Vector2(0, 0.101));
    const mercury = mesh(new THREE.LatheGeometry(mercuryProfile, 40), metal, LEFT, 0);
    // 红色颗粒先在汞表面零散出现，逐渐覆盖；不是一整块红球突然长大。
    function powder(x, y, radius, count = 64) {
      return Array.from({ length: count }, (_, i) => {
        const r = radius * Math.sqrt((i + 0.5) / count), a = i * 2.39996;
        const grain = mesh(new THREE.IcosahedronGeometry(0.0024, 0), red,
          x + r * Math.cos(a), y + (i % 3) * 0.0006, r * Math.sin(a));
        grain.scale.set(1, 0.5, 0.85); grain.rotation.y = a;
        grain.userData.bedRadius = r; grain.userData.bedAngle = a;
        return grain;
      });
    }
    const oxide = powder(LEFT, 0.101, 0.026);
    const neck = glassTube([new V(LEFT + 0.012, 0.148, 0), new V(-0.13, 0.173, 0),
      new V(BELL - 0.043, 0.10, 0), new V(BELL - 0.043, 0.04, 0),
      new V(BELL - 0.043, 0.016, 0), new V(BELL - 0.037, 0.011, 0),
      new V(BELL - 0.020, 0.011, 0), new V(BELL - 0.012, 0.016, 0), new V(BELL - 0.012, 0.09, 0)]);
    group.add(neck);
    function bell(x, radius, height, initialLevel, flat = false) {
      // 槽壁和槽底分开建模，导管从汞中绕过钟罩下缘，不能穿过实心槽壁。
      const basinProfile = [[0, 0], [radius * 1.65, 0], [radius * 1.65, 0.028],
        [radius * 1.5, 0.028], [radius * 1.5, 0.003], [0, 0.003]].map(p => new THREE.Vector2(...p));
      const basin = mesh(new THREE.LatheGeometry(basinProfile, 40), paint(0x697988), x, 0);
      const outside = mesh(new THREE.RingGeometry(radius * 0.94, radius * 1.5, 40), metal, x, 0.022);
      outside.rotation.x = -Math.PI / 2;
      const profile = flat ? [[radius, 0.008], [radius, height], [0.004, height]] :
        [[radius, 0.008], [radius, height * 0.8], [radius * 0.9, height * 0.95], [radius * 0.5, height], [0.004, height * 1.04]];
      const glass = mesh(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 40), glass2({ base: 0.035, rim: 0.46 }), x, 0.009);
      glass.renderOrder = 9;
      const top = 0.009 + height * (flat ? 1 : 1.04);
      const knob = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 16, 1, true), glass2(), x, top + 0.005); knob.renderOrder = 9;
      const liquid = mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 1, 32), metal, x, 0.004);
      liquid.geometry.translate(0, 0.5, 0); liquid.scale.y = initialLevel;
      return { basin, glass, knob, port: new V(x, top + 0.012, 0), liquid, base: 0.004, height, radius, rim: 0.017, surface: 0.022 };
    }
    const airBell = bell(BELL, 0.032, 0.135, 0.018);
    const oxygenBell = bell(COLLECT, 0.024, 0.105, 0.110, true);
    const small = mesh(new THREE.SphereGeometry(0.026, 32, 20, 0, Math.PI * 2, Math.asin(0.011 / 0.026), Math.PI - Math.asin(0.011 / 0.026)), glass2({ base: 0.05, rim: 0.4 }), RIGHT, 0.085);
    small.renderOrder = 9;
    const smallPowder = powder(RIGHT, 0.073, 0.017);
    const smallMetal = mesh(new THREE.SphereGeometry(0.009, 24, 16), metal, RIGHT, 0.068);
    smallMetal.scale.y = 0.16;
    const outlet = glassTube([new V(RIGHT + 0.01, 0.107, 0), new V(RIGHT + 0.025, 0.135, 0),
      new V(COLLECT - 0.032, 0.10, 0), new V(COLLECT - 0.032, 0.04, 0),
      new V(COLLECT - 0.032, 0.016, 0), new V(COLLECT - 0.026, 0.011, 0),
      new V(COLLECT - 0.010, 0.011, 0), new V(COLLECT, 0.03, 0)]);
    group.add(outlet);
    // 取样口与封存阀是交互模型的结构简化，并非图 2-2 原器材复刻。
    const mouths = [new V(LEFT, 0.158, 0), new V(RIGHT, 0.119, 0)];
    const capHomes = mouths.map(p => p.clone().add(new V(0, 0.006, 0)));
    const capRest = [new V(-0.275, 0.009, 0.035), new V(0.20, 0.009, 0.065)];
    const caps = mouths.map((p, i) => {
      const cut = (i ? 0.085 : 0.117) + Math.sqrt((i ? 0.026 : 0.037) ** 2 - 0.011 ** 2);
      const tube = mesh(new THREE.CylinderGeometry(0.011, 0.011, p.y - cut, 24, 1, true), glass2(), p.x, (p.y + cut) / 2);
      tube.renderOrder = 9;
      const cap = mesh(new THREE.CylinderGeometry(0.012, 0.0105, 0.014, 20), paint(0x967456, { keep: true }), capHomes[i].x, capHomes[i].y);
      return cap;
    });
    const gates = [stove, burner].map((f, i) => {
      const x = i ? RIGHT : LEFT, z = i ? 0.037 : 0.053;
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.023, 0.002), paint(0x514941, { keep: true })); group.add(gate);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.004, 0.008), paint(0x292c30, { keep: true })); handle.position.z = 0.004; gate.add(handle);
      gate.position.set(x, 0.033, z);
      // 滑门有连续导轨和固定支座，拉开后仍与炉体连接。
      for (const y of [0.019, 0.047]) {
        mesh(new THREE.BoxGeometry(0.072, 0.003, 0.004), paint(0x77736d), x + 0.017, y, z - 0.003);
        for (const dx of [-0.009, 0.009]) mesh(new THREE.BoxGeometry(0.004, 0.005, 0.016), paint(0x77736d), x + dx, y, z - 0.006);
      }
      return gate;
    });
    // 阀体锚定在同一条导管曲线的中心线上；只转动旋塞，不平移整个阀。
    const valveAt = neck.curve.getPoint(0.24), valveTangent = neck.curve.getTangent(0.24);
    const valveAngle = Math.atan2(valveTangent.y, valveTangent.x);
    const valveBody = mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.018, 24), glass2({ base: 0.18, rim: 0.7 }), valveAt.x, valveAt.y);
    valveBody.rotation.x = Math.PI / 2; valveBody.renderOrder = 9;
    const valveStem = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 16), metal, valveAt.x, valveAt.y, 0.012);
    valveStem.rotation.x = Math.PI / 2;
    const valve = mesh(new THREE.BoxGeometry(0.027, 0.006, 0.006), paint(0x796552, { keep: true }), valveAt.x, valveAt.y, 0.023);
    const valveTag = tag('旋塞 · 封存', 'pill');
    const collar = mesh(new THREE.TorusGeometry(0.006, 0.0012, 8, 24), metal, valveAt.x, valveAt.y, 0.010);
    const spoon = spatula({ color: RED }); group.add(spoon); spoon.heap.material = red; spoon.heap.visible = false;
    const SPOON_HOME = new V(0.015, 0.012, 0.087);
    spoon.position.copy(SPOON_HOME);
    const spoonPick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.016, 0.018), new THREE.MeshBasicMaterial({ visible: false }));
    spoonPick.position.x = 0.05; spoonPick.userData.pick = true; spoon.add(spoonPick);
    const falling = Array.from({length: 12}, (_,i) => mesh(new THREE.IcosahedronGeometry(0.0014, 0), red, RIGHT, 0.10));
    label('向右拉开炉门', LEFT, 0.01, 0.071, 0.095);
    label('向右拉开炉门', RIGHT, 0.01, 0.049, 0.085);
    label('药匙', 0.04, 0.01, 0.108, 0.045);
    // 密闭气体注射器：辅助转移器材，并非历史装置。接头脱开时两端自封。
    const ports = [airBell.port, oxygenBell.port];
    const syringeY = 0.024, syringeZ = 0.16, pistonStart = 0.015, stroke = 0.065;
    const barrel = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.075, 24, 1, true), glass2({base:.12,rim:.6}), 0.0475, syringeY, syringeZ);
    barrel.rotation.z = Math.PI / 2; barrel.renderOrder = 9;
    const syringeEnd = mesh(new THREE.CylinderGeometry(0.003, 0.009, 0.008, 24), metal, 0.006, syringeY, syringeZ); syringeEnd.rotation.z = Math.PI / 2;
    const piston = mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 20), paint(0x555b63), pistonStart, syringeY, syringeZ); piston.rotation.z = Math.PI / 2;
    const rod = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.081, 16), metal, 0.055, syringeY, syringeZ); rod.rotation.z = Math.PI / 2;
    const plunger = mesh(new THREE.BoxGeometry(0.006, 0.025, 0.024), paint(0x796552, {keep:true}), 0.098, syringeY, syringeZ);
    for (const x of [0.02, 0.075]) mesh(new THREE.BoxGeometry(0.008, 0.015, 0.026), paint(0x8c8377), x, 0.0075, syringeZ);
    for (let j=0;j<=7;j++) mesh(new THREE.BoxGeometry(.0006,j%2?.004:.007,.0006),paint(0x555b63),pistonStart+j*stroke/7,syringeY,syringeZ+.009);
    for(const x of [.010,.085]){const rim=mesh(new THREE.TorusGeometry(.009,.0007,6,24),metal,x,syringeY,syringeZ);rim.rotation.y=Math.PI/2;}
    const connector = mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.014, 20), paint(0x796552,{keep:true}), ...ports[1].toArray());
    const portCaps = ports.map(p => mesh(new THREE.CylinderGeometry(0.004,0.004,0.004,16),metal,p.x,p.y-0.003,p.z));
    const hose = new THREE.Mesh(new THREE.BufferGeometry(), glass2({base:.12,rim:.55})); hose.renderOrder=9;group.add(hose);
    let hoseKey='';
    const transferDots=Array.from({length:8},()=>mesh(new THREE.SphereGeometry(.0018,8,6),paint(BLUE,{keep:true}),0,0));
    const syringeCard=tag('', 'pill');
    label('气体注射器 · 辅助转移', 0.075, 0.012, 0.195, 0.18);
    const rightValveAt=outlet.curve.getPoint(.21);
    const rightValve=mesh(new THREE.BoxGeometry(.023,.006,.008),paint(0x796552,{keep:true}),rightValveAt.x,rightValveAt.y,.012);
    const rightStem=mesh(new THREE.CylinderGeometry(.003,.003,.014,16),metal,rightValveAt.x,rightValveAt.y,.006);rightStem.rotation.x=Math.PI/2;
    const rightValveTag=tag('旋塞 · 封存氧气','pill');
    // 两个旋塞的抓取区：以转轴为圆心的一块圆，手柄转到哪都抓得到（不画出来）
    const pickDisk = (at, z) => { const d = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.004, 20), new THREE.MeshBasicMaterial({ visible: false }), at.x, at.y, z); d.rotation.x = Math.PI / 2; d.userData.pick = true; return d; };
    const valvePick = pickDisk(valveAt, 0.023), rightPick = pickDisk(rightValveAt, 0.012);
    const gasDots = Array.from({ length: 40 }, (_, i) => {
      const dot = mesh(new THREE.SphereGeometry(0.0018, 8, 6), paint(i < 8 ? BLUE : 0x939ba6, { keep: true }), 0, 0);
      dot.raycast = () => {};
      return dot;
    });
    const returnedDots = Array.from({ length: 8 }, () => {
      const dot = mesh(new THREE.SphereGeometry(0.002, 8, 6), paint(BLUE, { keep: true }), 0, 0);
      dot.raycast = () => {}; return dot;
    });
    const leftCard = tag('', 'cond'), rightCard = tag('', 'cond');
    leftCard.px = [0, -36]; rightCard.px = [0, -36];
    const microState = () => ({ bound: bound(), transferred: S.transferred });
    let microPhase = false;
    const microAt = new V(LEFT, 0.14, 0);
    const mw = microWorld({ mode: 'holo', scene: mercuryScene(),
      place: () => ({ pos: group.localToWorld(microAt.clone()), scale: 0.007 * group.getWorldScale(new V()).x, cam: window.__lb.stage.camera }) });
    const goBtn = tag('钻进汞表面看 ⊙', 'pill mw-go', () => openMicro());
    const openMicro = () => {
      if (S.powder === 'spoon') return status('粉末正在药匙中。先倒入右侧小容器，再从容器旁进入微观观察。');
      microAt.set(S.transferred ? RIGHT : LEFT, S.transferred ? 0.105 : 0.14, 0);
      if (mw.isOpen) return mw.close();
      look([microAt.x, microAt.y + 0.045, microAt.z], [0.04, 0.25, 1], 0.3);
      microPhase = S.transferred;
      mw.open(() => {
        const v = group.localToWorld(microAt.clone()).project(window.__lb.stage.camera);
        return [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2];
      }, microState());
    };
    mw.onClose = () => { if (!bar.playing) back(); };
    const A = {
      gate(i, p) {
        const x = i ? RIGHT : LEFT;
        const k = THREE.MathUtils.clamp((p.x - x) / 0.035, 0, 1);
        if (k > 0.1 && i === 1 && S.rightSealed) return status('氧气已封存，接下来用注射器转移。');
        if (k > 0.1 && (S.capOff[i] || (i === 0 && S.sealed) || (i === 1 && !S.transferred))) {
          return status(S.capOff[i] ? '先把瓶塞放回取样口，气路密闭后再加热。' : i ? '先用药匙把红色粉末移入小容器。' : '气体已封存，接下来取红色粉末。');
        }
        S.gates[i] = k;
        S[i ? 'strong' : 'heating'] = k > 0.1;
      },
      cap(i, p) {
        if (S.heat > 0.01 || S.heating || S.strong) return status('器材还热着：先把炉门推回去，火灭后会快速冷却。');
        if (i === 0 && !S.sealed) return status('先转动旋塞手柄关上，隔开钟罩里的剩余气体，再取下瓶塞。');
        S.capMotion[i] = null;
        if (!S.capCarry[i]) S.capZ[i] = caps[i].position.z;          // 刚拿起：从桌上原来的位置出发，深度方向每帧滑向装置那一面（见 update）
        S.capCarry[i] = new V(p.x, Math.max(0.009, p.y), S.capZ[i]);
        S.capOff[i] = Math.hypot(S.capCarry[i].x - capHomes[i].x, S.capCarry[i].y - capHomes[i].y) > 0.015;          // 只看上下左右：深度还在往装置那一面滑
      },
      capDrop(i) {
        if (!S.capCarry[i]) return;
        S.capOff[i] = Math.hypot(S.capCarry[i].x - capHomes[i].x, S.capCarry[i].y - capHomes[i].y) > 0.024;
        S.capMotion[i] = { from: S.capCarry[i].clone(), to: (S.capOff[i] ? capRest[i] : capHomes[i]).clone(), t: 0 };
        S.capCarry[i] = null;
      },
      // 旋塞：按指针绕转轴转过的角度转（反馈 #99：原来只认往右平移）。两个方向都行，转到接近 90° 就吸住关上。
      // valveSet(i, turn)：i = 0 左（封存剩余气体）/ 1 右（封存氧气）；turn 是带方向的转角（−1 … 1，±1 = 关上）
      valveSet(i, turn) {
        if (i === 0) {
          if (!S.read) { status('先完成加热并关上炉门，冷却后观察记录会自动留下体积。'); return false; }
          const closed = Math.abs(turn) >= 0.8;
          if (!closed && S.sealed && (S.capOff[0] || S.powder !== 'retort')) { status('取样口已打开，保持旋塞关闭，避免剩余气体与外界连通。'); return false; }
          S.valveTurn = closed ? Math.sign(turn) : turn; S.sealed = closed; return true;
        }
        if (!S.recovered) { status('先关火冷却并记录收回的氧气，再关闭右侧旋塞。'); return false; }
        if (S.drawn > 0) return false;
        const closed = Math.abs(turn) >= 0.8;
        S.rightTurn = closed ? Math.sign(turn) : turn; S.rightSealed = closed; return true;
      },
      // 抓在手柄上（离转轴远）：手柄跟着指针绕转轴转过的角度转；按在转轴上往外拨：手柄转向指针那一边
      valveStart(i, p) {
        const c = i ? rightValveAt : valveAt, t0 = i ? S.rightTurn : S.valveTurn;
        const r = p ? Math.hypot(p.x - c.x, p.y - c.y) : 0;
        S.valveGrab = { i, t0, a0: r >= 0.006 ? Math.atan2(p.y - c.y, p.x - c.x) : null, axis: r < 0.006 };
      },
      valveDrag(i, p) {
        const g = S.valveGrab, c = i ? rightValveAt : valveAt;
        if (!g || g.i !== i || Math.hypot(p.x - c.x, p.y - c.y) < 0.004) return;          // 离转轴太近，看不出往哪转
        const a = Math.atan2(p.y - c.y, p.x - c.x), wrap = (d, m) => { while (d > m) d -= 2 * m; while (d < -m) d += 2 * m; return d; };
        let turn;
        if (g.axis) turn = g.t0 + wrap(a - ((i ? 0 : valveAngle) + g.t0 * Math.PI / 2), Math.PI / 2) / (Math.PI / 2);          // 手柄两头一样：转向指针，转最近的那一边
        else { if (g.a0 == null) g.a0 = a; turn = g.t0 + wrap(a - g.a0, Math.PI) / (Math.PI / 2); }
        A.valveSet(i, THREE.MathUtils.clamp(turn, -1, 1));
      },
      valveEnd(i) {
        S.valveGrab = null;
        const t = i ? S.rightTurn : S.valveTurn;
        if (Math.abs(t) < 0.8 && t !== 0 && !(i ? S.rightSealed : S.sealed)) A.valveSet(i, 0);          // 没转到位就松手：弹回开着
      },
      seal(p) { A.valveSet(0, p.x - valveAt.x >= 0.022 ? -1 : 0); },          // 给审稿脚本用（tools/audit-lavoisier.mjs）：往右算关上
      isolate(p) { A.valveSet(1, p.x - rightValveAt.x >= 0.022 ? -1 : 0); },
      spoonDrag(p) {
        S.returnFrom = null;
        const next = new V(p.x, THREE.MathUtils.clamp(p.y, 0.012, 0.24), S.spoonZ);
        const previous = S.spoonCarry || S.spoonPos || SPOON_HOME;
        if (S.spoonZ == null) S.spoonZ = previous.z;          // 刚拿起：从桌上原来的位置出发，深度方向每帧滑向装置那一面（见 update）
        // 只有从取样口上方进入才允许取样，不让药匙横穿玻璃壁。
        for (let i = 0; i < 2; i++) {
          const m = mouths[i];
          if (previous.y < m.y && Math.abs(previous.x - m.x) < 0.018 && Math.abs(next.x - m.x) >= 0.018) next.y = Math.max(next.y, m.y + 0.008);
          if (Math.abs(next.x - m.x) < 0.036 && next.y < m.y && previous.y < m.y && Math.abs(previous.x - m.x) > 0.013) next.y = m.y + 0.008;
          if (!S.capOff[i] && Math.abs(next.x - m.x) < 0.022 && next.y < m.y) next.y = m.y + 0.012;
        }
        if (mouths.some((m) => Math.abs(next.x - m.x) < 0.036 && next.y < m.y + 0.02)) { S.spoonZ = 0; next.z = 0; }          // 伸进取样口之前先到装置那一面
        S.spoonCarry = next; S.spoonPos = next.clone();
        if (S.powder === 'retort' && S.read && S.sealed && S.capOff[0] && Math.abs(next.x - LEFT) < 0.012 && next.y < 0.12) {
          S.powder = 'spoon'; status('红色粉末已在药匙里。先提起药匙，再移到右侧取样口上方。');
        }
      },
      spoonDrop() {
        const p = S.spoonCarry || S.spoonPos;
        S.spoonHeld = false; S.spoonCarry = null; S.spoonZ = null;
        if (S.powder === 'small' && p) { S.returnFrom = p.clone(); S.returnT = 0; S.spoonPos = null; }
      },
      read() {
        if (!S.heated || S.heating || S.heat > 0.01 || S.transferred || S.heated === S.lastRead) return;
        S.lastRead = S.heated;
        log(['冷却后', (INITIAL - consumed()).toFixed(1) + ' 份', '红色粉末生成；气体减少 ' + consumed().toFixed(1) + ' 份']);
        if (S.heated >= 1) { S.read = true; done('heat'); done('read'); status('剩余气体为 79 份。转动旋塞手柄，再提起瓶塞，用药匙取红色粉末。'); }
        else status('提前关火，红色粉末和气体减少量都较少；拉开炉门可以继续。');
      },
      record() {
        if (!S.transferred || !S.decomposed || S.strong || S.heat > 0.01 || S.decomposed === S.lastRecovery) return;
        S.lastRecovery = S.decomposed;
        log(['强热后冷却', recovered().toFixed(1) + ' 份氧气', S.decomposed < 1 ? '仍有红色粉末，可继续强热' : '粉末消失，汞重现；氧气与减少量相等']);
        if (S.decomposed >= 1) { S.recovered = true; done('recover'); status('收回 21 份氧气，恰好等于先前减少的量。关闭右侧旋塞封存氧气，再拉出注射器活塞抽取氧气。'); }
      },
      connect(p) {
        if (!S.recovered || !S.rightSealed) return status('先冷却读数，再关闭右侧旋塞，隔开强热容器。');
        S.dock = -1;
        S.connectorPos = new V(p.x, Math.max(.03,p.y),0);
      },
      connectDrop() {
        if (!S.connectorPos) return;
        const port = ports.findIndex(p=>p.distanceTo(S.connectorPos)<.025);
        if (port >= 0) { S.dock=port; S.connectorPos=null; status(port===0?'已接入剩余气体钟罩。向左推回活塞，注入氧气。':'已接入氧气钟罩。向右拉出活塞，抽取氧气。'); }
        else status('接头离开时两端自封。把接头拖到任一钟罩顶部接口。');
      },
      pump(p) {
        if (!S.recovered || !S.rightSealed) return status('先关火冷却，关闭右侧旋塞，再抽取氧气。');
        if (S.dock < 0) return status('接头尚未接好，不能推拉气体。');
        if (S.mixed) return;
        const target=THREE.MathUtils.clamp((p.x-.098)/stroke,0,1)*OXYGEN;
        if (S.dock===1) {
          const amount=Math.min(Math.max(0,target-S.syringeGas),recovered()-S.drawn);
          S.syringeGas+=amount;S.drawn+=amount;
        } else {
          const amount=Math.max(0,S.syringeGas-target);
          S.syringeGas-=amount;S.delivered+=amount;
        }
        S.mix=S.delivered/OXYGEN;
        if (S.delivered >= OXYGEN-1e-6) {
          S.delivered=OXYGEN;S.syringeGas=0;S.mix=1;S.mixed=true;done('mix');
          log(['密闭转移后', '100.0 份', '79 份剩余气体 + 实际注入 21 份氧气；氧气占 21%']);
          status('氧气已全部注入。左侧恢复 100 份，氧气占 21%；对照转移前后的记录。');
          if(!S.demo)W?.question.open();
        }
      },
      reset() {
        if (bar.playing) bar.stop();
        S = fresh(); mw.close(); W?.tbl.clear(); W?.question.close();
        if (W) W.next.hidden = true;
        bar.undo('heat', 'read', 'transfer', 'recover', 'mix', 'why');
        status('向右拉开左侧炉门，观察汞表面的变化。');
      },
    };
    const shownTurn = [0, 0];          // 画面上手柄转到哪（点一下时慢慢转过去，拖的时候紧跟）
    const drag = draggable(group, [
      ...gates.map((obj, i) => ({ obj, plane: 'xy', offset: obj.position.z, keepOffset: true,
        hint: '抓住炉门把手，向右拉开加热；向左推回关火', onDrag: p => A.gate(i, p) })),
      { obj: valvePick, plane: 'xy', offset: 0.023, hint: '转动旋塞手柄，封存剩余气体', onStart: (p) => A.valveStart(0, p), onDrag: (p) => A.valveDrag(0, p), onEnd: () => A.valveEnd(0) },
      ...caps.map((obj, i) => ({ obj, plane: 'xy', keepOffset: true,
        hint: '提起瓶塞放在一旁；加热前拖回取样口', onDrag: p => A.cap(i, p), onEnd: () => A.capDrop(i) })),
      { obj: spoonPick, anchor: spoon, keepOffset: true, plane: 'xy',
        hint: '拿起药匙，从左侧取样口伸入取粉，再提起移到右侧口上方', onStart: () => { S.spoonHeld = true; }, onDrag: A.spoonDrag, onEnd: A.spoonDrop },
      { obj: rightPick, plane: 'xy', offset: 0.012, hint: '转动旋塞手柄，封存收集的氧气', onStart: (p) => A.valveStart(1, p), onDrag: (p) => A.valveDrag(1, p), onEnd: () => A.valveEnd(1) },
      {obj:connector,plane:'xy',keepOffset:true,hint:'提起密闭接头，移到左侧钟罩顶部接口',onDrag:A.connect,onEnd:A.connectDrop},
      {obj:plunger,plane:'xy',offset:syringeZ,keepOffset:true,hint:'接右侧向右抽气；接左侧向左推回，注入氧气',onDrag:A.pump},
    ], { tip: tag('', 'pill') });
    const act = demoActs(drag, group);
    // qa 不用真鼠标跑（还有审稿脚本）时：照真鼠标的做法——按在转轴上，往外拨到目标点
    const valveRuns = (steps) => { for (const [name, i] of [['封存剩余气体', 0], ['封存氧气', 1]]) { const q = steps.find((x) => x.name === name); if (q) q.run = () => { A.valveStart(i, (i ? rightValveAt : valveAt).clone()); A.valveDrag(i, q.mouse.to()); A.valveEnd(i); }; } return steps; };
    const arc = (at, z) => Array.from({ length: 7 }, (_, k) => { const a = (k === 0 ? 0 : -k / 6) * Math.PI / 2 * 1.02; return new V(at.x + 0.0125 * Math.cos(a), at.y + 0.0125 * Math.sin(a), z); });          // 老师演示：抓住手柄右端，往下画四分之一圆
    const gateAt = (i, open) => new V((i ? RIGHT : LEFT) + (open ? 0.035 : 0), 0.033, i ? 0.037 : 0.053);
    const scoopPath = [() => (S.spoonPos || SPOON_HOME).clone(), new V(LEFT, 0.19, 0), new V(LEFT, 0.111, 0), new V(LEFT, 0.19, 0), new V(RIGHT, 0.15, 0), new V(RIGHT, 0.13, 0)];
    const bar = lessonBar({
      look, back, group,
      steps: [
        { id: 'heat', title: '加热汞', todo: '抓住<b>左侧炉门把手</b>向右拉开，观察红色颗粒逐渐生成。', target: () => gates[0] },
        { id: 'read', title: '关火读数', todo: '把<b>左侧炉门</b>向左推回。冷却已加速，稳定后自动留下观察记录。', target: () => gates[0] },
        { id: 'transfer', title: '取粉末', todo: '转动<b>旋塞手柄</b>关上，提起两侧<b>瓶塞</b>；拿药匙从左口伸入取粉，再提起移到右口上方倒入。', target: () => !S.sealed ? valvePick : !S.capOff[0] ? caps[0] : !S.capOff[1] ? caps[1] : spoonPick },
        { id: 'recover', title: '强热粉末', todo: '把右侧<b>瓶塞</b>放回口上，拉开右侧炉门。粉末分解完后推回炉门，冷却比较氧气体积。', target: () => S.capOff[1] ? caps[1] : gates[1] },
        { id: 'mix', title: '合并气体', todo: '关闭<b>右侧旋塞</b>；向右拉出<b>注射器活塞</b>抽氧气。把<b>接头</b>移到左钟罩顶部，再向左推回活塞，观察气量与液面。', target: () => !S.rightSealed ? rightPick : S.dock===1 && S.syringeGas>=OXYGEN-.01 ? connector : plunger },
        { id: 'why', title: '解释现象', todo: '对照观察记录，解释原先减少的氧气去了哪里。' },
      ],
      reels: { demo: {
        label: '老师演示',
        ...sandbox({ get: () => S, set: (s) => { S = s; }, fresh, bar: () => bar, apply: () => mw.close() }),
        shots: [
          { cap: '拉开炉门。加热过程加速呈现，红色颗粒逐渐生成。', dur: 6, during: act.drag(gates[0], gateAt(0, true), {t0: 0.02, t1: 0.15, release: 0.18}) },
          { cap: '推回炉门关火，冷却后记录气体体积：79 份。', dur: 2, during: act.drag(gates[0], gateAt(0, false), {t0: 0.02, t1: 0.3, release: 0.35}) },
          { cap: '封存剩余气体，提起两侧取样口的瓶塞。取样口与阀门是操作示意。', dur: 4,
            during: act.seq(act.path(valvePick, arc(valveAt, 0.023), {t0: 0.02, t1: 0.2, release: 0.22}), act.drag(caps[0], capRest[0], {t0: 0.25, t1: 0.5, release: 0.52}), act.drag(caps[1], capRest[1], {t0: 0.56, t1: 0.8, release: 0.82})) },
          { cap: '药匙从取样口伸入，取起红色粉末，提起后移到小容器口倒入。', dur: 5, during: act.path(spoonPick, scoopPath, {t0: 0.02, t1: 0.75, release: 0.98}) },
          { cap: '塞好右侧瓶塞，再拉开炉门强热。红色粉末减少，汞与氧气重新出现。', dur: 6,
            during: act.seq(act.drag(caps[1], capHomes[1], {t0: 0.02, t1: 0.15, release: 0.17}), act.drag(gates[1], gateAt(1, true), {t0: 0.2, t1: 0.3, release: 0.32})) },
          { cap: '推回炉门，冷却后得到 21 份氧气，恰好等于原来减少的量。', dur: 2, during: act.drag(gates[1], gateAt(1, false), {t0: 0.02, t1: 0.3, release: 0.32}) },
          { cap: '关闭右侧旋塞，隔开强热容器。拉出活塞，将氧气抽入密闭注射器。', dur: 4,
            during: act.seq(act.path(rightPick, arc(rightValveAt, 0.012), {t0: .02, t1: .2, release: .22}),act.drag(plunger,new V(.163,syringeY,syringeZ),{t0:.3,t1:.85,release:.9})) },
          { cap: '将自封接头移到左侧钟罩，再推回活塞。氧气经导管进入剩余气体，气量恢复为 100 份。', dur: 5,
            during: act.seq(act.path(connector,[null,ports[1].clone().add(new V(0,.04,0)),ports[0].clone().add(new V(0,.04,0)),ports[0]],{t0:.02,t1:.45,release:.48}),act.drag(plunger,new V(.098,syringeY,syringeZ),{t0:.55,t1:.9,release:.93})) },
        ],
      } },
    });
    function update(dt, time) {
      const step = Math.min(dt, 1 / 30) * bar.update(dt);
      if (S.heating) { S.heated = Math.min(1, S.heated + step / HEAT_SECONDS); if (S.heated === 1) done('heat'); }
      if (S.strong) S.decomposed = Math.min(1, S.decomposed + step / DECOMPOSE_SECONDS);
      S.heat = S.heating || S.strong ? 1 : Math.max(0, S.heat - step / 0.65);
      if (S.heat === 0) { A.read(); A.record(); }
      gates.forEach((g,i) => { g.position.x = (i ? RIGHT : LEFT) + S.gates[i] * 0.035; });
      valveTag.loc(group, valveAt.x, valveAt.y + 0.023, 0.025);
      const ease = Math.min(1, dt * (S.valveGrab ? 30 : 9));
      shownTurn[0] += (S.valveTurn - shownTurn[0]) * ease; shownTurn[1] += (S.rightTurn - shownTurn[1]) * ease;
      valve.rotation.z = valveAngle + shownTurn[0] * Math.PI / 2;
      caps.forEach((c,i) => {
        const motion = S.capMotion[i];
        if (S.capCarry[i]) c.position.copy(S.capCarry[i]);
        else if (motion) {
          motion.t = Math.min(1, motion.t + step / 0.6);
          const lift = Math.max(motion.from.y, motion.to.y) + 0.02;
          const up = motion.from.clone().setY(lift), over = motion.to.clone().setY(lift);
          const k = motion.t;
          if (k < 0.25) c.position.lerpVectors(motion.from, up, k * 4);
          else if (k < 0.75) c.position.lerpVectors(up, over, (k - 0.25) * 2);
          else c.position.lerpVectors(over, motion.to, (k - 0.75) * 4);
          if (k === 1) S.capMotion[i] = null;
        } else c.position.copy(S.capOff[i] ? capRest[i] : capHomes[i]);
        c.rotation.z = S.capOff[i] && !S.capCarry[i] ? Math.PI * (motion?.t ?? 1) : 0;
      });
      // 拿在手里的药匙、瓶塞：深度方向约 0.3 秒滑到装置那一面（x、y 一直跟手）
      const glide = 1 - Math.exp(-step * 10), slide = (z) => (z < 1e-4 ? 0 : z * (1 - glide));
      if (S.spoonHeld && S.spoonZ) { S.spoonZ = slide(S.spoonZ); if (S.spoonCarry) S.spoonCarry.z = S.spoonZ; if (S.spoonPos) S.spoonPos.z = S.spoonZ; }
      caps.forEach((c, i) => { if (S.capCarry[i] && S.capZ[i]) { S.capZ[i] = slide(S.capZ[i]); S.capCarry[i].z = S.capZ[i]; c.position.copy(S.capCarry[i]); } });
      const sp = S.spoonCarry || S.spoonPos;
      spoon.position.copy(sp || SPOON_HOME);
      spoon.rotation.z = sp && Math.abs(sp.x - LEFT) < 0.025 ? THREE.MathUtils.clamp((0.185 - sp.y) / 0.025, 0, 1) * Math.PI / 2 : 0;
      spoon.rotation.x = 0;
      spoon.heap.visible = S.powder === 'spoon';
      const over = sp && S.capOff[1] && Math.abs(sp.x - RIGHT) < 0.012 && sp.y > mouths[1].y && sp.y < mouths[1].y + 0.03;
      if (over && S.powder === 'spoon') {
        S.pouring = Math.min(1, S.pouring + step / 0.5);
        spoon.rotation.x = -S.pouring * Math.PI;
        if (S.pouring === 1) { S.powder = 'small'; S.transferred = true; if (!S.spoonHeld) A.spoonDrop(); spoon.rotation.x = 0; done('transfer'); status('粉末已倒入。把右侧瓶塞放回取样口，再拉开右侧炉门。'); }
      } else if (S.powder === 'spoon') S.pouring = 0;
      if (S.returnFrom) {
        S.returnT = Math.min(1, S.returnT + step / 0.6);
        spoon.position.lerpVectors(S.returnFrom, SPOON_HOME, S.returnT);
        spoon.position.y += Math.sin(S.returnT * Math.PI) * 0.04;
        if (S.returnT === 1) S.returnFrom = null;
      }
      falling.forEach((grain,i) => {
        grain.visible = !!over && S.powder === 'spoon' && S.pouring > 0.15;
        grain.position.set(RIGHT + Math.sin(i * 2.4) * 0.004, 0.13 - ((time * 3 + i / 12) % 1) * 0.069, Math.cos(i * 2.4) * 0.004);
      });
      rightValve.rotation.z = shownTurn[1] * Math.PI / 2;
      rightValveTag.loc(group,rightValveAt.x,rightValveAt.y+.025,.012);
      connector.position.copy(S.connectorPos || ports[Math.max(0,S.dock)]);
      portCaps.forEach((c,i)=>{c.visible=S.dock!==i;});
      const pumpK=S.syringeGas/OXYGEN;
      piston.position.x=pistonStart+stroke*pumpK;rod.position.x=.055+stroke*pumpK;plunger.position.x=.098+stroke*pumpK;
      const end=connector.position.clone();
      const key=end.toArray().join(',');
      if(key!==hoseKey){
        const curve=new THREE.CatmullRomCurve3([new V(.002,syringeY,syringeZ),new V(-.02,syringeY,syringeZ),new V(-.03,.024,.22),new V(end.x+.065,.04,.23),new V(end.x+.065,Math.max(.09,end.y+.035),.06),end.clone().add(new V(0,.025,0)),end]);
        hose.geometry.dispose();hose.geometry=new THREE.TubeGeometry(curve,64,.002,8,false);hoseKey=key;
      }
      transferDots.forEach((dot,i)=>{dot.visible=i<Math.round(S.syringeGas/OXYGEN*8);dot.position.set(pistonStart+.003+(i+.5)/8*stroke*pumpK,syringeY+Math.sin(time+i)*.004,syringeZ+Math.cos(time+i)*.004);});
      syringeCard.loc(group,.08,.008,.228).text('注射器 '+S.syringeGas.toFixed(1)+' 份 · '+(S.dock<0?'接头自封':S.dock===1?'接氧气':'接剩余气体'));
      stove.fire.setOn(S.heating); burner.fire.setOn(S.strong);
      stove.fire.update(time); burner.fire.update(time);
      oxide.forEach((grain, i) => {
        grain.visible = S.powder === 'retort' && i / oxide.length < S.heated;
        const k = THREE.MathUtils.clamp(S.heated * oxide.length - i, 0, 1);
        grain.scale.set(k, k * 0.5, k * 0.85);
      });
      const mercuryDropRadius = 0.009 * Math.cbrt(S.decomposed);
      smallPowder.forEach((grain, i) => {
        const r = S.decomposed > 0 ? Math.max(grain.userData.bedRadius, mercuryDropRadius + 0.0018) : grain.userData.bedRadius;
        grain.position.set(RIGHT + r * Math.cos(grain.userData.bedAngle), 0.085 - Math.sqrt(0.026 ** 2 - r ** 2) + 0.002, r * Math.sin(grain.userData.bedAngle));
        const k = THREE.MathUtils.clamp((1 - S.decomposed) * smallPowder.length - i, 0, 1);
        grain.visible = S.transferred && k > 0;
        grain.scale.set(k, k * 0.5, k * 0.85);
      });
      smallMetal.visible = S.decomposed > 0;
      smallMetal.scale.setScalar(Math.cbrt(S.decomposed));
      smallMetal.position.y = 0.060 + mercuryDropRadius;
      const remaining = INITIAL - consumed() + S.delivered;
      airBell.liquid.scale.y = 0.018 + (INITIAL - remaining) / INITIAL * 0.105;
      oxygenBell.liquid.scale.y = 0.110 - (recovered()-S.drawn) / OXYGEN * 0.074;
      for (let i = 0; i < gasDots.length; i++) {
        const dot = gasDots[i], angle = i * 2.4 + time * 0.25;
        dot.visible = i >= 8 || i < Math.round(8 * (1 - S.heated + S.delivered/OXYGEN));
        dot.position.set(BELL + Math.cos(angle) * 0.019, airBell.base + airBell.liquid.scale.y + 0.008 + (i % 7) / 7 * (0.113 - airBell.liquid.scale.y), Math.sin(angle) * 0.019);
      }
      for (let i = 0; i < returnedDots.length; i++) {
        const dot = returnedDots[i], angle = i * 2.4 + time * 0.3;
        dot.visible = i < Math.round((recovered()-S.drawn)/OXYGEN * 8);
        const bottom = oxygenBell.base + oxygenBell.liquid.scale.y;
        dot.position.set(COLLECT + Math.cos(angle) * 0.012,
          bottom + 0.002 + (i % 3 + 0.5) / 3 * Math.max(0, 0.110 - bottom), Math.sin(angle) * 0.012);
      }
      leftCard.loc(group, -0.11, 0.19, 0).text('<div class="cc"><div class="cc-t">原气体 · 归一化模型</div><div class="cc-more">' +
        (S.heat > 0.015 && !S.transferred ? '加热中 · 推回炉门关火' : remaining.toFixed(1) + ' / 100 份') +
        '<br><small>' + (S.delivered>0 ? '已注入氧气 '+S.delivered.toFixed(1)+' 份 · 氧气占 '+(S.delivered/remaining*100).toFixed(1)+'%' : S.transferred ? '已保留剩余气体' : '历史持续加热 12 天；此处加速') + '</small></div></div>');
      rightCard.loc(group, 0.20, 0.16, 0).text('<div class="cc"><div class="cc-t">红色粉末放出的氧气</div><div class="cc-more">' +
        (S.heat > 0.015 && S.transferred ? '加热中 · 推回炉门关火' : (recovered()-S.drawn).toFixed(1) + ' 份') +
        '<br><small>小点及液面定性示意；读数经同温同压折算</small></div></div>');
      if (mw.isOpen && (S.powder === 'spoon' || microPhase !== S.transferred)) mw.close();
      if (W?.history) {
        W.history.hidden = !S.read;
        W.history.textContent = '课本记载：剩余气体不能支持燃烧、不能供给呼吸。' + (S.recovered ? '强热得到的氧气能支持燃烧。' : '') + (S.mixed ? '两部分合并后，气体性质恢复得与空气一样。本次已实际转移氧气并比较体积；燃烧、呼吸性质为课本记载，不由体积读数单独证明。' : '');
      }
      if (W) {
        const rows=JSON.stringify(S.records);
        if(rows!==renderedRecords){W.tbl.clear();S.records.forEach(row=>W.tbl.add(row,{highlight:false}));renderedRecords=rows;}
        if(S.message!==renderedMessage){W.status(S.message);renderedMessage=S.message;}
      }
      goBtn.loc(group, S.transferred ? RIGHT - 0.06 : LEFT - 0.025, S.transferred ? 0.155 : 0.195, 0.025)
        .text(S.transferred ? '钻进小容器看 ⊙' : '钻进汞表面看 ⊙')
        .show(!mw.isOpen && !bar.playing && S.powder !== 'spoon');
      mw.set(microState()); mw.update(Math.min(step, 0.05));
    }
    return {
      group: root, pointer: wrapPointer(drag, bar), card: false, toggles: ['cards', 'steps'],
      size: { w: 0.62, d: 0.32, h: 0.24 },
      view: { elev: 22, azim: 0, lookY: 0.45, frameMargin: 1.12 },
      mount(ui) {
        const question = think({
          q: '气体减少了 21 份，强热红色粉末又收回 21 份。原先减少的氧气去了哪里？',
          ctx: () => S.records.map((r) => r.join(' · ')).join('<br>'),
          options: ['与汞结合，成为红色粉末中的一部分', '消失了，后来又凭空生成', '全部变成了氮气'],
          wrong: ['想一想：为什么偏偏是强热这份红色粉末，才能收回氧气？', '剩余气体与强热得到的氧气性质不同。'],
          ok: '氧气参与反应进入固体，强热后又释放出来。可以掀开课本对照。',
          status: (m) => ui.status(m),
          onOk: () => { if (!S.mixed) return status('再把两部分气体合并，完成体积比较。'); done('why'); W.next.hidden = false; },
        });
        const controls = buttons([
          { text: '看微观变化', ghost: true, onClick: openMicro },

        ]);
        const history = h('p', { class: 'fineprint' }); history.hidden = true;
        const note = h('p', { class: 'fineprint' }, '拖动炉门、瓶塞和药匙来操作。反应与冷却已加速；取样口、封存阀与气体注射器为操作示意，不是历史器材复刻。汞及其化合物有毒，请勿自行复现。用现代空气组成为理想模型：初始 100 份、氧气 21 份，非历史实测。小点、液面是定性示意；读数按同温同压折算。');
        const xuean = mountXuean(ui, { controls: [note, controls, history, question.el, moreBox([], A.reset)],
          headers: ['操作', '体积', '观察'], intro: '抓住左侧炉门把手向右拉开，看汞表面生成红色粉末。' });
        W = { ...xuean, question, history, status: (m) => ui.status(m) };
        bar.attach(ui);
      },
      update,
      dispose() { mw.dispose(); bar.dispose(); },
      debug: {
        get S() { return S; }, A, bar,
        audit: { ports, connector, plunger, rightValve, rightValveAt, hose, neck, outlet, valveAt, valve, valveBody, valveStem, airBell, oxygenBell, retort, small, mercury, smallMetal, smallPowder, spoon, caps,
          micro: () => ({ open: mw.isOpen, particles: mw.ctx.mols?.map(m => m.kind) }),
          closeMicro: () => mw.close(), look, back },
        qa: valveRuns(qaFlow(drag, [
          { name: '拉开左炉门', drag: gates[0], to: gateAt(0, true), wait: 6 },
          { name: '推回炉门冷却', drag: gates[0], to: gateAt(0, false), wait: 1 },
          { name: '封存剩余气体', drag: valvePick, to: () => { const a = valveAngle - 1.4; return new V(valveAt.x + 0.016 * Math.cos(a), valveAt.y + 0.016 * Math.sin(a), 0.023); } },
          { name: '取左瓶塞', drag: caps[0], to: capRest[0] },
          { name: '取右瓶塞', drag: caps[1], to: capRest[1] },
          { name: '药匙移到左口上方', drag: spoonPick, to: new V(LEFT, 0.19, 0) },
          { name: '伸入取粉', drag: spoonPick, to: new V(LEFT, 0.111, 0) },
          { name: '提起药匙', drag: spoonPick, to: new V(LEFT, 0.19, 0) },
          { name: '移到右口倒入', drag: spoonPick, to: new V(RIGHT, 0.13, 0), wait: 1 },
          { name: '放回右瓶塞', drag: caps[1], to: capHomes[1] },
          { name: '拉开右炉门', drag: gates[1], to: gateAt(1, true), wait: 5 },
          { name: '关火冷却', drag: gates[1], to: gateAt(1, false), wait: 1 },
          { name: '封存氧气', drag: rightPick, to: () => new V(rightValveAt.x + 0.016 * Math.cos(-1.4), rightValveAt.y + 0.016 * Math.sin(-1.4), 0.012) },
          { name: '抽取氧气', drag:plunger,to:new V(.163,syringeY,syringeZ) },
          { name: '提起接头', drag:connector,to:ports[1].clone().add(new V(0,.04,0)) },
          { name: '移到左接口上方', drag:connector,to:ports[0].clone().add(new V(0,.04,0)) },
          { name: '接入剩余气体', drag:connector,to:ports[0] },
          { name: '推入氧气', drag:plunger,to:new V(.098,syringeY,syringeZ),wait:1 },
          { name: '回答', run: () => W.question.el.querySelector('button').click() },
        ])),
      },
    };
  },
};
