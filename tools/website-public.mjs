// 网站构建只读取书目与封面。书图目录可能是指向其他 worktree 的链接。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { coverSizes, checkCovers } from './release-books.mjs';

// 微信群二维码的文件名（失效日期.png），取最晚的一张；没有就是空，首页便条只留个人微信
export function groupQr(base = 'public/group') {
  return fs.existsSync(base) ? fs.readdirSync(base).filter(f => /^\d{4}-\d\d-\d\d\.png$/.test(f)).sort().pop() || '' : '';
}

export function websitePublic(builtAt) {
  let config;
  return {
    name: 'livebook-website-public',
    apply: 'build',
    // 公开源码构建常常只有目录。避免在书桌加载时逐册请求不存在的中图和高清图。
    config({ root = process.cwd(), publicDir = 'public' }) {
      const base = path.resolve(root, publicDir);
      const covers = fs.readdirSync(path.join(base, 'books')).flatMap(id =>
        coverSizes.map(size => id + '/' + size).filter(key =>
          fs.existsSync(path.join(base, 'books', key, '000.jpg'))));
      return { define: { __DESK_FILES__: JSON.stringify({
        covers, group: fs.existsSync(path.join(base, 'brand', 'wechat-qr.png')),
      }) } };
    },
    configResolved(resolved) { config = resolved; },
    writeBundle({ dir }) {
      const pub = config.publicDir;
      for (const name of fs.readdirSync(pub)) {
        if (name === 'mock' || name === 'books') continue;
        fs.cpSync(path.join(pub, name), path.join(dir, name), { recursive: true, dereference: true });
      }
      for (const id of fs.readdirSync(path.join(pub, 'books'))) {
        for (const rel of ['book.json', ...coverSizes.map(size => size + '/000.jpg')]) {
          const src = path.join(pub, 'books', id, rel);
          if (!fs.existsSync(src)) continue;
          const dest = path.join(dir, 'books', id, rel);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(src, dest);
        }
      }
      // 各学科工作目录不一定有别科的封面，自测打包不能因此失败；发布时 tools/deploy.sh 会在打包前后各查一次，缺了就停。
      try { checkCovers(dir); } catch (e) { console.warn(`提醒（只影响发布）：${e.message}`); }
      const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: config.root, encoding: 'utf8' }).trim();
      fs.writeFileSync(path.join(dir, 'release.json'), JSON.stringify({ commit, builtAt }) + '\n');
    },
  };
}
