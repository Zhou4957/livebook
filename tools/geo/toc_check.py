#!/usr/bin/env python3
"""地理各册的目录（public/books/dili-*/book.json）逐条对课本核对：python3 tools/geo/toc_check.py [书 id…]

目录的章节名来自平台的目录树，页码是脚本按标题文字找的，两样都可能和课本对不上（短标题“土壤”“地质灾害”会先在章首页的导语里出现）。
这里拿课本 PDF 里排成大字的标题当依据：
  1. 目录里的每一章、每一节、每个“问题研究”“跨学科主题学习”、附录都有页码，那一页上确实有这个标题，名字一字不差；
  2. 课本里的每个大标题，目录里都有，不多也不少；
  3. 每张活页写的“第几章第几节 节名”在目录里找得到，活页所在的页落在这一节里。
要有课本 PDF（pdf/地理/人教版/），没有的那一册跳过。
"""
import json
import re
import sys
from pathlib import Path

import fitz  # PyMuPDF

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from pdf_paths import pdf_path  # noqa: E402

BOOKS = ["dili-7s", "dili-8s", "dili-8x", "dili-bx1", "dili-bx2", "dili-xb1", "dili-xb2"]
NUM = "一二三四五六七八九十"


def norm(s):
    s = re.sub(r"[\s 　`]+", "", s)
    return re.sub(r"[—–─-]+", "—", s)          # 课本里的破折号有时排成一个、有时两个


def big_spans(page):
    out = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for s in line["spans"]:
                if s["text"].strip() and s["size"] >= 13.5:
                    out.append((s["size"], s["bbox"][1], s["bbox"][0], s["text"].strip()))
    return out


def headings(doc, first):
    """课本里的大标题：[(页的序号, 种类, 归一后的全名)]，种类是 章 / 节 / 问题研究 / 跨学科。"""
    found = []
    for i in range(first, doc.page_count):
        spans = big_spans(doc[i])
        if not spans:
            continue
        sizes = [s[0] for s in spans]
        joined = norm("".join(s[3] for s in spans))
        # 章：一页上有特大号的章名，同页有“第 X 章”
        m = re.search(rf"第([{NUM}]+)章", joined)
        if m and max(sizes) >= 30:
            name = norm("".join(dict.fromkeys(s[3] for s in spans if s[0] >= 30)))
            name = re.sub(rf"^第[{NUM}]+章", "", name)          # 高中的“第一章”和章名排成一样大
            found.append((i, "章", f"第{m.group(1)}章{name}"))
            continue
        for size, y, x, text in spans:
            t = norm(text)
            if size >= 20 and re.fullmatch(rf"第[{NUM}]+节", t):
                near = sorted((s for s in spans if s[0] >= 20 and s[3].strip() != text and abs(s[1] - y) < size * 2.2), key=lambda s: (round(s[1] / 8), s[2]))
                found.append((i, "节", t + norm("".join(s[3] for s in near))))
            elif size >= 20 and t == "问题研究":
                found.append((i, "问题研究", "问题研究"))          # 题目排成小一号、常折行，名字另用整页文字核对
            elif t == "跨学科主题学习" and not any(f[0] == i for f in found):
                title = [s for s in spans if s[0] >= 20]
                if title:
                    found.append((i, "跨学科", "【跨学科主题学习】" + norm("".join(s[3] for s in title))))
    return found


def check(book_id):
    pdf = pdf_path(book_id)
    if not pdf.is_file():
        print(f"– {book_id}：没有课本 PDF，跳过")
        return 0
    manifest = json.loads((ROOT / "public" / "books" / book_id / "book.json").read_text(encoding="utf-8"))
    doc = fitz.open(pdf)
    off = manifest["pageOffset"]
    real = headings(doc, 5)
    by_page = {}
    for i, kind, name in real:
        by_page.setdefault(i, []).append((kind, name))
    bad, used = [], set()
    entries = []
    for ch in manifest["chapters"]:
        entries.append(("章", ch["title"], ch.get("page")))
        entries += [("节", s["title"], s.get("page")) for s in ch["sections"]]
    for level, title, page in entries:
        if page is None:
            bad.append(f"「{title}」没有页码")
            continue
        here = by_page.get(page, [])
        want = norm(title)
        if want.startswith("附录"):          # 附录的题目排成小字的页眉，按整页文字核对
            ok = want in norm(doc[page].get_text())[:80] and (page == 0 or want not in norm(doc[page - 1].get_text())[:80])
        elif want.startswith("问题研究"):
            ok = any(k == "问题研究" for k, _ in here) and want[4:] in norm(doc[page].get_text())
        else:
            ok = any(name == want for _, name in here)
        if ok:
            used.add(page)
        else:
            where = next((i for i, _, name in real if name == want), None)
            bad.append(f"「{title}」写的是第 {page - off} 页，" + (f"课本在第 {where - off} 页" if where is not None else f"那一页的大标题是 {[n for _, n in here] or '（没有）'}，课本里也没有同名的大标题"))
    for i, kind, name in real:
        if i not in used:
            bad.append(f"课本第 {i - off} 页的「{name}」目录里没有")
    # 活页挂的章节
    books = json.loads((ROOT / "src" / "content" / "books.json").read_text(encoding="utf-8"))
    content = books.get(book_id, {})
    spots = {s["lesson"]: s["page"] for s in content.get("spots", [])}
    flat = []          # (章名, 节名, 起始页)
    for ch in manifest["chapters"]:
        if not ch["sections"]:          # “跨学科主题学习”自己占一章、下面没有节
            flat.append((ch["title"], ch["title"], ch.get("page")))
        for s in ch["sections"]:
            flat.append((ch["title"], s["title"], s.get("page")))
    for lesson, info in content.get("lessons", {}).items():
        sec = info.get("sec")
        if not sec:
            continue
        want = norm(sec).replace("【", "").replace("】", "")          # 高中写“第三章第一节 水循环”，初中只写节名
        hit = [k for k, (c, s, p) in enumerate(flat) if want in (norm(c.split(" ")[0] + s), norm(s).replace("【", "").replace("】", ""))]
        if not hit:
            bad.append(f"活页 {lesson} 写的「{sec}」在目录里找不到")
            continue
        k = hit[0]
        start = flat[k][2]
        end = next((p for _, _, p in flat[k + 1:] if p is not None), manifest["pageCount"])
        page = spots.get(lesson)
        if page is not None and start is not None and not (start <= page < end):          # spots 里的页是书页图的序号，和目录里的一样
            bad.append(f"活页 {lesson} 在第 {page - off} 页，不在「{sec}」（第 {start - off}–{end - off - 1} 页）里")
    print(("✓" if not bad else "✗") + f" {book_id} {manifest['title']}：目录 {len(entries)} 条，课本大标题 {len(real)} 个" + ("" if not bad else f"，{len(bad)} 处对不上"))
    for b in bad:
        print("    " + b)
    return len(bad)


if __name__ == "__main__":
    total = sum(check(b) for b in (sys.argv[1:] or BOOKS))
    sys.exit(1 if total else 0)
