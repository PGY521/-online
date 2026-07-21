// 地球Online - 游戏逻辑、机制与渲染（v3 互动玩法版）
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const app = () => document.getElementById('app');
  const NAME2ID = {}; JOBS.forEach(j => NAME2ID[j.name] = j.id);
  const ID2JOB = {}; JOBS.forEach(j => ID2JOB[j.id] = j);
  const CRISIS = { coder: 'prog_35', host: 'host_35', civ: 'civ_35', biz: 'biz_35', free: 'free_35', factory: 'fac_35' };
  const COST = { '新手村': 20000, '普通难度': 35000, '硬核人间': 40000, '地狱难度': 50000 };
  const todayStr = () => new Date().toDateString();

  function log(text) { S.log.push(text); if (S.log.length > 240) S.log.shift(); }

  // ---------- 音效（WebAudio 合成，零素材）----------
  let actx = null, bgmTimer = null;
  function ensureAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } } if (actx && actx.state === 'suspended') actx.resume(); }
  function beep(freq, dur, type, vol) {
    if (!S.settings.sound || !actx) return;
    try {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square'; o.frequency.value = freq;
      g.gain.value = (vol || 0.06);
      o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime; o.start(t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.12));
      o.stop(t + (dur || 0.12) + 0.02);
    } catch (e) {}
  }
  const SFX = {
    click: () => beep(520, 0.06, 'square', 0.05),
    gacha: () => beep(rnd(400, 900), 0.05, 'sawtooth', 0.04),
    gacha_end: () => { beep(660, 0.1, 'square', 0.07); setTimeout(() => beep(990, 0.15, 'square', 0.07), 110); },
    event: () => beep(330, 0.12, 'triangle', 0.06),
    good: () => { beep(523, 0.1, 'square', 0.06); setTimeout(() => beep(784, 0.14, 'square', 0.06), 100); },
    bad: () => beep(160, 0.18, 'sawtooth', 0.06),
    coin: () => { beep(880, 0.06, 'square', 0.05); setTimeout(() => beep(1175, 0.09, 'square', 0.05), 70); },
    end: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'triangle', 0.07), i * 130)); },
  };
  function toggleBGM() {
    S.settings.bgm = !S.settings.bgm;
    if (S.settings.bgm) {
      const scale = [392, 440, 523, 587, 659, 523, 440, 392];
      let i = 0;
      bgmTimer = setInterval(() => { if (S.settings.bgm && S.settings.sound) beep(scale[i % scale.length], 0.22, 'triangle', 0.03); i++; }, 420);
    } else if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    saveSettings();
  }

  // ---------- 元进度（重生币，跨局）----------
  function loadMeta() {
    try { const m = JSON.parse(localStorage.getItem('eo_meta')); if (m) return m; } catch (e) {}
    return { coins: 0, plays: 0, bestScore: 0, lastTalents: [] };
  }
  function saveMeta() { localStorage.setItem('eo_meta', JSON.stringify(S.meta)); }

  // ---------- 设置 ----------
  function loadSettings() {
    try { const s = JSON.parse(localStorage.getItem('eo_settings')); if (s) return s; } catch (e) {}
    return { sound: true, bgm: false, speed: 1 };
  }
  function saveSettings() { localStorage.setItem('eo_settings', JSON.stringify(S.settings)); }

  // ---------- 状态 ----------
  let S = null;

  function newGame() {
    const city = pick(CITIES), fam = pick(FAMILIES), diff = pick(DIFFICULTIES);
    const job = pick(JOBS);
    const attrs = {}; ATTRS.forEach(a => attrs[a] = 50);
    const apply = obj => { if (!obj) return; for (const k in obj) if (ATTRS.includes(k)) attrs[k] = clamp(attrs[k] + obj[k], 0, 100); };
    apply(city.attr); apply(fam.attr); apply(diff.attr);
    let money = (city.money || 0) + (fam.money || 0) + (diff.money || 0);

    S = {
      phase: 'gacha',
      city, fam, diff, jobId: job.id, jobName: job.name,
      talents: [], equipment: [],
      attrs, money, debt: 0, house: 0, passive: { rent: 0, dividend: 0 },
      salary: 0, exp: 0, skills: {}, retired: false,
      relations: { parents: { alive: true, int: 80 }, friends: { int: 60 }, partner: null, children: [] },
      age: 0, seen: [], currentEvent: null,
      log: [], achievements: [], checkedToday: false, streak: 0,
      meta: loadMeta(),
      ended: false, ending: null, score: 0, rank: null,
      settings: loadSettings(),
      // ---- v3 ----
      ap: 3, apMax: 3,
      stock: { price: STOCK.start, shares: 0, history: [STOCK.start] },
      quest: null, lastStage: '童年',
    };
    const st = localStorage.getItem('eo_streak');
    S.checkedToday = st === todayStr();
    S.streak = (() => { try { const o = JSON.parse(localStorage.getItem('eo_streak_data')) || {}; if (o.date === todayStr()) return o.count || 0; if (o.date === new Date(Date.now() - 86400000).toDateString()) return o.count || 0; return 0; } catch (e) { return 0; } })();
    log('【系统】连接地球Online服务器成功。本局难度：' + diff.name + '。');

    runGacha(TALENTS, 10, 3, '天赋十连 · 抽取本命', picks => {
      S.talents = picks;
      picks.forEach(t => apply(t.attr));
      log('【抽卡】本命天赋：' + picks.map(t => t.name).join('、') + '。');
      S.phase = 'start';
      render();
    });
  }

  function getStage(age) {
    if (age < 12) return '童年';
    if (age < 18) return '少年';
    if (age < 36) return '青年';
    if (age < 60) return '中年';
    return '老年';
  }

  function applyEffects(eff) {
    if (!eff) return;
    if (eff.money) S.money += eff.money;
    if (eff.debt) S.debt += eff.debt;
    if (eff.house) S.house = eff.house;
    if (eff.exp) S.exp += eff.exp;
    if (eff.age) S.age = clamp(S.age + eff.age, 0, 80);
    if (eff.attrs) for (const k in eff.attrs) if (ATTRS.includes(k)) S.attrs[k] = clamp(S.attrs[k] + eff.attrs[k], 0, 100);
    if (eff.passive) { if (eff.passive.rent) S.passive.rent += eff.passive.rent; if (eff.passive.dividend) S.passive.dividend += eff.passive.dividend; }
    if (eff.relations) {
      const r = eff.relations;
      if (r.parents !== undefined && S.relations.parents.alive) S.relations.parents.int = clamp(S.relations.parents.int + r.parents, 0, 100);
      if (r.friends !== undefined) S.relations.friends.int = clamp(S.relations.friends.int + r.friends, 0, 100);
      if (r.partner !== undefined && S.relations.partner) S.relations.partner.int = clamp(S.relations.partner.int + r.partner, 0, 100);
      if (r.child !== undefined && S.relations.children.length) S.relations.children.forEach(c => c.int = clamp(c.int + r.child, 0, 100));
    }
    if (eff.partner === 'marry' && !S.relations.partner) S.relations.partner = { alive: true, int: 65 };
    if (eff.partner === 'divorce') S.relations.partner = null;
    if (eff.child === 'add') S.relations.children.push({ int: 60 });
    if (eff.skills) eff.skills.forEach(id => { if (SKILLS.find(s => s.id === id)) S.skills[id] = true; });
    if (eff.job) { S.jobName = eff.job; S.jobId = NAME2ID[eff.job]; S.salary = ID2JOB[S.jobId].salary(S); log('【转职】你成为了一名' + eff.job + '。'); }
  }

  function reqOk(req) {
    if (!req) return true;
    if (req.attrs) for (const k in req.attrs) if (!(S.attrs[k] >= req.attrs[k])) return false;
    if (req.skills) for (const id of req.skills) if (!S.skills[id]) return false;
    if (req.job && S.jobName !== req.job) return false;
    if (req.rel === 'partner' && !(S.relations.partner && S.relations.partner.alive)) return false;
    return true;
  }

  function startPlay() {
    S.phase = 'play';
    S.lastStage = getStage(S.age);
    genQuest();
    log('【出生】你在' + S.city.name + '降生，家庭：' + S.fam.name + '，职业方向：' + S.jobName + '。');
    SFX.event();
    render();
  }

  // ---------- 阶段委托 ----------
  function genQuest() {
    const stage = getStage(S.age);
    const pool = (QUESTS && QUESTS[stage]) || [];
    if (!pool.length) { S.quest = null; return; }
    const q = pick(pool);
    S.quest = { text: q.text, cond: q.cond, reward: q.reward, claimed: false };
  }
  function checkQuest() {
    if (S.phase !== 'play' || !S.quest || S.quest.claimed) return;
    if (S.quest.cond(S)) {
      S.quest.claimed = true;
      const r = S.quest.reward; applyEffects(r);
      let rw = ''; if (r.exp) rw += ' 经验+' + r.exp; if (r.money) rw += ' ¥' + Math.round(r.money).toLocaleString(); if (r.attrs) rw += ' 属性↑';
      log('📌 委托完成：' + S.quest.text + '。奖励' + rw.trim());
      SFX.good(); checkAchievements();
    }
  }

  // ---------- 精力分配（主动操作）----------
  function devote(type) {
    if (S.currentEvent || S.ended) return;
    if (S.ap <= 0) { SFX.bad(); return; }
    ensureAudio();
    S.ap--;
    if (type === 'work') {
      const g = S.salary > 0 ? Math.round(S.salary * 0.25) : rnd(1500, 3500);
      S.money += g; S.attrs.财运 = clamp(S.attrs.财运 + 1, 0, 100);
      log('【打工】你搬了一年砖，+¥' + g.toLocaleString() + '，财运+1。');
    } else if (type === 'study') {
      const a = pick(ATTRS); const v = rnd(2, 4);
      S.attrs[a] = clamp(S.attrs[a] + v, 0, 100); S.attrs.智商 = clamp(S.attrs.智商 + 1, 0, 100); S.exp += 5;
      log('【进修】你啃下一本书，' + a + '+' + v + '，智商+1，经验+5。');
    } else if (type === 'social') {
      S.attrs.情商 = clamp(S.attrs.情商 + 2, 0, 100); S.relations.friends.int = clamp(S.relations.friends.int + 4, 0, 100);
      if (S.relations.partner && S.relations.partner.alive) S.relations.partner.int = clamp(S.relations.partner.int + 2, 0, 100);
      log('【社交】你经营关系，情商+2，朋友亲密度+4。');
    } else if (type === 'health') {
      S.attrs.体力 = clamp(S.attrs.体力 + 4, 0, 100);
      log('【养生】你跑步健身，体力+4。');
    } else if (type === 'fun') {
      S.attrs.运气 = clamp(S.attrs.运气 + 2, 0, 100); S.attrs.颜值 = clamp(S.attrs.颜值 + 1, 0, 100);
      log('【娱乐】你吃喝玩乐，运气+2，颜值+1。');
    }
    SFX.good(); checkAchievements(); checkEnd(); checkQuest(); render();
  }

  // ---------- 交易所（股市）----------
  function tickStock() {
    const s = S.stock;
    if (Math.random() < 0.07) {
      s.price = Math.max(10, Math.round(s.price * (0.6 + Math.random() * 0.15)));
      log('【交易所】' + STOCK.name + ' 暴跌！现价 ¥' + s.price + '。韭菜沉默了。');
      SFX.bad();
    } else {
      s.price = Math.max(10, s.price + rnd(-8, 10));
    }
    s.history.push(s.price);
    if (s.history.length > 60) s.history.shift();
  }
  function openExchange() {
    const overlay = document.createElement('div'); overlay.className = 'modal';
    document.body.appendChild(overlay);
    function build() {
      const s = S.stock;
      const bars = s.history.slice(-24).map(p => { const h = Math.max(4, Math.round(p / STOCK.start * 44)); return '<i style="height:' + h + 'px"></i>'; }).join('');
      overlay.innerHTML = '<div class="modal-box mini">' +
        '<h3>📈 ' + STOCK.name + ' 交易所</h3>' +
        '<div class="ex-price">现价 <b>¥' + s.price + '</b></div>' +
        '<div class="ex-spark">' + bars + '</div>' +
        '<div class="row"><span>持仓</span><b>' + s.shares + ' 股</b></div>' +
        '<div class="row"><span>市值</span><b>¥' + (s.shares * s.price).toLocaleString() + '</b></div>' +
        '<div class="meta-row">' +
        '<button class="ghost sm" id="buy">买入100股 (¥' + (s.price * 100).toLocaleString() + ')</button>' +
        '<button class="ghost sm" id="sell">卖出100股 (¥' + (s.price * 100).toLocaleString() + ')</button>' +
        '</div>' +
        '<p class="muted">每年价格随机波动，偶发暴跌。低买高卖，别成统计里的韭菜。</p>' +
        '<button class="primary" id="ex-close">关闭</button></div>';
      overlay.querySelector('#buy').onclick = () => {
        const c = s.price * 100; if (S.money < c) { SFX.bad(); return; }
        S.money -= c; s.shares += 100; SFX.coin();
        log('【交易所】买入100股 @¥' + s.price + '。'); build(); render();
      };
      overlay.querySelector('#sell').onclick = () => {
        if (s.shares < 100) { SFX.bad(); return; }
        s.shares -= 100; S.money += s.price * 100; SFX.coin();
        log('【交易所】卖出100股 @¥' + s.price + '。'); build(); render();
      };
      overlay.querySelector('#ex-close').onclick = () => document.body.removeChild(overlay);
    }
    build();
  }

  // ---------- 迷你游戏：抢红包 ----------
  function openRed() {
    ensureAudio();
    const overlay = document.createElement('div'); overlay.className = 'modal';
    overlay.innerHTML = '<div class="modal-box mini">' +
      '<h3>🧧 抢红包大作战</h3>' +
      '<p class="muted">标记滑到绿色区时猛击「抢！」，手速+运气决定红包大小。</p>' +
      '<div class="red-track"><div class="red-zone" id="rz"></div><div class="red-marker" id="rm"></div></div>' +
      '<div class="red-info" id="ri">准备…</div>' +
      '<button class="primary" id="red-go">抢！</button>' +
      '<button class="ghost sm" id="red-close">溜了</button></div>';
    document.body.appendChild(overlay);
    const zone = overlay.querySelector('#rz'), marker = overlay.querySelector('#rm'), info = overlay.querySelector('#ri'), go = overlay.querySelector('#red-go');
    const W = 240, zW = 46;
    let zp = rnd(0, W - zW), dir = 1, pos = 0, speed = 3 + Math.random() * 3, timer = null, active = true;
    zone.style.left = zp + 'px'; zone.style.width = zW + 'px';
    function step() { if (!active) return; pos += dir * speed; if (pos >= W - 12) { pos = W - 12; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; } marker.style.left = pos + 'px'; }
    timer = setInterval(step, 16);
    function hit() {
      if (!active) { document.body.removeChild(overlay); openRed(); return; }
      active = false; clearInterval(timer);
      const center = pos + 6, zc = zp + zW / 2, diff = Math.abs(center - zc);
      let reward;
      if (diff < zW / 2) { reward = Math.round(2000 + S.attrs.运气 * 60 + Math.random() * 2000); info.textContent = '🎯 神之手！红包 ¥' + reward.toLocaleString(); SFX.good(); }
      else if (diff < zW) { reward = Math.round(800 + S.attrs.运气 * 20); info.textContent = '👍 抢到点汤，¥' + reward.toLocaleString(); SFX.click(); }
      else { reward = Math.round(100 + Math.random() * 200); info.textContent = '💢 手慢了，就俩钢镚 ¥' + reward; SFX.bad(); }
      S.money += reward; log('【抢红包】' + info.textContent + '。'); checkAchievements(); render();
      go.textContent = '再抢一次';
    }
    go.onclick = hit;
    overlay.querySelector('#red-close').onclick = () => document.body.removeChild(overlay);
  }

  // ---------- 迷你游戏：高考答题 ----------
  function openQuiz() {
    ensureAudio();
    let idx = 0, score = 0;
    const overlay = document.createElement('div'); overlay.className = 'modal';
    document.body.appendChild(overlay);
    function renderQ() {
      if (idx >= QUIZ.length) {
        const g = score * 2000;
        S.attrs.智商 = clamp(S.attrs.智商 + score * 3, 0, 100); S.money += g; S.exp += score * 5;
        log('【高考】答对 ' + score + '/' + QUIZ.length + '，智商+' + score * 3 + '，¥' + g.toLocaleString() + '。');
        SFX.good(); checkAchievements(); render();
        overlay.innerHTML = '<div class="modal-box mini"><h3>🎓 高考放榜</h3><p class="edesc">答对 ' + score + '/' + QUIZ.length + ' 题。智商+' + score * 3 + '，奖励 ¥' + g.toLocaleString() + '。</p><button class="primary" id="q-close">收下</button></div>';
        overlay.querySelector('#q-close').onclick = () => document.body.removeChild(overlay);
        return;
      }
      const item = QUIZ[idx];
      overlay.innerHTML = '<div class="modal-box mini"><h3>🎓 高考模拟 · 第 ' + (idx + 1) + '/' + QUIZ.length + ' 题</h3><p class="edesc">' + item.q + '</p>' +
        item.a.map((t, i) => '<button class="choice" data-i="' + i + '">' + t + '</button>').join('') +
        '<div class="red-info" id="qi"></div></div>';
      overlay.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        const i = parseInt(b.dataset.i, 10);
        const qi = overlay.querySelector('#qi');
        if (i === item.ans) { score++; qi.textContent = '✅ 答对！'; SFX.good(); }
        else { qi.textContent = '❌ 错，答案是「' + item.a[item.ans] + '」'; SFX.bad(); }
        idx++; setTimeout(renderQ, 450);
      });
    }
    renderQ();
  }

  // ---------- 迷你游戏：命运轮盘 ----------
  function openWheel() {
    ensureAudio();
    const overlay = document.createElement('div'); overlay.className = 'modal';
    const segs = WHEEL;
    overlay.innerHTML = '<div class="modal-box mini wheel-box">' +
      '<h3>🎡 命运轮盘</h3>' +
      '<p class="muted">免费转一次，落点由运气说了算。</p>' +
      '<div class="wheel" id="wheel"><div class="wheel-label">🎡</div></div>' +
      '<div class="red-info" id="wi">点击转动</div>' +
      '<button class="primary" id="spin">转动命运</button>' +
      '<button class="ghost sm" id="w-close">溜了</button></div>';
    document.body.appendChild(overlay);
    const wheel = overlay.querySelector('#wheel'), wi = overlay.querySelector('#wi'), spin = overlay.querySelector('#spin');
    let spinning = false;
    spin.onclick = () => {
      if (spinning) return; spinning = true;
      const idx = Math.floor(Math.random() * segs.length);
      const per = 360 / segs.length;
      const rot = 360 * 6 + (360 - idx * per) + Math.random() * per * 0.6;
      wheel.style.transform = 'rotate(' + rot + 'deg)';
      wi.textContent = '命运转动中……';
      setTimeout(() => {
        const w = segs[idx]; applyEffects(w.effects);
        wi.textContent = '🎯 ' + w.label + '：' + w.result; SFX.gacha_end();
        log('【轮盘】' + w.label + '：' + w.result); checkAchievements(); checkEnd(); render();
        spinning = false; spin.textContent = '再转一次';
      }, 3200);
    };
    overlay.querySelector('#w-close').onclick = () => document.body.removeChild(overlay);
  }

  function advanceYear() {
    if (S.currentEvent || S.ended) return;
    ensureAudio();
    S.age++;
    S.ap = S.apMax;
    // 职业里程碑
    if (S.age === 22 && S.salary === 0) {
      S.salary = ID2JOB[S.jobId].salary(S);
      log('【职业】你正式入职' + S.jobName + '，年薪约 ' + Math.round(S.salary) + '。');
    }
    if (S.age === 35) {
      const cid = CRISIS[S.jobId];
      if (!S.seen.includes(cid)) {
        const ev = EVENTS.find(e => e.id === cid);
        S.currentEvent = ev; S.seen.push(cid);
        log('【' + S.jobName + '·危机】' + ev.title);
        SFX.event(); checkEnd(); render(); return;
      }
    }
    if (S.age >= 60 && !S.retired) {
      S.salary = Math.round(S.salary * ID2JOB[S.jobId].retire(S));
      S.retired = true;
      log('【退休】你光荣退休，主动收入下调。');
    }
    // 经济结算
    if (S.salary > 0) {
      const cost = COST[S.diff.name] || 35000;
      S.money += S.salary + S.passive.rent + S.passive.dividend - cost;
      if (S.debt > 0) S.debt = Math.round(S.debt * 1.05);
    }
    S.exp += 10;
    tickStock();
    // 阶段委托刷新
    const stage = getStage(S.age);
    if (stage !== S.lastStage) { S.lastStage = stage; genQuest(); }
    // 关系丧亲
    if (S.relations.parents.alive && S.age >= 45 && Math.random() < 0.10) {
      S.relations.parents.alive = false;
      const ev = EVENTS.find(e => e.id === 'rel_lose_parent'); S.currentEvent = ev; S.seen.push(ev.id);
      log('【关系】队友已离线：父母。'); SFX.bad(); checkEnd(); render(); return;
    }
    if (S.relations.partner && S.relations.partner.alive && S.age >= 55 && Math.random() < 0.06) {
      S.relations.partner.alive = false;
      const ev = EVENTS.find(e => e.id === 'rel_lose_partner'); S.currentEvent = ev; S.seen.push(ev.id);
      log('【关系】队友已离线：伴侣。'); SFX.bad(); checkEnd(); render(); return;
    }
    // 抽事件
    const evStage = getStage(S.age);
    let avail = EVENTS.filter(e => e.job === S.jobName && e.stage === evStage && !S.seen.includes(e.id));
    if (!avail.length) avail = EVENTS.filter(e => e.stage === evStage && !e.job && !e.rel && !e.announce && !S.seen.includes(e.id));
    if (avail.length) {
      const ev = pick(avail); S.currentEvent = ev; S.seen.push(ev.id);
      log('【' + evStage + '】' + ev.title); SFX.event();
    } else if (Math.random() < 0.18) {
      const anns = EVENTS.filter(e => e.announce && !S.seen.includes(e.id));
      if (anns.length) { const ev = pick(anns); S.currentEvent = ev; S.seen.push(ev.id); log('【系统】' + ev.title); SFX.event(); }
      else log('【' + evStage + '】这一年风平浪静。');
    } else {
      log('【' + evStage + '】这一年风平浪静，没什么大事。');
    }
    checkEnd();
    render();
  }

  function chooseOption(idx) {
    if (!S.currentEvent) return;
    ensureAudio();
    const ev = S.currentEvent;
    const ch = ev.choices[idx];
    const before = S.money;
    applyEffects(ch.effects);
    const delta = S.money - before;
    let suffix = '';
    if (delta > 0) suffix = '（资产 +' + Math.round(delta).toLocaleString() + '）';
    else if (delta < 0) suffix = '（资产 ' + Math.round(delta).toLocaleString() + '）';
    log('→ ' + ch.text + '：' + ch.effects.result + suffix);
    if (delta >= 0) SFX.good(); else SFX.bad();
    S.currentEvent = null;
    checkAchievements();
    checkEnd();
    render();
  }

  function checkAchievements() {
    ACHIEVEMENTS.forEach(a => {
      if (!S.achievements.includes(a.id) && a.cond(S)) {
        S.achievements.push(a.id);
        log('🏆 解锁成就：' + a.name + ' —— ' + a.desc);
      }
    });
  }

  function checkEnd() {
    if (S.ended) return;
    if (S.attrs.体力 <= 0) return endGame('体力透支');
    if (S.age >= 80) return endGame('寿终正寝');
    if (S.money < -800000) return endGame('资不抵债');
  }

  function getRank(score) {
    let r = RANKS[0];
    RANKS.forEach(x => { if (score >= x.min) r = x; });
    return r;
  }

  function endGame(reason) {
    S.ended = true; S.phase = 'end';
    S.ending = ENDINGS.find(e => e.cond(S)) || ENDINGS[ENDINGS.length - 1];
    const avg = ATTRS.reduce((s, a) => s + S.attrs[a], 0) / ATTRS.length;
    S.score = Math.round(avg * 1.2 + S.money / 20000 + S.achievements.length * 150 + S.age + S.streak * 5 + (S.meta.plays + 1) * 20);
    S.rank = getRank(S.score);
    S.meta.plays += 1;
    S.meta.coins += Math.floor(S.score / 100);
    S.meta.bestScore = Math.max(S.meta.bestScore, S.score);
    S.meta.lastTalents = S.talents.map(t => t.name);
    saveMeta();
    log('【结算】' + reason + '。本局结束，评分 ' + S.score + '（' + S.rank.name + '）。');
    SFX.end();
    render();
  }

  function signIn() {
    if (S.checkedToday) return;
    S.checkedToday = true;
    const y = new Date(Date.now() - 86400000).toDateString();
    const o = (() => { try { return JSON.parse(localStorage.getItem('eo_streak_data')) || {}; } catch (e) { return {}; } })();
    S.streak = (o.date === y) ? (o.count + 1) : 1;
    localStorage.setItem('eo_streak', todayStr());
    localStorage.setItem('eo_streak_data', JSON.stringify({ date: todayStr(), count: S.streak }));
    const bonus = 500 + S.streak * 100;
    S.money += bonus;
    S.attrs.运气 = clamp(S.attrs.运气 + 2, 0, 100);
    log('【签到】连续第 ' + S.streak + ' 天，补给：+¥' + bonus + '，运气+2。');
    SFX.good();
    render();
  }

  // ---------- 技能 ----------
  function learnSkill(id) {
    const sk = SKILLS.find(s => s.id === id);
    if (!sk || S.skills[id] || S.exp < sk.cost) { SFX.bad(); return; }
    S.exp -= sk.cost; S.skills[id] = true;
    if (sk.attrs) for (const k in sk.attrs) if (ATTRS.includes(k)) S.attrs[k] = clamp(S.attrs[k] + sk.attrs[k], 0, 100);
    log('【技能】学会了「' + sk.name + '」，消耗经验 ' + sk.cost + '。');
    SFX.good();
    openSkills(); render();
  }

  // ---------- 抽卡动画 ----------
  function runGacha(pool, count, keep, title, onDone) {
    ensureAudio();
    const overlay = document.createElement('div'); overlay.className = 'gacha';
    overlay.innerHTML = '<div class="gacha-box"><h2>' + title + '</h2><div class="gacha-cards"></div><div class="gacha-line"></div></div>';
    document.body.appendChild(overlay);
    const cardsEl = overlay.querySelector('.gacha-cards');
    const lineEl = overlay.querySelector('.gacha-line');
    const picks = []; for (let i = 0; i < count; i++) picks.push(pick(pool));
    const finalPicks = []; const used = {};
    while (finalPicks.length < keep) { const i = Math.floor(Math.random() * count); if (!used[i]) { used[i] = true; finalPicks.push(picks[i]); } }
    let ticks = 0; const total = 20;
    const timer = setInterval(() => {
      SFX.gacha();
      cardsEl.innerHTML = picks.map(p => '<div class="gc ' + (p.debuff ? 'deb' : '') + '">' + p.name + '</div>').join('');
      lineEl.textContent = pick(GACHA_LINES);
      ticks++;
      if (ticks >= total) {
        clearInterval(timer);
        cardsEl.innerHTML = finalPicks.map(p => '<div class="gc keep ' + (p.debuff ? 'deb' : '') + '">' + p.name + '<small>' + p.desc + '</small></div>').join('');
        lineEl.textContent = '★ 定格！本命已锁定';
        SFX.gacha_end();
        const btn = document.createElement('button'); btn.className = 'primary'; btn.textContent = '收下 ▶';
        btn.onclick = () => { document.body.removeChild(overlay); onDone(finalPicks); };
        overlay.querySelector('.gacha-box').appendChild(btn);
      }
    }, 90);
  }

  function gachaEquip() {
    if (S.meta.coins < 10) { SFX.bad(); return; }
    S.meta.coins -= 10; saveMeta();
    runGacha(EQUIPMENTS, 10, 2, '装备十连 · 消耗10重生币', picks => {
      picks.forEach(p => { S.equipment.push(p.name); if (p.attr) for (const k in p.attr) if (ATTRS.includes(k)) S.attrs[k] = clamp(S.attrs[k] + p.attr[k], 0, 100); });
      log('【装备】抽到：' + picks.map(p => p.name).join('、') + '。');
      render();
    });
  }

  function inheritTalent() {
    if (S.meta.coins < 20) { SFX.bad(); return; }
    const pool = TALENTS.filter(t => !t.debuff);
    const t = pick(pool);
    S.meta.coins -= 20; saveMeta();
    S.talents.push(t);
    if (t.attr) for (const k in t.attr) if (ATTRS.includes(k)) S.attrs[k] = clamp(S.attrs[k] + t.attr[k], 0, 100);
    log('【继承】消耗20重生币，继承天赋：' + t.name + '。');
    SFX.good();
    render();
  }

  // ---------- 存档 ----------
  function saveGame(slot) {
    try { localStorage.setItem('eo_slot' + slot, JSON.stringify(S)); log('【存档】已存入槽位 ' + (slot + 1) + '。'); SFX.good(); render(); } catch (e) { log('【存档】失败：' + e.message); }
  }
  function loadGame(slot) {
    try {
      const raw = localStorage.getItem('eo_slot' + slot);
      if (!raw) { SFX.bad(); return; }
      S = JSON.parse(raw);
      log('【读档】已读取槽位 ' + (slot + 1) + '。');
      SFX.good(); render();
    } catch (e) { log('【读档】失败：' + e.message); }
  }
  function slotInfo(slot) {
    try { const raw = localStorage.getItem('eo_slot' + slot); if (!raw) return null; const o = JSON.parse(raw); return o.city.name + ' · 年龄' + o.age + ' · ' + (o.phase === 'end' ? '已结算' : '进行中'); } catch (e) { return null; }
  }

  // ---------- 人生名片（canvas）----------
  function drawCard() {
    const c = document.createElement('canvas'); c.width = 600; c.height = 840; const x = c.getContext('2d');
    x.fillStyle = '#0f0f17'; x.fillRect(0, 0, 600, 840);
    x.strokeStyle = '#ef9f27'; x.lineWidth = 4; x.strokeRect(16, 16, 568, 808);
    x.fillStyle = '#ef9f27'; x.font = 'bold 34px monospace'; x.textAlign = 'center';
    x.fillText('地球 ONLINE', 300, 64);
    x.fillStyle = '#8a8aa0'; x.font = '16px monospace';
    x.fillText('— 人生名片 · 本局战绩 —', 300, 92);
    x.fillStyle = '#e8e8f0'; x.font = 'bold 24px monospace';
    x.fillText('玩家#' + (1000 + (S.score % 9000)), 300, 134);
    x.fillStyle = '#4d96ff'; x.font = '18px monospace';
    x.fillText(S.city.name + ' · ' + S.jobName, 300, 166);
    x.fillStyle = (S.rank ? S.rank.color : '#ef9f27'); x.font = 'bold 26px monospace';
    x.fillText('结局：' + S.ending.title, 300, 210);
    x.fillStyle = '#e8e8f0'; x.font = 'bold 40px monospace';
    x.fillText('评分 ' + S.score, 300, 256);
    x.fillStyle = '#8a8aa0'; x.font = '15px monospace';
    x.fillText('段位：' + (S.rank ? S.rank.name : '—') + ' · 年龄 ' + S.age + ' · 重生币 ' + S.meta.coins + ' · 持仓 ' + S.stock.shares + '股', 300, 288);
    let y = 330;
    ATTRS.forEach(a => {
      const v = S.attrs[a];
      x.fillStyle = '#8a8aa0'; x.font = '14px monospace'; x.textAlign = 'left';
      x.fillText(a, 40, y + 14);
      x.fillStyle = '#20202e'; x.fillRect(110, y, 360, 16);
      x.fillStyle = '#ef9f27'; x.fillRect(110, y, 360 * v / 100, 16);
      x.fillStyle = '#e8e8f0'; x.font = '13px monospace'; x.textAlign = 'right';
      x.fillText(v, 500, y + 14);
      y += 30;
    });
    x.textAlign = 'center';
    x.fillStyle = '#6bcb77'; x.font = '15px monospace';
    x.fillText('成就 ' + S.achievements.length + '/' + ACHIEVEMENTS.length + ' · 资产 ¥' + Math.round(S.money).toLocaleString() + ' · 负债 ¥' + Math.round(S.debt).toLocaleString(), 300, y + 20);
    x.fillStyle = '#8a8aa0'; x.font = '13px monospace';
    x.fillText('地球Online · 把人生玩成一款 MMO', 300, 810);
    return c;
  }
  function downloadCard() {
    const c = drawCard(); const a = document.createElement('a');
    a.download = '地球Online_人生名片_' + S.score + '.png';
    a.href = c.toDataURL('image/png'); a.click(); SFX.good();
  }

  // ---------- 渲染 ----------
  function attrBars() {
    return ATTRS.map(a => {
      const v = S.attrs[a];
      return '<div class="attr"><span class="an">' + a + '</span><div class="bar"><i style="width:' + v + '%"></i></div><span class="av">' + v + '</span></div>';
    }).join('');
  }
  function relPanel() {
    const r = S.relations;
    const pi = r.parents.alive ? r.parents.int : 0;
    const ps = r.parents.alive ? '在线' : '离线';
    const fr = r.friends.int;
    const pa = r.partner ? (r.partner.alive ? '在线(' + r.partner.int + ')' : '离线') : '无';
    const ch = r.children.length ? r.children.length + '个(' + Math.round(r.children.reduce((s, c) => s + c.int, 0) / r.children.length) + ')' : '无';
    return '<h3>关系/队友</h3>' +
      '<div class="rel"><span>父母</span><b class="' + (r.parents.alive ? '' : 'neg') + '">' + ps + (r.parents.alive ? ' ' + pi : '') + '</b></div>' +
      '<div class="rel"><span>朋友</span><b>' + fr + '</b></div>' +
      '<div class="rel"><span>伴侣</span><b class="' + (r.partner ? '' : 'neg') + '">' + pa + '</b></div>' +
      '<div class="rel"><span>子女</span><b>' + ch + '</b></div>';
  }
  function questPanel() {
    if (!S.quest) return '';
    const q = S.quest;
    return '<h3>📌 阶段委托</h3>' +
      '<div class="quest ' + (q.claimed ? 'done' : '') + '">' +
      '<b>' + q.text + '</b>' +
      (q.claimed ? '<span class="ok">✓ 已完成</span>' : '<span class="muted">进行中…</span>') +
      '</div>';
  }

  function renderStart() {
    const slotBtns = [0, 1, 2].map(i => {
      const info = slotInfo(i);
      return '<button class="ghost sm" ' + (info ? '' : 'disabled') + ' data-load="' + i + '">📂 槽' + (i + 1) + (info ? '：' + info : '（空）') + '</button>';
    }).join('');
    return '' +
      '<div class="wrap">' +
      '<header class="top"><h1>地球<span class="hl">Online</span></h1><p class="tag">把人生玩成一款 MMO · 本局抽卡结果</p></header>' +
      '<div class="card">' +
      '<div class="row"><span>出生点</span><b>' + S.city.name + '</b></div>' +
      '<div class="muted">' + S.city.desc + '</div>' +
      '<div class="row"><span>家庭</span><b>' + S.fam.name + '</b></div>' +
      '<div class="muted">' + S.fam.desc + '</div>' +
      '<div class="row"><span>本局难度</span><b class="warn">' + S.diff.name + '</b></div>' +
      '<div class="muted">' + S.diff.desc + '</div>' +
      '<div class="row"><span>职业方向</span><b>' + S.jobName + '</b></div>' +
      '<div class="muted">' + ID2JOB[S.jobId].desc + '</div>' +
      '<h3>本命天赋（十连定格 ' + S.talents.length + '）</h3>' +
      S.talents.map(t => '<div class="talent ' + (t.debuff ? 'deb' : '') + '">◆ ' + t.name + ' —— <span class="muted">' + t.desc + '</span></div>').join('') +
      (S.equipment.length ? '<h3>已抽装备</h3>' + S.equipment.map(e => '<div class="talent">🎒 ' + e + '</div>').join('') : '') +
      '<div class="row"><span>初始金钱</span><b class="' + (S.money < 0 ? 'neg' : '') + '">¥' + Math.round(S.money).toLocaleString() + '</b></div>' +
      '<div class="row"><span>重生币</span><b class="ok">⬡ ' + S.meta.coins + '</b></div>' +
      '<div class="meta-row">' +
      '<button class="ghost sm" id="btn-eq" ' + (S.meta.coins < 10 ? 'disabled' : '') + '>🎲 装备十连(10)</button>' +
      '<button class="ghost sm" id="btn-inherit" ' + (S.meta.coins < 20 ? 'disabled' : '') + '>🔁 继承天赋(20)</button>' +
      '</div>' +
      '<button id="btn-start" class="primary">进入人生 ▶</button>' +
      '<div class="meta-row" style="margin-top:10px">' + slotBtns + '</div>' +
      '</div></div>';
  }

  function renderPlay() {
    checkQuest();
    const eventHtml = S.currentEvent ? (
      (() => {
        const ev = S.currentEvent;
        let choices = ev.choices.filter(c => reqOk(c.req === undefined ? null : (c.req ? c.req : null)));
        if (!choices.length) choices = ev.choices;
        return '<div class="event">' +
          '<div class="etag">' + (ev.announce ? '系统' : (ev.rel ? '关系' : ev.stage || ev.job || '里程碑')) + ' · 随机事件</div>' +
          '<h3>' + ev.title + '</h3>' +
          '<p class="edesc">' + ev.desc + '</p>' +
          '<div class="choices">' + choices.map((c, i) => '<button class="choice" data-idx="' + ev.choices.indexOf(c) + '">' + c.text + '</button>').join('') + '</div>' +
          '</div>';
      })()
    ) : (
      '<div class="event calm">' +
      '<div class="etag">' + getStage(S.age) + ' · 本年可操作</div>' +
      '<h3>今年你想怎么过？</h3>' +
      '<p class="edesc">分配你的精力（⚡' + S.ap + '/' + S.apMax + '），做点实事，再「推进一年」触发剧情。</p>' +
      '<div class="devote">' +
      '<button class="dev" data-dev="work">💼 打工<small>+钱·财运</small></button>' +
      '<button class="dev" data-dev="study">📖 进修<small>+属性·经验</small></button>' +
      '<button class="dev" data-dev="social">🤝 社交<small>+情商·关系</small></button>' +
      '<button class="dev" data-dev="health">🏃 养生<small>+体力</small></button>' +
      '<button class="dev" data-dev="fun">🎉 娱乐<small>+运气·颜值</small></button>' +
      '</div>' +
      '<div class="play-extra">' +
      '<button class="ghost sm" data-extra="exchange">📈 交易所</button>' +
      '<button class="ghost sm" data-mini="red">🧧 抢红包</button>' +
      '<button class="ghost sm" data-mini="quiz">🎓 高考</button>' +
      '<button class="ghost sm" data-mini="wheel">🎡 命运轮盘</button>' +
      '</div>' +
      (S.ap > 0 ? '' : '<p class="muted">精力用尽，点「推进一年」进入下一年吧。</p>') +
      '</div>'
    );
    const footer = S.currentEvent ? '' : '<div class="footer"><button id="btn-advance" class="primary">推进一年 ▶</button></div>';
    const skillBtns = SKILLS.filter(s => !S.skills[s.id]).slice(0, 4).map(s =>
      '<button class="ghost sm skillbtn" data-skill="' + s.id + '" ' + (S.exp < s.cost ? 'disabled' : '') + '>📚 ' + s.name + '(' + s.cost + ')</button>'
    ).join('');
    const slotBtns = [0, 1, 2].map(i => '<button class="ghost sm" data-save="' + i + '">💾 槽' + (i + 1) + '</button>').join('');

    return '' +
      '<div class="wrap">' +
      '<header class="top hud">' +
      '<span>年龄 <b>' + S.age + '</b></span>' +
      '<span>难度 <b class="warn">' + S.diff.name + '</b></span>' +
      '<span>' + S.city.name + '</span>' +
      '<span>' + S.jobName + (S.retired ? '(退)' : '') + '</span>' +
      '<span>⚡' + S.ap + '/' + S.apMax + '</span>' +
      '<span class="rank" style="color:' + (S.rank ? S.rank.color : '#ef9f27') + '">⬡' + S.meta.coins + '</span>' +
      '</header>' +
      '<div class="layout">' +
      '<aside class="panel">' +
      '<h3>属性面板</h3>' + attrBars() +
      '<h3>资产</h3>' +
      '<div class="row"><span>金钱</span><b class="' + (S.money < 0 ? 'neg' : '') + '">¥' + Math.round(S.money).toLocaleString() + '</b></div>' +
      '<div class="row"><span>负债</span><b class="' + (S.debt > 0 ? 'neg' : '') + '">¥' + Math.round(S.debt).toLocaleString() + '</b></div>' +
      '<div class="row"><span>房产</span><b>' + (S.house ? '有房' : '租房') + '</b></div>' +
      '<div class="row"><span>被动收入</span><b class="ok">¥' + Math.round(S.passive.rent + S.passive.dividend).toLocaleString() + '</b></div>' +
      '<div class="row"><span>持股</span><b>' + S.stock.shares + ' 股</b></div>' +
      '<div class="row"><span>经验</span><b>' + S.exp + '</b></div>' +
      '<h3>技能 (' + Object.keys(S.skills).length + ')</h3>' +
      '<div class="achs">' + SKILLS.filter(s => S.skills[s.id]).map(s => '<span class="ach on" title="' + s.desc + '">' + s.name + '</span>').join('') + '</div>' +
      '<div class="skillrow">' + skillBtns + '</div>' +
      '<button id="btn-sign" class="ghost" ' + (S.checkedToday ? 'disabled' : '') + '>' + (S.checkedToday ? '今日已签到 ✓ (' + S.streak + '天)' : '每日签到 +补给') + '</button>' +
      '</aside>' +
      '<main class="panel">' + eventHtml + '</main>' +
      '<aside class="panel">' +
      relPanel() +
      questPanel() +
      '<h3>时间线</h3>' +
      '<div class="log">' + [...S.log].slice(-16).reverse().map(l => '<div class="li">' + l + '</div>').join('') + '</div>' +
      '<h3>成就 (' + S.achievements.length + '/' + ACHIEVEMENTS.length + ')</h3>' +
      '<div class="achs">' + ACHIEVEMENTS.map(a => '<span class="ach ' + (S.achievements.includes(a.id) ? 'on' : '') + (a.hidden && !S.achievements.includes(a.id) ? ' hid' : '') + '" title="' + a.desc + '">' + (a.hidden && !S.achievements.includes(a.id) ? '???' : a.name) + '</span>').join('') + '</div>' +
      '<div class="slotrow">' + slotBtns + '<button class="ghost sm" id="btn-set">⚙</button></div>' +
      '</aside>' +
      '</div>' + footer + '</div>';
  }

  function renderEnd() {
    const e = S.ending;
    const card = drawCard().toDataURL('image/png');
    return '' +
      '<div class="wrap"><div class="end">' +
      '<div class="etag">本局结束</div>' +
      '<h1 class="ending" style="color:' + (S.rank ? S.rank.color : '#ef9f27') + '">' + e.title + '</h1>' +
      '<p class="edesc">' + e.desc + '</p>' +
      '<div class="score">本局评分 <b>' + S.score + '</b> · <span style="color:' + (S.rank ? S.rank.color : '#ef9f27') + '">' + S.rank.name + '</span></div>' +
      '<img class="cardimg" src="' + card + '" alt="人生名片" />' +
      '<div class="stats">' +
      '<div>年龄 ' + S.age + '</div>' +
      '<div>金钱 ¥' + Math.round(S.money).toLocaleString() + '</div>' +
      '<div>负债 ¥' + Math.round(S.debt).toLocaleString() + '</div>' +
      '<div>房产 ' + (S.house ? '有' : '无') + '</div>' +
      '<div>持股 ' + S.stock.shares + '</div>' +
      '<div>成就 ' + S.achievements.length + '</div>' +
      '<div>重生币 ⬡' + S.meta.coins + '</div>' +
      '</div>' +
      '<div class="meta-row">' +
      '<button id="btn-card" class="ghost sm">⬇ 下载名片</button>' +
      '<button id="btn-restart" class="primary sm">重开一局 ↻</button>' +
      '</div>' +
      '<p class="muted" style="margin-top:10px">提示：用重生币可在开局抽装备/继承天赋，玩得越久越强（多周目）。</p>' +
      '</div></div>';
  }

  // ---------- 弹层：技能 / 设置 ----------
  function openSkills() {
    const overlay = document.createElement('div'); overlay.className = 'modal';
    overlay.innerHTML = '<div class="modal-box"><h3>📚 技能学习（经验 ' + S.exp + '）</h3>' +
      SKILLS.map(s => '<div class="skill-item"><div><b>' + s.name + '</b> <span class="muted">' + s.desc + '</span></div>' +
        '<button class="ghost sm" data-ls="' + s.id + '" ' + (S.skills[s.id] || S.exp < s.cost ? 'disabled' : '') + '>' + (S.skills[s.id] ? '已学' : '学(' + s.cost + ')') + '</button></div>').join('') +
      '<button class="primary" id="sk-close">关闭</button></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#sk-close').onclick = () => document.body.removeChild(overlay);
    overlay.querySelectorAll('[data-ls]').forEach(b => b.onclick = () => learnSkill(b.dataset.ls));
  }
  function openSettings() {
    const overlay = document.createElement('div'); overlay.className = 'modal';
    overlay.innerHTML = '<div class="modal-box"><h3>⚙ 设置</h3>' +
      '<label class="setrow"><span>音效</span><input type="checkbox" id="set-sound" ' + (S.settings.sound ? 'checked' : '') + '></label>' +
      '<label class="setrow"><span>背景音乐</span><input type="checkbox" id="set-bgm" ' + (S.settings.bgm ? 'checked' : '') + '></label>' +
      '<p class="muted">文字速度等更多设置，敬请期待。</p>' +
      '<button class="primary" id="set-close">完成</button></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#set-sound').onchange = e => { S.settings.sound = e.target.checked; saveSettings(); if (S.settings.sound) ensureAudio(); };
    overlay.querySelector('#set-bgm').onchange = e => { if (e.target.checked !== S.settings.bgm) toggleBGM(); };
    overlay.querySelector('#set-close').onclick = () => document.body.removeChild(overlay);
  }

  function render() {
    const root = app();
    if (S.phase === 'start') root.innerHTML = renderStart();
    else if (S.phase === 'play') root.innerHTML = renderPlay();
    else if (S.phase === 'end') root.innerHTML = renderEnd();
    else { root.innerHTML = ''; return; }

    if (S.phase === 'start') {
      document.getElementById('btn-start').onclick = () => { ensureAudio(); SFX.click(); startPlay(); };
      const eq = document.getElementById('btn-eq'); if (eq) eq.onclick = () => { ensureAudio(); gachaEquip(); };
      const inh = document.getElementById('btn-inherit'); if (inh) inh.onclick = () => { ensureAudio(); inheritTalent(); };
      root.querySelectorAll('[data-load]').forEach(b => b.onclick = () => loadGame(parseInt(b.dataset.load, 10)));
    } else if (S.phase === 'play') {
      root.querySelectorAll('.choice').forEach(b => b.onclick = () => chooseOption(parseInt(b.dataset.idx, 10)));
      const adv = document.getElementById('btn-advance'); if (adv) adv.onclick = advanceYear;
      const sg = document.getElementById('btn-sign'); if (sg) sg.onclick = signIn;
      root.querySelectorAll('.skillbtn').forEach(b => b.onclick = () => learnSkill(b.dataset.skill));
      root.querySelectorAll('[data-dev]').forEach(b => b.onclick = () => devote(b.dataset.dev));
      root.querySelectorAll('[data-extra]').forEach(b => b.onclick = () => { if (b.dataset.extra === 'exchange') openExchange(); });
      root.querySelectorAll('[data-mini]').forEach(b => b.onclick = () => {
        const m = b.dataset.mini; if (m === 'red') openRed(); else if (m === 'quiz') openQuiz(); else openWheel();
      });
      root.querySelectorAll('[data-save]').forEach(b => b.onclick = () => saveGame(parseInt(b.dataset.save, 10)));
      const set = document.getElementById('btn-set'); if (set) set.onclick = openSettings;
    } else {
      document.getElementById('btn-restart').onclick = () => { document.body.querySelectorAll('.modal,.gacha').forEach(m => m.remove()); newGame(); };
      document.getElementById('btn-card').onclick = downloadCard;
    }
  }

  // 首次启动
  newGame();
  render();
})();
