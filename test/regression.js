"use strict";

const fs = require("fs");
const path = require("path");
const assert = require("assert");
const core = require("../dates-core");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log("ok  " + name);
  } catch (err) {
    failed += 1;
    console.log("fail  " + name);
    console.log("    " + err.message);
  }
}

function keysOf(block) {
  const keys = [];
  const re = /^\s{8}([A-Za-z0-9_]+):/gm;
  let m;
  while ((m = re.exec(block))) keys.push(m[1]);
  return keys;
}

check("timeline layout follows viewport", function () {
  assert.ok(html.indexOf("function layoutMetrics") !== -1);
  assert.ok(html.indexOf("function settleCaptions") !== -1);
  assert.ok(html.indexOf("function isPhoneTimeline") !== -1);
  assert.ok(html.indexOf("--cap-w") !== -1);
  assert.ok(html.indexOf("@media (max-width: 820px)") !== -1);
  assert.ok(html.indexOf("@media (max-width: 640px)") !== -1);
  assert.ok(html.indexOf("flex-direction: column") !== -1);
  assert.ok(html.indexOf("visualViewport") !== -1);
});

check("phone timeline shows a date on every node", function () {
  assert.ok(html.indexOf("isPhoneTimeline() || !isTickDay(g.date)") !== -1);
  assert.ok(html.indexOf("function layoutPhoneChrome") !== -1);
  assert.ok(/@media \(max-width: 640px\)[\s\S]*?\.month-pane \.caption time[\s\S]*?position:\s*static/.test(html));
  assert.ok(!/@media \(max-width: 640px\)[\s\S]*?\.month-pane \.caption time[\s\S]*?position:\s*sticky/.test(html));
});

check("phone setup overlay can show the full form", function () {
  assert.ok(html.indexOf("function layoutPhoneSetup") !== -1);
  assert.ok(html.indexOf("function hideSetup") !== -1);
  assert.ok(/@media \(max-width: 640px\)[\s\S]*?\.setup\s*\{[\s\S]*?padding:\s*128px/.test(html));
  assert.ok(/@media \(max-width: 640px\)[\s\S]*?\.setup\s*\{[\s\S]*?overflow-y:\s*auto/.test(html));
});

check("page can scroll while pointer is on the timeline", function () {
  assert.ok(html.indexOf("touch-action: pan-x pan-y") !== -1);
  assert.ok(html.indexOf("this.scrollLeft += event.deltaY") === -1);
  assert.ok(html.indexOf("Math.abs(event.deltaX) > Math.abs(event.deltaY)") !== -1);
});

check("caption list boxes follow orb status colors", function () {
  assert.ok(html.indexOf("--done-soft") !== -1);
  assert.ok(html.indexOf("--doing-soft") !== -1);
  assert.ok(html.indexOf("--todo-soft") !== -1);
  assert.ok(html.indexOf("caption-list-item.done") !== -1);
  assert.ok(html.indexOf("caption-list-item.doing") !== -1);
  assert.ok(html.indexOf('class="caption-list-item "') !== -1 || html.indexOf("caption-list-item \" + esc(g.status)") !== -1);
});

check("desktop shows a full caption list so text is not clipped", function () {
  assert.ok(html.indexOf("function captionListHtml") !== -1);
  assert.ok(html.indexOf("month-caption-list") !== -1);
  assert.ok(html.indexOf("caption-list-item") !== -1);
  assert.ok(html.indexOf(".node, .caption-list-item") !== -1);
  assert.ok(html.indexOf("@media (min-width: 641px)") !== -1);
  assert.ok(html.indexOf(".month-pane .node > .caption { display: none; }") !== -1);
  assert.ok(html.indexOf(".month-caption-list { display: none; }") !== -1);
  assert.ok(html.indexOf("function fitActivePaneHeight") !== -1);
  assert.ok(html.indexOf("overflow-y: visible") !== -1 || html.indexOf("overflow-x: clip") !== -1);
});

check("language toggle works during intro", function () {
  assert.ok(html.indexOf("body.help-open #navLang") !== -1);
  assert.ok(html.indexOf('document.body.classList.add("help-open")') !== -1);
  assert.ok(html.indexOf('document.body.classList.remove("help-open")') !== -1);
  assert.ok(/\.topbar\s*\{[\s\S]*?z-index:\s*100/.test(html));
});

check("page type is slightly larger", function () {
  assert.ok(/body\s*\{[\s\S]*?font-size:\s*1[78]px/.test(html));
  assert.ok(html.indexOf("font-size: 14px") !== -1);
  assert.ok(html.indexOf("font-size: 13px") !== -1);
});

check("html defaults to English", function () {
  assert.ok(html.indexOf('<html lang="en">') !== -1);
  assert.ok(html.indexOf('id="navLang"') !== -1);
  assert.ok(/id="navLang"[^>]*>中文</.test(html));
  assert.ok(html.indexOf('data-i18n="nav_how">How to use<') !== -1);
  assert.ok(html.indexOf('data-i18n="help_ack">Got it<') !== -1);
});

check("language packs have the same keys", function () {
  const enStart = html.indexOf("      en: {");
  const zhStart = html.indexOf("      zh: {");
  const enEnd = html.indexOf("      },", enStart);
  const zhEnd = html.indexOf("      }", zhStart);
  const enKeys = keysOf(html.slice(enStart, enEnd));
  const zhKeys = keysOf(html.slice(zhStart, zhEnd));
  assert.ok(enKeys.length > 40, "en keys " + enKeys.length);
  enKeys.forEach(function (k) {
    assert.ok(zhKeys.indexOf(k) !== -1, "zh missing " + k);
  });
  zhKeys.forEach(function (k) {
    assert.ok(enKeys.indexOf(k) !== -1, "en missing " + k);
  });
});

check("converted Beijing times include a clock", function () {
  const re = /summary: "([^"]*换成北京时间[^"]*)"/g;
  let m;
  const misses = [];
  while ((m = re.exec(html))) {
    const s = m[1];
    const hasClock = /\d{1,2}:\d{2}/.test(s) || /凌晨\s*\d+\s*点/.test(s);
    if (!hasClock) misses.push(s.slice(0, 60));
  }
  assert.ok(misses.length === 0, "missing clock: " + misses.join(" | "));
});

check("every template id has English copy and ITEM_SCOPE", function () {
  const start = html.indexOf("const TEMPLATES = {");
  const end = html.indexOf("const ITEM_SCOPE = {");
  assert.ok(start !== -1 && end > start, "TEMPLATES block missing");
  const block = html.slice(start, end);
  const ids = [];
  const re = /^\s+id: "([^"]+)"/gm;
  let m;
  while ((m = re.exec(block))) ids.push(m[1]);
  const unique = ids.filter(function (id, i) { return ids.indexOf(id) === i; });
  assert.ok(unique.length > 50, "template count " + unique.length);
  unique.forEach(function (id) {
    assert.ok(html.indexOf('"' + id + '": { name:') !== -1, "TASK_EN missing " + id);
    assert.ok(new RegExp('"' + id + '": \\{ (schools|systems):').test(html), "ITEM_SCOPE missing " + id);
  });
});

check("setup is grade first then region/schools XOR", function () {
  assert.ok(html.indexOf('id="gradeInput"') !== -1);
  assert.ok(html.indexOf('id="scopePicks"') !== -1);
  assert.ok(html.indexOf('id="regionBlock"') !== -1);
  assert.ok(html.indexOf('id="schoolBlock"') !== -1);
  assert.ok(html.indexOf("function setPickedScope") !== -1);
  assert.ok(html.indexOf("function collectSchoolItems") !== -1);
  assert.ok(html.indexOf("function qsMetaFromGrade") !== -1);
  assert.ok(html.indexOf("function buildMilestones(p, year)") !== -1);
  assert.ok(html.indexOf('setup_err_scope:') !== -1);
  assert.ok(html.indexOf("地区和学校只能选一种") !== -1);
  assert.ok(html.indexOf("You cannot choose both") !== -1);
  assert.ok(html.indexOf("helpLeadsToSetup") !== -1);
});

check("QS top 20 catalog has 20 schools and shared-system nodes", function () {
  const block = html.match(/const QS_SCHOOLS = \[([\s\S]*?)\];/);
  assert.ok(block, "QS_SCHOOLS missing");
  const ids = [];
  const re = /id: "([^"]+)"/g;
  let m;
  while ((m = re.exec(block[1]))) ids.push(m[1]);
  assert.strictEqual(ids.length, 20, "school count " + ids.length);
  ["mit", "imperial", "stanford", "oxford", "harvard", "cambridge", "eth", "nus", "ucl", "caltech", "hku", "ntu", "chicago", "pku", "penn", "cornell", "tsinghua", "berkeley", "melbourne", "unsw"].forEach(function (id) {
    assert.ok(ids.indexOf(id) !== -1, "missing school " + id);
  });
  assert.ok(html.indexOf('systems: ["commonapp"]') !== -1);
  assert.ok(html.indexOf('systems: ["ucas"]') !== -1);
  assert.ok(html.indexOf("const QS_LATEST_YEAR = 2026") !== -1);
  assert.ok(html.indexOf("entryYearFromGrade(grade) - 1") !== -1);
});

check("school-mode predicted dates and custom outline exist", function () {
  assert.ok(html.indexOf("predictedShift") !== -1);
  assert.ok(html.indexOf('mode === "schools"') !== -1);
  assert.ok(html.indexOf("heading_schools") !== -1);
  assert.ok(html.indexOf("badge predicted") !== -1);
  assert.ok(html.indexOf("pred-tag") !== -1);
  assert.ok(html.indexOf('id: "eth-open"') !== -1);
  assert.ok(html.indexOf('id: "nus-close"') !== -1);
  assert.ok(html.indexOf('id: "pku-r1"') !== -1);
});

check("school-mode nodes name the school and its real region", function () {
  assert.ok(html.indexOf("function matchedSchoolsForItem") !== -1);
  assert.ok(html.indexOf("function itemTagsHtml") !== -1);
  assert.ok(html.indexOf("school-tag") !== -1);
  assert.ok(html.indexOf("schoolNames") !== -1);
  assert.ok(html.indexOf("其他地区") === -1);
  assert.ok(html.indexOf("Other regions") === -1);
  assert.ok(html.indexOf('region: "ch"') !== -1);
  assert.ok(html.indexOf('region: "sg"') !== -1);
  assert.ok(html.indexOf('region: "cn"') !== -1);
  assert.ok(html.indexOf('region: "au"') !== -1);
  assert.ok(html.indexOf("region_ch:") !== -1);
  assert.ok(html.indexOf("region_sg:") !== -1);
  assert.ok(html.indexOf("region_cn:") !== -1);
  assert.ok(html.indexOf("region_au:") !== -1);
  assert.ok(html.indexOf('region: "intl"') === -1);
});

check("server stores school-mode profiles", function () {
  const server = fs.readFileSync(path.join(root, "server.js"), "utf8");
  assert.ok(server.indexOf("ALLOWED_SCHOOLS") !== -1);
  assert.ok(server.indexOf('input.mode === "schools"') !== -1);
  assert.ok(server.indexOf("schools: schools") !== -1);
});

check("setup asks for applicant grade not visitor age", function () {
  assert.ok(html.indexOf('id="gradeInput"') !== -1);
  assert.ok(html.indexOf("function entryYearFromGrade") !== -1);
  assert.ok(html.indexOf("function gradeFromProfile") !== -1);
  assert.ok(html.indexOf("function hasSavedProfile") !== -1);
  assert.ok(html.indexOf("helpLeadsToSetup") !== -1);
  assert.ok(html.indexOf("准备申请人现在的年级") !== -1);
  assert.ok(html.indexOf("升学指导老师或家长") !== -1);
  assert.ok(html.indexOf("Counselors and parents") !== -1);
  assert.ok(html.indexOf("setup_grade:") !== -1);
  assert.ok(html.indexOf("setup_age:") === -1);
  assert.ok(html.indexOf('id="ageInput"') === -1);
});

check("toggle and first-visit help flags remain", function () {
  assert.ok(html.indexOf("helpLeadsToSetup") !== -1);
  assert.ok(html.indexOf('setLang(lang === "en" ? "zh" : "en")') !== -1);
  assert.ok(html.indexOf("initLang()") !== -1);
  assert.ok(html.indexOf('lang_btn: "中文"') !== -1);
  assert.ok(html.indexOf('lang_btn: "EN"') !== -1);
});

check("HKU 2027 official dates are on the timeline", function () {
  assert.ok(html.indexOf("2026-11-25T12:00") !== -1);
  assert.ok(html.indexOf("2027-08-25T12:00") !== -1);
  assert.ok(html.indexOf("2027-01-05T13:59") !== -1);
  assert.ok(html.indexOf("2026-11-26T12:00") === -1);
  assert.ok(html.indexOf("2027-08-21T12:00") === -1);
});

check("official date refresh still works", function () {
  const cache = { fetchedAt: null, patches: [{ id: "hk-open", start: "2026-09-23" }] };
  return core.refreshFromSources(function () {
    return Promise.resolve("23 Sept 2026 Start your application 25 Nov (noon) 2026 first-round evaluation By 3 Dec 2026 supporting documents 25 Aug 2027 Applications close at noon (HKT)");
  }, cache, true).then(function (next) {
    assert.ok(next.fetchedAt);
    assert.ok(next.patches.some(function (p) { return p.id === "hk-open" && p.start === "2026-09-23"; }));
  });
});

Promise.resolve().then(function () {
  return core.refreshFromSources(function () {
    return Promise.resolve("23 Sept 2026 Start your application 25 Nov (noon) 2026 first-round evaluation By 3 Dec 2026 supporting documents 25 Aug 2027 Applications close at noon (HKT)");
  }, { fetchedAt: null, patches: [] }, true);
}).then(function (next) {
  check("dates-core parses HKU sample", function () {
    assert.ok(next.patches.length > 0);
    assert.ok(/HKU ok/.test(next.refreshNote));
    const first = next.patches.filter(function (p) { return p.id === "hk-first-round"; })[0];
    const close = next.patches.filter(function (p) { return p.id === "hk-close"; })[0];
    assert.ok(first && first.start === "2026-11-25T12:00");
    assert.ok(close && close.start === "2027-08-25T12:00");
  });
}).catch(function (err) {
  check("dates-core parses HKU sample", function () { throw err; });
}).then(function () {
  if (failed) {
    console.log("\n" + failed + " failed");
    process.exit(1);
  }
  console.log("\nall regression checks passed");
});
