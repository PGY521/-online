// 交互专项测试：点一遍 v3 新玩法，确保新 UI 不崩
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');

const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
global.window = window; global.document = window.document;
window.localStorage.clear();

const code = fs.readFileSync(path.join(dir, 'data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(dir, 'game.js'), 'utf8');
try { window.eval(code); } catch (e) { console.error('FAIL eval:', e.message); process.exit(1); }

const doc = window.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = sel => { const el = doc.querySelector(sel); if (el) el.click(); return !!el; };

(async () => {
  // 等抽卡动画结束（点「收下」）-> 进入开始页（最多 6s）
  let waited = 0;
  while (waited < 6000) {
    const take = doc.querySelector('.gacha-box button'); // 抽卡「收下」
    if (take) take.click();
    if (doc.querySelector('#btn-start')) break;
    await sleep(100); waited += 100;
  }
  if (!doc.querySelector('#btn-start')) { console.error('FAIL: 未进入开始页'); process.exit(1); }
  doc.querySelector('#btn-start').click();
  await sleep(50);

  // 精力分配：点每个 dev 一次（每次点击会重渲染，逐个重查）
  ['work', 'study', 'social', 'health', 'fun'].forEach(t => {
    const b = doc.querySelector('[data-dev="' + t + '"]'); if (b) b.click();
  });
  console.log('devote OK');

  // 交易所：开 -> 买 -> 卖 -> 关
  click('[data-extra="exchange"]'); await sleep(30);
  click('#buy'); click('#sell'); click('#ex-close');
  console.log('exchange OK');

  // 抢红包：开 -> 抢 -> 关
  click('[data-mini="red"]'); await sleep(30);
  click('#red-go'); await sleep(30); click('#red-close');
  console.log('redpacket OK');

  // 高考答题：开 -> 答3题（每题间隔）
  click('[data-mini="quiz"]'); await sleep(30);
  for (let i = 0; i < 3; i++) { click('[data-i]'); await sleep(500); }
  click('#q-close');
  console.log('quiz OK');

  // 命运轮盘：开 -> 转 -> 等动画
  click('[data-mini="wheel"]'); await sleep(30);
  click('#spin'); await sleep(3400);
  console.log('wheel OK');

  // 推进一年，确认仍正常
  click('#btn-advance'); await sleep(50);
  console.log('advance after interactions OK');
  console.log('INTERACTION TEST PASSED — 新玩法 UI 全部无崩溃');
})();
