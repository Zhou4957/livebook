// 孩子版补丁重放：同步上游后运行，保证两处改动不被冲掉。
// 1) 构建不生成作者的反馈 Worker（dist/_worker.js），反馈走作者飞书表单。
// 2) 反馈按钮直接打开作者飞书表单，不再 POST 本站 /api/feedback。
// 幂等；上游结构变化导致补丁对不上时报错退出，让同步任务红灯而不是静默部署错版。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

let changed = false;

// package.json：build 脚本去掉 build_feedback 步骤
const pkgPath = 'package.json';
const pkg = readFileSync(pkgPath, 'utf8');
if (pkg.includes('tools/build_feedback.mjs')) {
  writeFileSync(pkgPath, pkg.replace(' && node tools/build_feedback.mjs', ''));
  changed = true;
  console.log('patched package.json build script');
} else if (!/"build":\s*"vite build/.test(pkg)) {
  throw new Error('package.json build 脚本结构变了，补丁对不上，请人工检查');
}

// src/ui/community.js：反馈按钮改走飞书表单
const commPath = 'src/ui/community.js';
const comm = readFileSync(commPath, 'utf8');
const oldOnclick = "onclick: () => location.protocol === 'file:' ? window.open(feedbackUrl(context), '_blank', 'noopener,noreferrer') : openFeedback(context),";
const newOnclick = "onclick: () => window.open(feedbackUrl(context), '_blank', 'noopener,noreferrer'),";
if (comm.includes(oldOnclick)) {
  writeFileSync(commPath, comm.replace(oldOnclick, newOnclick));
  changed = true;
  console.log('patched src/ui/community.js feedback button');
} else if (!comm.includes(newOnclick)) {
  throw new Error('src/ui/community.js 反馈按钮结构变了，补丁对不上，请人工检查');
}

// .nvmrc：Cloudflare Pages 构建用 Node 22（Vite 8 要求）
if (!existsSync('.nvmrc')) {
  writeFileSync('.nvmrc', '22\n');
  changed = true;
  console.log('wrote .nvmrc');
}

console.log(changed ? 'patches applied' : 'already patched, nothing to do');
