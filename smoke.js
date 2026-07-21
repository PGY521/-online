// 真实 DOM 冒烟测试：用 jsdom 加载游戏，模拟玩完整一局，捕获任何运行时崩溃。
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
const { window } = dom;

// mock canvas（jsdom 无 canvas 实现）
window.HTMLCanvasElement.prototype.getContext = function () { return new Proxy({}, { get: () => (() => {}), set: () => true }); };
window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
// mock WebAudio
window.AudioContext = function () {
  return {
    state: 'running', resume() {}, currentTime: 0, destination: {},
    createOscillator: () => ({ type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
    createGain: () => ({ gain: { value: 0, exponentialRampToValueAtTime() {} }, connect() {} }),
  };
};
global.window = window; global.document = window.document;

const errors = [];
window.addEventListener && window.addEventListener('error', e => errors.push('window error: ' + e.message));
process.on('uncaughtException', e => errors.push('uncaught: ' + e.message));

function run(code, name) {
  try { window.eval(code); } catch (e) { errors.push(name + ' eval: ' + e.message + '\n' + e.stack); }
}
run(fs.readFileSync(path.join(dir, 'data.js'), 'utf8') + '\n;\n' + fs.readFileSync(path.join(dir, 'game.js'), 'utf8'), 'game');

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await sleep(100);
  const doc = window.document;
  const hasGacha = doc.querySelector('.gacha');
  console.log('gacha overlay shown:', !!hasGacha);
  // 等待抽卡动画（~1.8s）后点"收下"
  await sleep(2200);
  const fin = doc.querySelector('.gacha .primary');
  if (fin) { try { fin.click(); } catch (e) { errors.push('gacha confirm: ' + e.message); } }
  await sleep(200);
  const startBtn = doc.getElementById('btn-start');
  console.log('start page reached:', !!startBtn);
  if (startBtn) { try { startBtn.click(); } catch (e) { errors.push('start click: ' + e.message); } }
  await sleep(100);

  // 自动玩完整局：有事件点第一个选项，否则推进一年
  let steps = 0;
  while (steps < 400) {
    steps++;
    const choice = doc.querySelector('.choice');
    if (choice) { try { choice.click(); } catch (e) { errors.push('choice click@' + steps + ': ' + e.message); break; } await sleep(0); continue; }
    const adv = doc.getElementById('btn-advance');
    if (adv) { try { adv.click(); } catch (e) { errors.push('advance click@' + steps + ': ' + e.message); break; } await sleep(0); continue; }
    const end = doc.querySelector('.end');
    if (end) break;
    // 既无事件也无推进按钮且无结束 -> 卡住
    break;
  }
  await sleep(100);
  const endPage = doc.querySelector('.end');
  const hasScore = doc.body.innerHTML.includes('本局评分');
  const hasCard = !!doc.querySelector('.cardimg');
  console.log('reached end page:', !!endPage, '| score shown:', hasScore, '| card rendered:', hasCard, '| steps:', steps);

  // 测试重开
  const restart = doc.getElementById('btn-restart');
  if (restart) { try { restart.click(); } catch (e) { errors.push('restart: ' + e.message); } }
  await sleep(100);
  console.log('restart ok (gacha shown again):', !!doc.querySelector('.gacha'));

  if (errors.length) {
    console.log('\n=== ERRORS (' + errors.length + ') ===');
    errors.slice(0, 20).forEach(e => console.log(' - ' + e));
    process.exit(1);
  } else {
    console.log('\nSMOKE TEST PASSED — 完整一局无运行时崩溃');
    process.exit(0);
  }
})();
