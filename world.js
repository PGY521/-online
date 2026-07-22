// 地球Online · 3D 世界（v4）
// 第三人称自由探索：WASD 移动 + 鼠标拖拽转角 + Shift 跑
// 走近建筑/路人按 E 触发人生事件（复用 data.js 的 EVENTS 文案）
// 纯静态、非 ES module，可直接 file:// 双击运行

(function () {
  'use strict';

  // ---------- 引擎检查 ----------
  if (typeof THREE === 'undefined') {
    var intro = document.getElementById('intro');
    if (intro) intro.innerHTML = '<div class="card"><h1 class="err">3D 引擎未加载</h1><p class="muted">three.min.js 缺失，请确认它与本页在同一目录。</p></div>';
    return;
  }

  // ---------- DOM ----------
  var $c = document.getElementById('c');
  var $stats = document.getElementById('stats');
  var $log = document.getElementById('log');
  var $prompt = document.getElementById('prompt');
  var $intro = document.getElementById('intro');
  var $enter = document.getElementById('enter');
  var $evt = document.getElementById('evt');
  var $evtStage = $evt.querySelector('.evt-stage');
  var $evtTitle = $evt.querySelector('.evt-title');
  var $evtDesc = $evt.querySelector('.evt-desc');
  var $evtChoices = $evt.querySelector('.evt-choices');
  var $evtResult = $evt.querySelector('.evt-result');
  var $evtCont = $evt.querySelector('.evt-cont');
  var $evtContBtn = document.getElementById('evt-cont-btn');

  // ---------- 工具 ----------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }

  // ---------- 数据（复用 data.js；缺失则兜底） ----------
  var ATTRS = (typeof ATTRS !== 'undefined') ? ATTRS : ['智商', '体力', '颜值', '情商', '财运', '运气'];
  var EVENTS = (typeof EVENTS !== 'undefined') ? EVENTS : [];
  var POOLS = {};
  EVENTS.forEach(function (e) { (POOLS[e.stage] = POOLS[e.stage] || []).push(e); });

  function stageOf(age) {
    if (age < 12) return '童年';
    if (age < 18) return '少年';
    if (age < 36) return '青年';
    if (age < 60) return '中年';
    return '老年';
  }

  // ---------- 世界状态（3D 独立，不依赖 game.js 的 S） ----------
  var W = { attrs: {}, money: 5000, debt: 0, exp: 0, age: 6, usedIds: {} };
  ATTRS.forEach(function (a) { W.attrs[a] = 50; });

  function log(html) {
    var d = document.createElement('div');
    d.className = 'li';
    d.innerHTML = html;
    $log.insertBefore(d, $log.firstChild);
    while ($log.children.length > 14) $log.removeChild($log.lastChild);
  }

  function renderStats() {
    var bars = ATTRS.map(function (a) {
      var v = W.attrs[a];
      return '<div>' + a + ' <b>' + Math.round(v) + '</b>' +
        ' <span style="display:inline-block;width:70px;height:7px;background:#2e2e3e;border-radius:4px;vertical-align:middle;overflow:hidden">' +
        '<span style="display:block;height:100%;width:' + v + '%;background:' +
        (v >= 60 ? '#5fd17a' : v >= 35 ? '#ef9f27' : '#ff6b6b') + '"></span></span></div>';
    }).join('');
    $stats.innerHTML =
      '<div style="color:#ef9f27;font-weight:700;margin-bottom:4px">人生状态</div>' +
      bars +
      '<div style="margin-top:6px;border-top:1px solid #2e2e3e;padding-top:6px">💰 ' +
      Math.round(W.money).toLocaleString() + ' 元 · 📈 ' + Math.round(W.exp) + ' 经验</div>' +
      '<div style="margin-top:2px">🕐 ' + Math.round(W.age) + ' 岁 · ' + stageOf(W.age) + '</div>';
  }

  function applyEffects(eff) {
    if (!eff) return;
    if (eff.money) W.money += eff.money;
    if (eff.debt) W.debt += eff.debt;
    if (eff.exp) W.exp += eff.exp;
    if (eff.age) W.age = clamp(W.age + eff.age, 0, 90);
    if (eff.attrs) for (var k in eff.attrs) {
      if (ATTRS.indexOf(k) >= 0) W.attrs[k] = clamp(W.attrs[k] + eff.attrs[k], 0, 100);
    }
  }

  function pickEvent() {
    var st = stageOf(W.age);
    var pool = (POOLS[st] && POOLS[st].length) ? POOLS[st] : null;
    if (!pool) { for (var k in POOLS) { if (POOLS[k].length) { pool = POOLS[k]; break; } } }
    if (!pool) return null;
    var avail = pool.filter(function (e) { return !W.usedIds[e.id]; });
    if (!avail.length) { pool.forEach(function (e) { delete W.usedIds[e.id]; }); avail = pool.slice(); }
    var e = avail[randi(0, avail.length - 1)];
    W.usedIds[e.id] = true;
    return e;
  }

  // ---------- 场景 ----------
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e16);
  scene.fog = new THREE.Fog(0x0b0e16, 90, 280);

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  $c.appendChild(renderer.domElement);

  // 灯光
  var hemi = new THREE.HemisphereLight(0x8899ff, 0x202028, 0.7);
  scene.add(hemi);
  var dir = new THREE.DirectionalLight(0xfff0d0, 0.9);
  dir.position.set(70, 130, 50);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  dir.shadow.camera.near = 1;
  dir.shadow.camera.far = 420;
  dir.shadow.camera.left = -140; dir.shadow.camera.right = 140;
  dir.shadow.camera.top = 140; dir.shadow.camera.bottom = -140;
  scene.add(dir);

  // 地面
  var ground = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600),
    new THREE.MeshLambertMaterial({ color: 0x14151d })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 道路网格（浅色条带）
  var ROAD_W = 9, BLOCK = 42;
  var roadMat = new THREE.MeshLambertMaterial({ color: 0x2a2c38 });
  for (var gi = -3; gi <= 3; gi++) {
    var roadH = new THREE.Mesh(new THREE.PlaneGeometry(600, ROAD_W), roadMat);
    roadH.rotation.x = -Math.PI / 2; roadH.position.set(0, 0.02, gi * BLOCK);
    roadH.receiveShadow = true; scene.add(roadH);
    var roadV = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 600), roadMat);
    roadV.rotation.x = -Math.PI / 2; roadV.position.set(gi * BLOCK, 0.02, 0);
    roadV.receiveShadow = true; scene.add(roadV);
  }

  // 建筑 + 碰撞体
  var buildings = []; // {x,z,w,d,h,label,mesh}
  var PLACES = ['网吧', '房产中介', '相亲角', '学校', '互联网大厂', '医院', '彩票站',
    '健身房', '菜市场', '直播基地', '考公培训班', '创业园', '奶茶店', '人才市场', '银行'];
  var bColors = [0x3a4a6b, 0x4b3a5b, 0x355b4b, 0x5b4b3a, 0x42424f, 0x2f4a5b];
  var bx = 0;
  for (var gx = -3; gx <= 3; gx++) {
    for (var gz = -3; gz <= 3; gz++) {
      if (Math.abs(gx) <= 0 && Math.abs(gz) <= 0) continue; // 中心留作广场
      var count = randi(1, 3);
      for (var b = 0; b < count; b++) {
        var w = rand(9, 16), d = rand(9, 16), h = rand(12, 46);
        var ox = gx * BLOCK + rand(-9, 9);
        var oz = gz * BLOCK + rand(-9, 9);
        var col = bColors[bx % bColors.length]; bx++;
        var mesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshLambertMaterial({ color: col })
        );
        mesh.position.set(ox, h / 2, oz);
        mesh.castShadow = true; mesh.receiveShadow = true;
        scene.add(mesh);
        // 楼顶小灯，增加辨识
        var cap = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.5, 1.2, d * 0.5),
          new THREE.MeshLambertMaterial({ color: 0xef9f27, emissive: 0x6b4a00 })
        );
        cap.position.set(ox, h + 0.6, oz); scene.add(cap);
        buildings.push({
          x: ox, z: oz, w: w, d: d, h: h,
          label: PLACES[randi(0, PLACES.length - 1)], mesh: mesh
        });
      }
    }
  }

  // 树 & 路灯（装饰，无碰撞）
  function addTree(x, z) {
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 3, 6),
      new THREE.MeshLambertMaterial({ color: 0x5a3d2b }));
    trunk.position.set(x, 1.5, z); trunk.castShadow = true; scene.add(trunk);
    var leaf = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 7),
      new THREE.MeshLambertMaterial({ color: 0x2f6b3f }));
    leaf.position.set(x, 6, z); leaf.castShadow = true; scene.add(leaf);
  }
  function addLamp(x, z) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 7, 6),
      new THREE.MeshLambertMaterial({ color: 0x33333f }));
    post.position.set(x, 3.5, z); scene.add(post);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xfff2c0, emissive: 0xffcc66 }));
    bulb.position.set(x, 7.2, z); scene.add(bulb);
  }
  for (var li = -3; li <= 3; li++) {
    addLamp(li * BLOCK + BLOCK / 2, -3 * BLOCK + BLOCK / 2);
    addLamp(li * BLOCK + BLOCK / 2, 3 * BLOCK - BLOCK / 2);
    addLamp(-3 * BLOCK + BLOCK / 2, li * BLOCK + BLOCK / 2);
    addLamp(3 * BLOCK - BLOCK / 2, li * BLOCK + BLOCK / 2);
  }
  for (var ti = 0; ti < 40; ti++) {
    addTree(rand(-130, 130), rand(-130, 130));
  }

  // ---------- 玩家 ----------
  var player = new THREE.Group();
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.4, 10),
    new THREE.MeshLambertMaterial({ color: 0x4d96ff }));
  body.position.y = 1.2; body.castShadow = true; player.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 12),
    new THREE.MeshLambertMaterial({ color: 0xf2c79a }));
  head.position.y = 2.9; head.castShadow = true; player.add(head);
  player.position.set(0, 0, 0);
  scene.add(player);

  // ---------- NPC ----------
  var NPC_NAMES = ['隔壁老王', '催婚的妈', '前同事', '大学室友', '房产中介', '神秘投资人',
    '相亲对象', '健身教练', '网友', '老板', '快递小哥', '广场舞阿姨'];
  var npcs = [];
  function makeNpc() {
    var g = new THREE.Group();
    var c = [0xff6b6b, 0x5fd17a, 0xef9f27, 0x9b6bff, 0xff9bd1][randi(0, 4)];
    var b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 2.2, 9),
      new THREE.MeshLambertMaterial({ color: c }));
    b.position.y = 1.1; b.castShadow = true; g.add(b);
    var hd = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 10),
      new THREE.MeshLambertMaterial({ color: 0xf2c79a }));
    hd.position.y = 2.6; hd.castShadow = true; g.add(hd);
    g.position.set(rand(-90, 90), 0, rand(-90, 90));
    scene.add(g);
    return { group: g, target: new THREE.Vector3(rand(-90, 90), 0, rand(-90, 90)), speed: rand(2, 4), label: NPC_NAMES[randi(0, NPC_NAMES.length - 1)] };
  }
  for (var ni = 0; ni < 7; ni++) npcs.push(makeNpc());

  // ---------- 交互体（建筑 + NPC） ----------
  function nearestInteractable() {
    var best = null, bestD = 7.0; // 触发半径
    player.getWorldPosition(tmpV);
    var px = player.position.x, pz = player.position.z;
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var dx = px - b.x, dz = pz - b.z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < bestD) { bestD = dist; best = { type: 'building', ref: b, label: b.label }; }
    }
    for (var j = 0; j < npcs.length; j++) {
      var n = npcs[j];
      var ndx = px - n.group.position.x, ndz = pz - n.group.position.z;
      var nd = Math.sqrt(ndx * ndx + ndz * ndz);
      if (nd < bestD) { bestD = nd; best = { type: 'npc', ref: n, label: n.label }; }
    }
    return best;
  }

  // ---------- 控制状态 ----------
  var keys = {};
  var started = false;
  var paused = false;
  var camYaw = 0, camPitch = 0.42;
  var dragging = false, lastX = 0, lastY = 0;
  var tmpV = new THREE.Vector3();

  // ---------- 事件卡 ----------
  function openEvent(target) {
    var e = pickEvent();
    if (!e) { endGame(); return; }
    paused = true;
    $evtStage.textContent = '【' + stageOf(W.age) + '】' + (target ? target.label : '');
    $evtTitle.textContent = e.title;
    $evtDesc.textContent = e.desc;
    $evtResult.textContent = '';
    $evtCont.style.display = 'none';
    $evtChoices.innerHTML = '';
    (e.choices || []).forEach(function (ch) {
      var btn = document.createElement('button');
      btn.textContent = ch.text;
      btn.onclick = function () {
        applyEffects(ch.effects);
        W.age += randi(2, 5);
        $evtResult.textContent = (ch.result || '（无话可说）');
        Array.prototype.forEach.call($evtChoices.children, function (b) { b.disabled = true; });
        $evtCont.style.display = 'block';
        log('【' + stageOf(W.age) + '】' + e.title + ' → ' + ch.text);
        renderStats();
        checkEnd();
      };
      $evtChoices.appendChild(btn);
    });
    $evt.classList.add('show');
  }

  function closeEvent() {
    $evt.classList.remove('show');
    paused = false;
  }
  $evtContBtn.onclick = closeEvent;

  function endGame() {
    paused = true;
    var avg = ATTRS.reduce(function (s, a) { return s + W.attrs[a]; }, 0) / ATTRS.length;
    var rank = avg >= 75 ? '人生赢家' : avg >= 55 ? '稳健通关' : avg >= 35 ? '平凡大多数' : '硬核幸存者';
    $evtStage.textContent = '【人生结算】';
    $evtTitle.textContent = '你走到了 ' + Math.round(W.age) + ' 岁 · ' + rank;
    $evtDesc.textContent = '最终属性均值 ' + Math.round(avg) + '，存款 ¥' + Math.round(W.money).toLocaleString() +
      '，经验 ' + Math.round(W.exp) + '。这就是你在地球Online 的这局。';
    $evtChoices.innerHTML = '';
    $evtResult.textContent = '想再来一局？点下面的按钮重开。';
    $evtCont.style.display = 'block';
    $evtContBtn.textContent = '重开一局 ↻';
    $evtContBtn.onclick = function () { window.location.reload(); };
    $evt.classList.add('show');
    log('【结算】' + rank + ' · 均值 ' + Math.round(avg));
  }

  function checkEnd() {
    if (W.age >= 80) endGame();
  }

  // ---------- 输入 ----------
  window.addEventListener('keydown', function (ev) {
    if (!started) return;
    var k = ev.key.toLowerCase();
    keys[k] = true;
    if (k === 'e' && !paused) {
      var t = nearestInteractable();
      if (t) openEvent(t);
    }
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) ev.preventDefault();
  });
  window.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; });

  renderer.domElement.addEventListener('mousedown', function (ev) {
    if (paused) return;
    dragging = true; lastX = ev.clientX; lastY = ev.clientY;
  });
  window.addEventListener('mouseup', function () { dragging = false; });
  window.addEventListener('mousemove', function (ev) {
    if (!dragging || paused) return;
    var dx = ev.clientX - lastX, dy = ev.clientY - lastY;
    lastX = ev.clientX; lastY = ev.clientY;
    camYaw -= dx * 0.005;
    camPitch = clamp(camPitch + dy * 0.004, 0.08, 1.2);
  });
  // 触屏拖拽
  renderer.domElement.addEventListener('touchstart', function (ev) {
    if (paused || !ev.touches[0]) return;
    dragging = true; lastX = ev.touches[0].clientX; lastY = ev.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function (ev) {
    if (!dragging || paused || !ev.touches[0]) return;
    var dx = ev.touches[0].clientX - lastX, dy = ev.touches[0].clientY - lastY;
    lastX = ev.touches[0].clientX; lastY = ev.touches[0].clientY;
    camYaw -= dx * 0.005;
    camPitch = clamp(camPitch + dy * 0.004, 0.08, 1.2);
  }, { passive: true });
  window.addEventListener('touchend', function () { dragging = false; });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- 碰撞解析（圆 vs AABB） ----------
  function resolveCollision(px, pz, r) {
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var halfW = b.w / 2 + r, halfD = b.d / 2 + r;
      var cx = clamp(px, b.x - halfW, b.x + halfW);
      var cz = clamp(pz, b.z - halfD, b.z + halfD);
      var dx = px - cx, dz = pz - cz;
      var d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        var d = Math.sqrt(d2) || 0.0001;
        var push = (r - d);
        px += (dx / d) * push;
        pz += (dz / d) * push;
      }
    }
    px = clamp(px, -140, 140);
    pz = clamp(pz, -140, 140);
    return [px, pz];
  }

  // ---------- 主循环 ----------
  var clock = new THREE.Clock();
  var forward = new THREE.Vector3();
  var right = new THREE.Vector3();
  var move = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);

    if (started && !paused) {
      // 相机朝向（地面投影）
      forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));

      move.set(0, 0, 0);
      if (keys['w']) move.add(forward);
      if (keys['s']) move.sub(forward);
      if (keys['d']) move.add(right);
      if (keys['a']) move.sub(right);

      if (move.lengthSq() > 0) {
        move.normalize();
        var speed = (keys['shift'] ? 14 : 7);
        var nx = player.position.x + move.x * speed * dt;
        var nz = player.position.z + move.z * speed * dt;
        var res = resolveCollision(nx, nz, 0.9);
        player.position.x = res[0];
        player.position.z = res[1];
        // 朝向移动方向
        player.rotation.y = Math.atan2(move.x, move.z);
      }

      // NPC 游荡
      for (var j = 0; j < npcs.length; j++) {
        var n = npcs[j];
        var dirv = tmpV.copy(n.target).sub(n.group.position); dirv.y = 0;
        var dist = dirv.length();
        if (dist < 1.0) {
          n.target.set(rand(-90, 90), 0, rand(-90, 90));
        } else {
          dirv.normalize();
          n.group.position.x += dirv.x * n.speed * dt;
          n.group.position.z += dirv.z * n.speed * dt;
          n.group.rotation.y = Math.atan2(dirv.x, dirv.z);
        }
      }

      // 交互提示
      var t = nearestInteractable();
      if (t) {
        $prompt.style.display = 'block';
        $prompt.textContent = '按 E 互动 · ' + t.label;
      } else {
        $prompt.style.display = 'none';
      }
    }

    // 相机跟随
    var target = tmpV.set(player.position.x, player.position.y + 2.6, player.position.z);
    var dist0 = 14;
    var camX = target.x + Math.sin(camYaw) * Math.cos(camPitch) * dist0;
    var camY = target.y + Math.sin(camPitch) * dist0 + 2;
    var camZ = target.z + Math.cos(camYaw) * Math.cos(camPitch) * dist0;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(target);

    renderer.render(scene, camera);
  }
  animate();

  // ---------- 启动 ----------
  renderStats();
  log('【系统】城市已生成，' + buildings.length + ' 栋楼、' + npcs.length + ' 个路人在游荡。走近它们按 E。');
  $enter.addEventListener('click', function () {
    started = true;
    $intro.style.display = 'none';
    log('【出生】你在 3D 城市降生，开局 6 岁。去闯吧。');
  });
})();
