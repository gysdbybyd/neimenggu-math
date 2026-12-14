"use strict";

const icons = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book: '<path d="M12 6c-3-3-7-3-9-2v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 2Zm0 0v14"/>',
  repeat: '<path d="M4 11a8 8 0 0 1 13-5l3 3m0-5v5h-5M20 13a8 8 0 0 1-13 5l-3-3m0 5v-5h5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6m4 4 2-2"/>',
  stats: '<path d="M3 4v16h18M8 15v-3m5 3V8m5 7V5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5"/>',
  trend: '<path d="M3 4v16h18M5 15l5-5 4 3 6-7m-5 0h5v5"/>',
  tangent: '<path d="M3 4v16h18M5 17c6 0 10-3 13-12M5 19 20 8"/>',
  integral: '<path d="M17 4c-2-2-5-1-5 2l-1 12c0 3-3 4-5 2"/>',
  cube: '<path d="m12 3 8 4v10l-8 4-8-4V7l8-4Zm0 9 8-5M4 7l8 5v9"/>',
  branch: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 12h4c4 0 3-7 6-7m-6 7c4 0 3 7 6 7"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  pencil: '<path d="m14 5 5 5M4 20l1-5L16 4c1-1 2-1 3 0l1 1c1 1 1 2 0 3L9 19l-5 1Z"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
};

const navItems = [
  ["home", "学习首页", "首页", "home"],
  ["chapters", "知识章节", "章节", "book"],
  ["wrong", "错题本", "错题", "repeat"],
  ["mock", "模拟考试", "模考", "timer"],
  ["progress", "学习进度", "进度", "stats"],
];
const lessonTitles = Object.fromEntries(CHAPTERS.map(ch => [ch.id, ch]));
const trackNames = { I: "高数Ⅰ", II: "高数Ⅱ" };
const storageKey = "neimenggu-math-v1";
const mockMinutes = 40;
const main = document.querySelector("#main");
let state = readState();
let session = null;
let confirmMock = false;
let resultIndex = 0;
let graphObserver = null;

function freshTrack() {
  return { active: null, papers: [] };
}
function readState() {
  const blank = { track: "I", learned: {}, attempts: {}, wrong: {}, tracks: { I: freshTrack(), II: freshTrack() } };
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value?.tracks?.I && value?.tracks?.II && value.learned && value.attempts && value.wrong && Object.hasOwn(trackNames, value.track)) {
      return value;
    }
    localStorage.setItem(storageKey, JSON.stringify(blank));
  } catch {
    document.querySelector("#storage-note").hidden = false;
  }
  return blank;
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    document.querySelector("#storage-note").hidden = false;
  }
}
function html(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}
function tile(name, tone = "") {
  return `<span class="tile ${tone}">${icon(name)}</span>`;
}
function link(label, route, style = "") {
  return `<a class="button ${style}" href="#${route}">${label}</a>`;
}
function action(label, name, style = "", value = "") {
  return `<button type="button" class="button ${style}" data-do="${name}" data-value="${html(value)}">${label}</button>`;
}
function external(label, url) {
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
function announce(message) {
  document.querySelector("#announcer").textContent = message;
}
function go(hash) {
  if (location.hash === "#" + hash) render();
  else location.hash = hash;
}
function visibleChapters() {
  return CHAPTERS.filter(ch => !ch.only || ch.only === state.track);
}
function visibleQuestion(id) {
  const q = QUESTION_BANK[id];
  return q && (!lessonTitles[q.chapter].only || lessonTitles[q.chapter].only === state.track)
    && (!id.startsWith("m") || MOCKS[state.track].includes(id));
}
function currentTrack() {
  return state.tracks[state.track];
}
function head(title, text, context = "") {
  return `<header class="page-head">${context ? `<p class="eyebrow">${context}</p>` : ""}<h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</header>`;
}
function renderNav(page) {
  const nav = ["lesson", "practice"].includes(page) ? "chapters" : page === "result" ? "mock" : page === "retry" ? "wrong" : page;
  for (const id of ["side-nav", "mobile-nav"]) {
    document.getElementById(id).innerHTML = navItems.map(([key, full, short, glyph]) =>
      `<a href="#${key}"${key === nav ? ' aria-current="page"' : ""}>${icon(glyph)}${id === "side-nav" ? full : short}</a>`
    ).join("");
  }
  const sources = document.getElementById("side-sources");
  sources.innerHTML = `${icon("info")}考试范围与资料`;
  if (nav === "sources") sources.setAttribute("aria-current", "page");
  else sources.removeAttribute("aria-current");
  document.getElementById("tracks").innerHTML = Object.entries(trackNames).map(([key, name]) =>
    `<button type="button" data-track="${key}" aria-pressed="${state.track === key}" title="${key === "I" ? "理工类1" : "理工类2"}">${name}</button>`
  ).join("");
}
function stats() {
  const chapters = visibleChapters();
  const exerciseIds = chapters.flatMap(ch => QUESTION_SETS[ch.id].map(q => q.id));
  return {
    studied: chapters.filter(ch => state.learned[ch.id]).length,
    chapterCount: chapters.length,
    practiced: exerciseIds.filter(id => state.attempts[id]).length,
    total: exerciseIds.length,
    correct: exerciseIds.filter(id => state.attempts[id]?.correct).length,
    mistakes: Object.keys(state.wrong).filter(visibleQuestion).length,
  };
}
function statCard(glyph, tone, value, label) {
  return `<div class="stat">${tile(glyph, tone)}<div><strong>${value}</strong><span>${label}</span></div></div>`;
}
function chapterCards() {
  return visibleChapters().map(ch => {
    const practiced = QUESTION_SETS[ch.id].filter(q => state.attempts[q.id]).length;
    const badge = state.learned[ch.id] ? "已读完" : ch.tier;
    const tone = state.learned[ch.id] || ch.tier === "优先练" ? "green" : ch.only ? "gold" : "";
    return `<a class="chapter-card" href="#lesson/${ch.id}">${tile(ch.icon, ch.tone)}<span class="chapter-info"><b>${ch.title}</b><small>${ch.summary} · ${practiced}/${QUESTION_SETS[ch.id].length} 题</small></span><span class="pill ${tone}">${badge}</span>${icon("chevron")}</a>`;
  }).join("");
}
function homePage() {
  const { studied, chapterCount, practiced, mistakes } = stats();
  const next = visibleChapters().find(ch => !state.learned[ch.id]) || lessonTitles.integrals;
  const started = studied || practiced;
  return `<section class="hero" aria-labelledby="hero-title">
    <canvas class="hero-art" aria-hidden="true"></canvas>
    <div class="hero-copy"><p class="eyebrow">内蒙古专升本 · ${trackNames[state.track]}</p>
    <h1 id="hero-title">从基础学起<br>把高数学明白</h1>
    <p>先补代数，再学极限、导数和积分。每一章都有例题步骤，学完就能动手练。</p>
    <div class="actions">${link(started ? "继续学习" : "从零开始", "lesson/" + next.id, "mint")}${link("开始章节练习", "chapters", "ghost")}</div></div>
  </section>
  <section class="stats" aria-label="学习概况">
    ${statCard("book", "", `${studied}/${chapterCount}`, "读完章节")}
    ${statCard("pencil", "blue", practiced, "已练题目")}
    ${statCard("repeat", "gold", mistakes, "待复习错题")}
  </section>
  <div class="columns">
    <section><div class="section-head"><h2>知识章节</h2><p>${chapterCount} 章 · ${trackNames[state.track]}</p></div><div class="chapter-list">${chapterCards()}</div></section>
    <aside class="rail" aria-label="复习顺序和考纲">
      <section class="panel focus-panel"><p class="eyebrow">备考顺序</p><h2>先练这四类</h2>
        <ol class="focus-list"><li><span>01</span><a href="#lesson/limits">极限计算与分段连续</a></li><li><span>02</span><a href="#lesson/derivative">求导、微分与切线</a></li><li><span>03</span><a href="#lesson/applications">单调性、极值与最值</a></li><li><span>04</span><a href="#lesson/integrals">不定积分、定积分与面积</a></li></ol>
        <p class="muted"><small>参考 2025 年公开考情复盘与考试说明。</small></p>
        <a class="text-link" href="#sources">查看考点来源</a>
      </section>
      <section class="panel"><h2>我的模拟考试</h2><p class="muted">40 分钟，20 道原创题。交卷后看逐题解析。</p><div class="actions">${link(currentTrack().active ? "继续答卷" : "查看模考", "mock", "secondary small")}</div></section>
    </aside>
  </div>`;
}
function lessonPage(ch) {
  return `<div class="reading"><a class="text-link" href="#chapters">全部章节</a>
    ${head(ch.title, ch.intro, ch.tier)}
    <div class="lesson-grid">${ch.lessons.map(([title, description, formula]) =>
      `<section class="panel"><h2>${title}</h2><p>${html(description)}</p><p class="formula">${html(formula)}</p></section>`
    ).join("")}</div>
    <section><h2>例题解析</h2><div class="example-list">${ch.examples.map(([prompt, steps], index) =>
      `<details ${index === 0 ? "open" : ""}><summary>${html(prompt)}</summary><ol>${steps.map(step => `<li>${html(step)}</li>`).join("")}</ol></details>`
    ).join("")}</div></section>
    <p class="callout"><strong>容易出错的地方</strong>　${ch.tip}</p>
    <div class="actions">
      ${action(state.learned[ch.id] ? "已标记读完" : "标记读完", "learn", "secondary", ch.id)}
      ${link(`开始章节练习 · ${QUESTION_SETS[ch.id].length} 题`, "practice/" + ch.id)}
    </div></div>`;
}
function answerExists(value) {
  return value !== undefined && String(value).trim() !== "";
}
function parseNumber(value) {
  const cleaned = String(value ?? "").normalize("NFKC").replace(/[−–]/g, "-").replaceAll("⁄", "/").trim();
  const format = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  const parts = cleaned.split("/").map(part => part.trim());
  if (parts.length > 2 || !parts.every(part => format.test(part))) return NaN;
  return parts.length === 1 ? Number(parts[0]) : Number(parts[0]) / Number(parts[1]);
}
function correct(q, value) {
  if (!answerExists(value)) return false;
  if (q.options) return value === q.answer;
  const number = parseNumber(value);
  return Number.isFinite(number) && Math.abs(number - q.answer) <= 0.00005 * Math.max(1, Math.abs(q.answer));
}
function record(q, value) {
  const right = correct(q, value);
  state.attempts[q.id] = { correct: right, count: (state.attempts[q.id]?.count ?? 0) + 1 };
  if (right) delete state.wrong[q.id];
  else state.wrong[q.id] = { count: (state.wrong[q.id]?.count ?? 0) + 1, last: Date.now(), value: value ?? "" };
  return right;
}
function answerText(q, value) {
  if (!answerExists(value)) return "未作答";
  if (q.options) return q.options[value] ?? "未作答";
  if (typeof value === "number" && Math.abs(value - 1/6) < 1e-10) return "1/6";
  if (typeof value === "number" && Math.abs(value - 2/15) < 1e-10) return "2/15";
  return String(value);
}
function feedback(q, value) {
  const right = correct(q, value);
  return `<div class="feedback${right ? "" : " wrong"}" id="feedback" tabindex="-1">
    <strong>${right ? "答对了" : `正确答案　${html(answerText(q, q.answer))}`}</strong><p>${html(q.explanation)}</p>
  </div>`;
}
function questionBody(q, value, locked = false) {
  return `<p class="eyebrow">${q.options ? (q.options === yesNo ? "判断题" : "单选题") : "数字填空"} · ${q.topic}</p>
    <h2 id="question-title">${html(q.prompt)}</h2>
    ${q.options ? `<div class="options" role="group" aria-labelledby="question-title">${q.options.map((option, index) => {
      const answerClass = locked ? index === q.answer ? " correct" : value === index ? " wrong" : "" : "";
      return `<button type="button" class="option${answerClass}" aria-pressed="${value === index}" data-option="${index}" ${locked ? "disabled" : ""}><span>${String.fromCharCode(65 + index)}.</span>${html(option)}</button>`;
    }).join("")}</div>` : `<label class="numeric">填写数字或分数
      <input type="text" id="numeric" autocomplete="off" aria-describedby="number-hint" maxlength="60" value="${html(value ?? "")}" ${locked ? "disabled" : ""}>
      <small id="number-hint">例如 -3、0.5、1/6。用小数时请保留至少五位有效数字。</small>
    </label>`}`;
}
function exercisePage(ch, retryId) {
  const key = retryId ?? ch.id;
  if (session?.key !== key) {
    session = { key, ids: retryId ? [retryId] : QUESTION_SETS[ch.id].map(q => q.id), index: 0, value: undefined, answered: false, score: 0, done: false };
  }
  const { ids, index, value, answered, score, done } = session;
  const context = retryId ? "错题重做" : "原创章节练习";
  if (done) {
    return `<div class="reading">${head("本轮练习完成", ch.title, context)}
      <section class="panel"><p class="score">${score}/${ids.length}</p><p class="muted">本轮答对题数。答错的题已收进错题本。</p>
      <div class="actions">${action("再练一轮", "restart", "secondary")}${link("打开错题本", "wrong")}${link("返回知识点", "lesson/" + ch.id, "secondary")}</div></section></div>`;
  }
  const q = QUESTION_BANK[ids[index]];
  return `<div class="reading">${head(retryId ? "重做错题" : ch.title, `第 ${index + 1} / ${ids.length} 题`, context)}
    <form class="question" id="practice-form">${questionBody(q, value, answered)}
      ${answered ? feedback(q, value) : ""}
      <div class="actions">${answered
        ? retryId ? link("返回错题本", "wrong") : action(index + 1 === ids.length ? "查看本轮结果" : "下一题", "next")
        : '<button type="submit" class="button" id="check-answer" disabled>核对答案</button>'}
        ${link(retryId ? "回本章知识点" : "返回知识点", "lesson/" + ch.id, "secondary")}</div>
    </form></div>`;
}
function wrongPage() {
  const entries = Object.entries(state.wrong).filter(([id]) => visibleQuestion(id)).sort((a, b) => b[1].last - a[1].last);
  return `<div class="reading">${head("错题本", "练习与模拟的错题会自动收录，重做答对后移出。", trackNames[state.track])}
    ${entries.length ? `<div class="stack">${entries.map(([id, item]) => {
      const q = QUESTION_BANK[id];
      return `<article class="panel"><p class="eyebrow">${lessonTitles[q.chapter].title} · ${q.topic}</p>
        <h2>${html(q.prompt)}</h2><p class="muted">最近作答：${html(answerText(q, item.value))}　累计未答对 ${item.count} 次</p>
        <div class="actions">${link("重做此题", "retry/" + id)}${link("复习知识点", "lesson/" + q.chapter, "secondary")}</div></article>`;
    }).join("")}</div>` : `<section class="panel"><h2>没有待复习的错题</h2><p class="muted">完成一组章节练习后，可以在这里回顾易错题。</p><div class="actions">${link("去练习", "chapters")}</div></section>`}</div>`;
}
function mockPage() {
  const active = currentTrack().active;
  const papers = currentTrack().papers;
  const ids = MOCKS[state.track];
  if (!active) return `<div class="reading">${head("模拟考试", `${trackNames[state.track]} · 40 分钟 · 20 题 · 满分 100 分`, "原创限时练习")}
    <section class="panel"><h2>${trackNames[state.track]}基础模拟卷</h2>
      <p>${state.track === "I" ? "包含一元微积分、空间解析几何和常微分方程。" : "包含函数极限、导数与微分、导数应用和积分。"}选择、判断和数字填空均可自动评分。每题 5 分。</p>
      <p class="muted">建议在草稿纸上写过程。计时从开考开始，退出页面后继续，时间到自动交卷。</p>
      <div class="actions">${action("开始计时", "start-mock")}${papers.length ? action("查看最近结果", "result", "secondary", 0) : ""}</div>
    </section></div>`;
  const q = QUESTION_BANK[ids[active.index]];
  const answered = ids.filter(id => answerExists(active.answers[id])).length;
  return `<div class="reading">${head("模拟考试", `原创练习卷 · ${trackNames[state.track]}`)}
    <section class="panel"><div class="section-head"><h2>已答 <span id="answered-count">${answered}</span>/${ids.length} 题</h2><span class="timer" id="timer" aria-label="剩余时间"></span></div>
      <div class="question-map" aria-label="答题卡">${ids.map((id, index) =>
        `<button type="button" data-do="jump" data-value="${index}" aria-label="第 ${index + 1} 题" class="${answerExists(active.answers[id]) ? "answered " : ""}${index === active.index ? "current" : ""}" ${index === active.index ? 'aria-current="step"' : ""}>${index + 1}</button>`
      ).join("")}</div>
    </section>
    <section class="question" style="margin-top:12px">
      <p class="muted">第 ${active.index + 1} / ${ids.length} 题</p>
      ${questionBody(q, active.answers[q.id])}
      <div class="actions">
        ${active.index > 0 ? action("上一题", "jump", "secondary", active.index - 1) : ""}
        ${active.index + 1 < ids.length ? action("下一题", "jump", "", active.index + 1) : ""}
        ${action("交卷", "ask-submit", active.index + 1 < ids.length ? "secondary" : "")}
      </div>
      ${confirmMock ? `<div class="callout" id="submit-box" tabindex="-1"><p>已答 ${answered} 题，剩余 ${ids.length - answered} 题未答。确认交卷后出分。</p><div class="actions">${action("确认交卷", "finish-mock")}${action("继续答题", "cancel-submit", "secondary")}</div></div>` : ""}
    </section></div>`;
}
function finishMock(track, expired) {
  const stored = state.tracks[track];
  const active = stored.active;
  if (!active) return;
  const ids = MOCKS[track];
  let score = 0;
  for (const id of ids) if (record(QUESTION_BANK[id], active.answers[id])) score += 5;
  stored.papers.unshift({ score, expired, time: Date.now(), answers: active.answers });
  stored.papers = stored.papers.slice(0, 20);
  stored.active = null;
  confirmMock = false;
  resultIndex = 0;
  save();
}
function resultPage() {
  const paper = currentTrack().papers[resultIndex];
  if (!paper) return mockPage();
  return `<div class="reading">${head("模考结果", `${trackNames[state.track]} · ${paper.expired ? "时间到自动交卷" : "已交卷"}`, "原创限时练习")}
    <section class="panel"><p class="score">${paper.score}/100</p><p>答对 ${paper.score / 5}/20 题</p>
      <div class="actions">${link("复习错题", "wrong")}${link("返回模考", "mock", "secondary")}</div></section>
    <div class="panel" style="margin-top:12px"><h2>逐题解析</h2>
      ${MOCKS[state.track].map((id, index) => {
        const q = QUESTION_BANK[id];
        const value = paper.answers[id];
        return `<details class="result-review"><summary>${index + 1}. ${q.topic} · ${correct(q, value) ? "正确" : answerExists(value) ? "有误" : "未答"}</summary>
          <p><strong>${html(q.prompt)}</strong></p><p>你的答案　${html(answerText(q, value))}</p>
          <p>参考答案　${html(answerText(q, q.answer))}</p><p>${html(q.explanation)}</p></details>`;
      }).join("")}</div></div>`;
}
function progressPage() {
  const { studied, chapterCount, practiced, total, correct: right, mistakes } = stats();
  const papers = currentTrack().papers;
  return `<div class="reading">${head("学习进度", "记录保存在当前设备的浏览器。换设备或浏览器后需要重新积累。", trackNames[state.track])}
    <div class="stats">
      ${statCard("book", "", `${studied}/${chapterCount}`, "读完章节")}
      ${statCard("pencil", "blue", `${practiced}/${total}`, "已练章节题")}
      ${statCard("check", "gold", practiced ? Math.round(right / practiced * 100) + "%" : "—", "最近作答正确率")}
    </div>
    <div class="stack">
      <section class="panel"><h2>章节练习完成度</h2>${visibleChapters().map(ch => {
        const size = QUESTION_SETS[ch.id].length;
        const used = QUESTION_SETS[ch.id].filter(q => state.attempts[q.id]).length;
        return `<div class="progress-row"><a href="#lesson/${ch.id}">${ch.title}</a><small>${state.learned[ch.id] ? "已读完 · " : ""}${used}/${size} 题</small><progress max="${size}" value="${used}" aria-label="${ch.title}练习完成度"></progress></div>`;
      }).join("")}<div class="actions">${link(`待复习错题 · ${mistakes} 题`, "wrong", "secondary")}</div></section>
      <section class="panel"><h2>模考记录</h2>
        ${papers.length ? papers.map((paper, index) => `<div class="progress-row"><p>${new Date(paper.time).toLocaleString("zh-CN")} · ${paper.score} 分</p>${action("查看解析", "result", "secondary small", index)}</div>`).join("") : '<p class="muted">完成一套模拟卷后，这里会显示分数和解析。</p>'}
      </section>
    </div></div>`;
}
function sourcesPage() {
  return `<div class="reading">${head("考试范围与资料来源", "查阅日期 2026 年 12 月 14 日。适用于内蒙古普通专升本备考。")}
    <div class="stack">
      <section class="panel"><h2>高数Ⅰ和高数Ⅱ怎么选</h2>
        <p>理工类1对应高数Ⅰ，理工类2对应高数Ⅱ。两科考试说明均列为 150 分钟、满分 100 分的闭卷笔试。请按报考年度专业指导目录确认类别。</p>
        <ul class="source-list">
          <li><strong>高数Ⅰ</strong>　一元微积分约 80 分，空间解析几何和常微分方程各约 10 分。2027 年公开转载说明列出向量平行与垂直的判定。2027 官网附件本次未直接取得，按公开转载和旧版正文核对。<br>${external("2027 官网附件入口", SOURCES.currentI)} · ${external("2027 公开转载", SOURCES.mirrorI)} · ${external("2023 版考试说明转载 PDF", SOURCES.priorI)}</li>
          <li><strong>高数Ⅱ</strong>　函数极限、导数微分、导数应用、积分各 25 分。已核对 2025 官网正文；2027 年范围保持不变的说法已核对公开转载，2027 官网附件本次未直接取得。<br>${external("2025 官网考试说明", SOURCES.officialII)} · ${external("2027 官网附件入口", SOURCES.currentII)} · ${external("2027 公开转载", SOURCES.mirrorII)}</li>
        </ul>
      </section>
      <section class="panel"><h2>为什么先练这些考点</h2>
        <p>2025 年考后复盘公开列出了极限计算、分段连续与间断、切线、单调和极值、定积分应用等考点。基础薄弱可先补代数，再按照极限、导数、导数应用、积分的顺序练；高数Ⅰ再加练微分方程通解。</p>
        <ul class="source-list">
          <li><strong>2025</strong>　已核对机构考情文章中的考点描述，未取得可验证的完整原卷。<br>${external("新东方 2025 考后复盘", SOURCES.review25)}</li>
          <li><strong>2023–2024</strong>　2023 有高数Ⅰ第三方题图回顾，2024 找到资料目录。来源或题目未核实，暂不据此计算频率。<br>${external("2023 题图回顾", SOURCES.past23)} · ${external("2024 资料目录", SOURCES.past24)}</li>
          <li><strong>2026</strong>　找到机构展示部分相似习题的转发页。来源和真题对应关系未核实，暂不用于考点统计。<br>${external("2026 考后对照片段", SOURCES.past26)}</li>
        </ul>
        <p class="callout">站内例题、章节题和模拟卷均为原创，模拟卷采用站内的 40 分钟练习设置。优先顺序来自可查考情与大纲，现有样本不足以做多年真题频次统计。</p>
      </section>
    </div></div>`;
}

function route() {
  const [page, id] = (location.hash.slice(1) || "home").split("/");
  return { page, id };
}
function expirePapers() {
  const expired = Object.keys(trackNames).filter(key => state.tracks[key].active?.deadline <= Date.now());
  for (const key of expired) finishMock(key, true);
  return expired.includes(state.track);
}
function render({ focus = false } = {}) {
  let { page, id } = route();
  const expired = expirePapers();
  if (expired && page === "mock") {
    history.replaceState(null, "", "#result");
    page = "result";
  }
  if (!["practice", "retry"].includes(page)) session = null;
  if (page !== "mock") confirmMock = false;
  const chapter = Object.hasOwn(lessonTitles, id) ? lessonTitles[id] : null;
  const validChapter = chapter && (!chapter.only || chapter.only === state.track);
  const pages = {
    home: homePage,
    chapters: () => `<div class="reading">${head("知识章节", "按照自己的基础选择起点。每章可以先读例题，再做原创练习。", trackNames[state.track])}<div class="chapter-list">${chapterCards()}</div></div>`,
    lesson: () => validChapter ? lessonPage(chapter) : unavailable(),
    practice: () => validChapter ? exercisePage(chapter) : unavailable(),
    retry: () => visibleQuestion(id) ? exercisePage(lessonTitles[QUESTION_BANK[id].chapter], id) : unavailable(),
    wrong: wrongPage,
    mock: mockPage,
    result: resultPage,
    progress: progressPage,
    sources: sourcesPage,
  };
  renderNav(page);
  main.innerHTML = Object.hasOwn(pages, page) ? pages[page]() : unavailable();
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  const h1 = main.querySelector("h1");
  document.title = page === "home" ? "升本数学 · 内蒙古专升本学习站" : `${h1.textContent} · 升本数学`;
  const check = document.getElementById("check-answer");
  if (check) check.disabled = !answerExists(session.value);
  setupGraph();
  paintTimer();
}
function unavailable() {
  return `<div class="reading">${head("当前章节不可用", "请在所选科目的章节列表中继续学习。")} ${link("查看章节", "chapters")}</div>`;
}
function setupGraph() {
  graphObserver?.disconnect();
  const canvas = main.querySelector(".hero-art");
  if (!canvas) return;
  drawGraph(canvas);
  if ("ResizeObserver" in window) {
    graphObserver = new ResizeObserver(() => drawGraph(canvas));
    graphObserver.observe(canvas);
  }
}
function drawGraph(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(canvas.width / 500, canvas.height / 280);
  const origin = { x: 64, y: 221 };
  const curve = x => 208 - 30 * x + 34 * x ** 2 - 13.3 * x ** 3;
  const xx = x => origin.x + x * 78;
  const a = .9;
  const b = 3.35;
  const fade = ctx.createLinearGradient(0, 0, 500, 0);
  fade.addColorStop(0, "#80a0bf00");
  fade.addColorStop(.38, "#779abd35");
  fade.addColorStop(1, "#779abd44");
  ctx.strokeStyle = fade;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 14; x < 500; x += 26) { ctx.moveTo(x, 0); ctx.lineTo(x, 280); }
  for (let y = 13; y < 280; y += 26) { ctx.moveTo(0, y); ctx.lineTo(500, y); }
  ctx.stroke();
  ctx.strokeStyle = "#86a3c2a0";
  ctx.beginPath();
  ctx.moveTo(42, origin.y); ctx.lineTo(458, origin.y);
  ctx.moveTo(origin.x, 246); ctx.lineTo(origin.x, 39);
  ctx.moveTo(452, 217); ctx.lineTo(458, 221); ctx.lineTo(452, 225);
  ctx.moveTo(60, 45); ctx.lineTo(64, 39); ctx.lineTo(68, 45);
  ctx.stroke();
  const fill = ctx.createLinearGradient(0, 75, 0, 221);
  fill.addColorStop(0, "#94f8d780");
  fill.addColorStop(1, "#94f8d71a");
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(xx(a), origin.y);
  for (let x = a; x < b; x += .025) ctx.lineTo(xx(x), curve(x));
  ctx.lineTo(xx(b), curve(b)); ctx.lineTo(xx(b), origin.y); ctx.closePath(); ctx.fill();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = "#9cf4d9b8";
  ctx.beginPath();
  for (const x of [a, b]) { ctx.moveTo(xx(x), curve(x)); ctx.lineTo(xx(x), origin.y); }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#9cf4d9";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(xx(0), curve(0));
  for (let x = .02; x < 3.7; x += .02) ctx.lineTo(xx(x), curve(x));
  ctx.stroke();
  ctx.fillStyle = "#bbf8e5";
  for (const x of [a, b]) { ctx.beginPath(); ctx.arc(xx(x), curve(x), 4, 0, 2 * Math.PI); ctx.fill(); }
  ctx.font = "italic 17px Georgia";
  ctx.fillText("a", xx(a) - 4, 242); ctx.fillText("b", xx(b) - 4, 242);
  ctx.fillText("x", 466, 225); ctx.fillText("y", 60, 30);
  ctx.font = "italic 23px Georgia";
  ctx.fillText("y = f(x)", 369, 53);
  ctx.fillStyle = "#d0f8eb";
  ctx.font = "italic 24px Georgia";
  ctx.fillText("∫  f(x) dx", 183, 190);
}
function paintTimer() {
  const target = document.getElementById("timer");
  const active = currentTrack().active;
  if (!target || !active) return;
  const remaining = Math.max(0, Math.ceil((active.deadline - Date.now()) / 1000));
  const seconds = String(remaining % 60).padStart(2, "0");
  target.textContent = `${Math.floor(remaining / 60)}:${seconds}`;
  target.classList.toggle("urgent", remaining < 60);
}
function tick() {
  const expired = expirePapers();
  if (expired && route().page === "mock") {
    go("result");
    announce("模拟考试时间到，试卷已自动提交。");
  } else paintTimer();
}
function setAnswer(value) {
  const { page } = route();
  const active = currentTrack().active;
  if (page === "mock" && active) {
    if (active.deadline <= Date.now()) { tick(); return; }
    const ids = MOCKS[state.track];
    active.answers[ids[active.index]] = value;
    save();
    document.getElementById("answered-count").textContent = ids.filter(id => answerExists(active.answers[id])).length;
    main.querySelector(".question-map .current")?.classList.toggle("answered", answerExists(value));
    if (confirmMock) {
      confirmMock = false;
      document.getElementById("submit-box")?.remove();
    }
  } else if (session && !session.answered) {
    session.value = value;
    document.getElementById("check-answer").disabled = !answerExists(value);
  }
}
function chooseTrack(key) {
  if (key === state.track) return;
  state.track = key;
  session = null;
  confirmMock = false;
  resultIndex = 0;
  save();
  const { page, id } = route();
  if (page === "retry") go("wrong");
  else if (["lesson", "practice"].includes(page) && lessonTitles[id]?.only) go("chapters");
  else if (page === "result") go("mock");
  else render();
  announce(`已切换到${trackNames[key]}`);
}
document.addEventListener("click", event => {
  if (event.target.closest(".skip")) {
    event.preventDefault();
    main.focus();
    return;
  }
  const track = event.target.closest("[data-track]");
  if (track) chooseTrack(track.dataset.track);
  const option = event.target.closest("[data-option]");
  if (option) {
    setAnswer(Number(option.dataset.option));
    for (const item of main.querySelectorAll("[data-option]")) item.setAttribute("aria-pressed", String(item === option));
  }
  const button = event.target.closest("[data-do]");
  if (!button) return;
  const { do: name, value } = button.dataset;
  const active = currentTrack().active;
  switch (name) {
    case "learn":
      state.learned[value] = true;
      save();
      button.textContent = "已标记读完";
      announce("本章已标记读完");
      break;
    case "next":
      session.index += 1;
      session.value = undefined;
      session.answered = false;
      session.done = session.index >= session.ids.length;
      render({ focus: true });
      break;
    case "restart":
      session = null;
      render({ focus: true });
      break;
    case "start-mock":
      if (active) return;
      currentTrack().active = { deadline: Date.now() + mockMinutes * 60_000, index: 0, answers: {} };
      save();
      render({ focus: true });
      break;
    case "jump":
      if (!active) return;
      active.index = Number(value);
      confirmMock = false;
      save();
      render();
      main.querySelector('[aria-current="step"]')?.focus();
      break;
    case "ask-submit":
      confirmMock = true;
      render();
      document.getElementById("submit-box")?.focus();
      break;
    case "cancel-submit":
      confirmMock = false;
      render();
      main.querySelector('[data-do="ask-submit"]')?.focus();
      break;
    case "finish-mock":
      if (active) finishMock(state.track, active.deadline <= Date.now());
      go("result");
      break;
    case "result":
      resultIndex = Number(value);
      go("result");
      break;
  }
});
main.addEventListener("input", event => {
  if (event.target.id === "numeric") setAnswer(event.target.value);
});
main.addEventListener("submit", event => {
  if (event.target.id !== "practice-form") return;
  event.preventDefault();
  if (!session || session.answered || !answerExists(session.value)) return;
  const q = QUESTION_BANK[session.ids[session.index]];
  const input = document.getElementById("numeric");
  if (input && !Number.isFinite(parseNumber(session.value))) {
    input.setCustomValidity("请填写有效数字，或用 / 写分数。");
    input.reportValidity();
    input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
    return;
  }
  if (record(q, session.value)) session.score += 1;
  session.answered = true;
  save();
  render();
  document.getElementById("feedback")?.focus();
});
window.addEventListener("hashchange", () => render({ focus: true }));
window.addEventListener("storage", event => {
  if (event.key === storageKey) {
    state = readState();
    render();
  }
});
document.addEventListener("visibilitychange", tick);
setInterval(tick, 500);
render();
