// ==========================================================
// 王瑞 · 个人网站  小脚本
//
//  ★ 你要改的只有下面这一行：把邮箱填进去，留言功能才能真正发出去。
//
// 干四件小事：
//   1. 页脚年份自动更新
//   2. 滚动到该出现的时候淡入
//   3. 右上角按钮循环换皮肤（暖色纸感 → 暗色电影感 → 极简黑白），选择会记住
//   4. 留言：拼成一封邮件，交给电脑上的邮箱软件发出去
// ==========================================================

const CONTACT_EMAIL = ''; // ← 填你的邮箱，例如 'wangrui@example.com'

// ---------- 1. 页脚年份 ----------
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- 2. 皮肤切换 ----------
const THEME_KEY = 'wr-theme-v2';
const THEMES = [
  { id: 'dark', label: '纯黑夜场', short: '夜场' },
  { id: 'paper', label: '米白纸感', short: '米白' },
  { id: 'light', label: '极简白', short: '纯白' },
];
const themeBtn = document.getElementById('themeBtn');
const root = document.documentElement;

function applyTheme(id) {
  // dark 是默认皮肤，不加 data-theme 属性；另两套加属性覆盖变量
  if (id && id !== 'dark') root.setAttribute('data-theme', id);
  else root.removeAttribute('data-theme');

  if (themeBtn) {
    const next = nextTheme(id || 'dark');
    themeBtn.textContent = '换成' + next.short;
    themeBtn.title = '当前：' + (THEMES.find((t) => t.id === (id || 'dark')) || THEMES[0]).label;
  }
}

function nextTheme(id) {
  const i = THEMES.findIndex((t) => t.id === id);
  return THEMES[(i + 1) % THEMES.length];
}

let saved = null;
try { saved = localStorage.getItem(THEME_KEY); } catch (e) { saved = null; }
const startTheme = THEMES.some((t) => t.id === saved) ? saved : 'dark';
applyTheme(startTheme);

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') || 'dark';
    const next = nextTheme(current);
    applyTheme(next.id);
    try { localStorage.setItem(THEME_KEY, next.id); } catch (e) { /* 隐身模式忽略 */ }
  });
}

// ---------- 3. 滚动淡入 ----------
const targets = document.querySelectorAll('.section-head, .about-body, .tools, .work, .section-lead, .svc-group-title, .services li, .flow li, .faq-item, .posts li, .contact-list, .contact-lead, .guest');

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  targets.forEach((el) => el.classList.add('reveal'));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  targets.forEach((el) => io.observe(el));
}

// ---------- 4. 留言 ----------
const guestForm = document.getElementById('guestForm');
const guestStatus = document.getElementById('guestStatus');
const guestCopy = document.getElementById('guestCopy');
const WECHAT_ID = 'Whwey123134';

function setStatus(text) {
  if (guestStatus) guestStatus.textContent = text;
}

// 复制到剪贴板：新版浏览器用它，老环境/被拒绝时退回「选中 + execCommand」
// 加超时兜底：有些环境 writeText 既不成功也不报错，会一直挂着，界面就卡住不反馈了
function copyText(text) {
  const fallback = () => Promise.resolve(legacyCopy(text));

  if (navigator.clipboard && navigator.clipboard.writeText) {
    const attempt = navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);

    const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), 700));

    return Promise.race([attempt, timeout]).then((res) => (res === true ? true : fallback()));
  }

  return fallback();
}

function legacyCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

// 联系方式那栏：点微信号直接复制
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', () => {
    copyText(btn.dataset.copy).then((ok) => {
      const old = btn.textContent;
      btn.textContent = ok ? '已复制 ✓' : '复制失败，手抄一下';
      setTimeout(() => { btn.textContent = old; }, 1600);
    });
  });
});

if (guestForm) {
  guestForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = (guestForm.querySelector('#gName').value || '').trim();
    const message = (guestForm.querySelector('#gMsg').value || '').trim();

    if (!message) {
      setStatus('先写两句再发吧，空的我收不到东西。');
      return;
    }

    // 邮箱还没配好：不假装能发出去，改成「复制走，发微信」
    if (!CONTACT_EMAIL) {
      const composed = message + '\n\n—— 来自网站留言，称呼：' + (name || '匿名');
      if (guestCopy) {
        guestCopy.hidden = false;
        guestCopy.dataset.text = composed;
      }
      setStatus('邮箱还没配好，先用微信：点「复制留言」，再把内容发给 ' + WECHAT_ID + '。');
      return;
    }

    const subject = encodeURIComponent('网站留言｜' + (name || '匿名访客'));
    const body = encodeURIComponent(message + '\n\n—— 来自网站留言，称呼：' + (name || '匿名'));
    const mailto = 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;

    setStatus('正在打开你电脑上的邮箱软件……如果没反应，说明这台机器没配邮件软件，把内容复制下来直接发我。');
    window.location.href = mailto;
  });
}

if (guestCopy) {
  guestCopy.addEventListener('click', () => {
    copyText(guestCopy.dataset.text || '').then((ok) => {
      const old = guestCopy.textContent;
      guestCopy.textContent = ok ? '已复制 ✓ 发微信' : '复制失败，手动选一下';
      setTimeout(() => { guestCopy.textContent = old; }, 1800);
    });
  });
}

// ---------- 6. 顶部阅读进度线 ----------
const progressEl = document.getElementById('progress');

function updateProgress() {
  if (!progressEl) return;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const pct = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressEl.style.width = Math.min(100, Math.max(0, pct)) + '%';
}

window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();

// ---------- 5. 大肥鱼挂件 ----------
// 形象：如果 images/mascot.jpg 存在，就用这张图盖在矢量替身上；不存在就保持矢量替身。
// 用「先试探加载、成功才插入」的写法，这样即使有人关了 JS，页面也不会出现破图图标。
const MASCOT_SRC = 'images/mascot.jpg';
const mascotProbe = new Image();
mascotProbe.onload = () => {
  document.querySelectorAll('.dfy-btn, .dfy-head .dfy-avatar').forEach((box) => {
    const img = document.createElement('img');
    img.src = MASCOT_SRC;
    img.alt = '';
    box.appendChild(img);
  });
};
mascotProbe.src = MASCOT_SRC;

// 现在它答的是下面这张表里的固定答案（关键词匹配），不联网、不花钱。
// 以后接上大模型：把 reply() 换成一个请求自己后端的函数就行（后端可以放在你租的服务器上）。

const DFY_REPLIES = [
  {
    k: ['报价', '价格', '多少钱', '费用', '预算', '贵'],
    a: '影像按项目或按集算；Bot、知识库按需求估工时；本地部署要另加机器和算力钱。你把需求说清楚（做什么、多长、什么时候要），我让王瑞给你核一遍。',
  },
  {
    k: ['短剧', '视频', '片子', '成片', '宣传片', '广告'],
    a: '从剧本到成片一条线：写脚本、拆分镜、生画面、配音、剪辑。先定集数和时长，报价才有准头。',
  },
  {
    k: ['bot', '机器人', '客服', '自动回复', '微信', 'qq', '群'],
    a: '定制 Bot 这活能做：微信群、QQ、网页里都能挂，接你的资料、按你的话术回，能报价、能派单、能转人工。',
  },
  {
    k: ['rag', 'rog', '知识库', '资料', '文档', '问答'],
    a: 'RAG（也就是知识库）通俗说：先让 AI 翻你的资料，再张嘴回答，答案能带出处。你手上的手册、图纸说明、报价单，整理干净了效果最好。',
  },
  {
    k: ['本地部署', '私有化', '大模型', '部署', '显存', '显卡'],
    a: '本地部署 = 把模型装在你自己的机器或服务器上，数据不出门、不按次付费。前提是有一台常驻显存的机器，机器和电费单算。',
  },
  {
    k: ['能做什么', '服务', '做什么', '业务', '会什么'],
    a: '两条线：影像（短剧、宣传片、分镜脚本、视觉定调）和 AI 工程（定制 Bot、本地部署、RAG 知识库、AI 创意）。页面上「能做什么」那段写了细的。',
  },
  {
    k: ['作品', '案例', '样片', '看片'],
    a: '作品区还在整理，暂时是占位格子。急的话在「给我留言」写两句，王瑞看到会发样片给你。',
  },
  {
    k: ['联系', '邮箱', '怎么找', '电话', '加你'],
    a: '往下拉到「找我」：邮箱和微信还没填（王瑞正在补）；留言框现在能用，填完点发送会进他邮箱。',
  },
  {
    k: ['你好', '在吗', 'hi', 'hello', '嗨', '喂'],
    a: '哼，来了。想问什么？报价、能不能做、怎么做，随便挑，答不上我转给王瑞。',
  },
  {
    k: ['谢谢', '感谢', '辛苦', '多谢'],
    a: '嘿嘿，不客气。有活记得找我——我吃白饭全靠你。',
  },
];

const DFY_FALLBACK =
  '这句我得转给王瑞：往下拉到「给我留言」写两句，他看得到；急的话也可以按页面上的邮箱直接发他。';

const dfyRoot = document.getElementById('dfy');
const dfyBtn = document.getElementById('dfyBtn');
const dfyClose = document.getElementById('dfyClose');
const dfyPanel = document.getElementById('dfyPanel');
const dfyLog = document.getElementById('dfyLog');
const dfyForm = document.getElementById('dfyForm');
const dfyInput = document.getElementById('dfyInput');
const dfyQuick = document.getElementById('dfyQuick');

let dfyGreeted = false;

function dfyAdd(text, who) {
  if (!dfyLog) return;
  const el = document.createElement('div');
  el.className = 'dfy-msg ' + who;
  el.textContent = text;
  dfyLog.appendChild(el);
  dfyLog.scrollTop = dfyLog.scrollHeight;
}

function dfyAnswer(question) {
  const q = (question || '').toLowerCase();
  for (const item of DFY_REPLIES) {
    if (item.k.some((key) => q.includes(key))) return item.a;
  }
  return DFY_FALLBACK;
}

function dfyAsk(text) {
  const q = (text || '').trim();
  if (!q) return;
  dfyAdd(q, 'me');
  dfyInput.value = '';
  // 装一下思考，别秒回得太假
  setTimeout(() => dfyAdd(dfyAnswer(q), 'bot'), 320);
}

function dfySetOpen(open) {
  if (!dfyRoot || !dfyBtn) return;
  dfyRoot.classList.toggle('open', open);
  dfyBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  const heroBtn = document.getElementById('heroMascot');
  if (heroBtn) heroBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    if (!dfyGreeted) {
      dfyGreeted = true;
      dfyAdd('我是大肥鱼，王瑞的助手。报价、能不能做、怎么联系，问我就行——答不上我把话带给王瑞。', 'bot');
    }
    if (dfyInput) dfyInput.focus();
  }
}

if (dfyBtn) {
  dfyBtn.addEventListener('click', () => dfySetOpen(!dfyRoot.classList.contains('open')));
}
if (dfyClose) {
  dfyClose.addEventListener('click', () => dfySetOpen(false));
}
if (dfyForm) {
  dfyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    dfyAsk(dfyInput.value);
  });
}
if (dfyQuick) {
  dfyQuick.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-q]');
    if (btn) dfyAsk(btn.dataset.q);
  });
}
// 看板娘：常驻右侧，轻微跟着鼠标走；点她一下先动一动，再开口
const heroMascot = document.getElementById('heroMascot');
if (heroMascot) {
  let movingTimer = null;
  heroMascot.addEventListener('click', () => {
    heroMascot.classList.remove('is-moving');
    void heroMascot.offsetWidth;
    heroMascot.classList.add('is-moving');
    clearTimeout(movingTimer);
    movingTimer = setTimeout(() => heroMascot.classList.remove('is-moving'), 700);

    dfySetOpen(true);
  });

  // 鼠标跟随：只做几像素的位移，像人转头看，不像宠物追光点
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced && window.matchMedia('(min-width: 861px)').matches) {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let ticking = false;

    const MAX_X = 12;
    const MAX_Y = 8;

    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx)) * MAX_X;
      targetY = Math.max(-1, Math.min(1, ny)) * MAX_Y;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(step);
      }
    }, { passive: true });

    function step() {
      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      heroMascot.style.setProperty('--mx', curX.toFixed(2) + 'px');
      heroMascot.style.setProperty('--my', curY.toFixed(2) + 'px');
      if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) {
        requestAnimationFrame(step);
      } else {
        ticking = false;
      }
    }
  }
}

// 宽屏有常驻立绘，就不再显示右下角小圆头像（同一时间只留一个"她"）；窄屏立绘隐藏，小头像顶上。
if (dfyRoot) {
  const applyWidgetVisibility = () => {
    const bigMascot = window.matchMedia('(min-width: 861px)').matches;
    dfyRoot.classList.toggle('dfy-hidden', bigMascot);
  };
  window.addEventListener('resize', applyWidgetVisibility);
  applyWidgetVisibility();
}

// 点面板外面就收起来
document.addEventListener('click', (e) => {
  if (!dfyRoot || !dfyRoot.classList.contains('open')) return;
  // 点看板娘是「打开」，别被这条「点外面就关」的规则立刻关掉
  if (e.target.closest && e.target.closest('#heroMascot')) return;
  if (!dfyRoot.contains(e.target)) dfySetOpen(false);
});
// Esc 关掉
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && dfyRoot && dfyRoot.classList.contains('open')) dfySetOpen(false);
});


// ---------- 7. 横向分页 ----------
// 一屏一页：左右键、滚轮、点导航、点箭头都能切；屏内内容超长就先上下滚。
const pagerEl = document.getElementById('pager');
if (pagerEl) {
  const panels = [...pagerEl.querySelectorAll('.panel')];
  const nowEl = document.getElementById('pagerNow');
  const totalEl = document.getElementById('pagerTotal');
  const arrowBtns = [...document.querySelectorAll('.pager-arrows button')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let lockUntil = 0;

  const pad = (n) => String(n).padStart(2, '0');
  if (totalEl) totalEl.textContent = pad(panels.length);

  const syncUi = (i) => {
    current = Math.max(0, Math.min(panels.length - 1, i));
    panels.forEach((p, idx) => p.classList.toggle('is-active', idx === current));
    if (nowEl) nowEl.textContent = pad(current + 1);
    document.documentElement.classList.toggle('on-stage', panels[current].classList.contains('hero'));
    arrowBtns.forEach((b) => {
      const dir = Number(b.dataset.dir);
      b.disabled = (dir < 0 && current === 0) || (dir > 0 && current === panels.length - 1);
    });
  };

  const goTo = (i, smooth = true) => {
    const target = Math.max(0, Math.min(panels.length - 1, i));
    pagerEl.scrollTo({ left: panels[target].offsetLeft, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    syncUi(target);
  };

  // 哪一屏在视野里就点亮哪一屏
  pagerEl.addEventListener('scroll', () => {
    const i = Math.round(pagerEl.scrollLeft / pagerEl.clientWidth);
    if (i !== current) syncUi(i);
    arrowBtns.forEach((b) => {
      const dir = Number(b.dataset.dir);
      b.disabled = (dir < 0 && i === 0) || (dir > 0 && i === panels.length - 1);
    });
  }, { passive: true });

  // 导航、页脚、品牌名都改走分页
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    const id = a.getAttribute('href').slice(1);
    if (!id || id === 'top') return;
    const idx = panels.findIndex((p) => p.id === id);
    if (idx < 0) return;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(idx);
    });
  });

  // 箭头
  arrowBtns.forEach((b) => {
    b.addEventListener('click', () => goTo(current + Number(b.dataset.dir)));
  });

  // 键盘
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(current - 1); }
    if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    if (e.key === 'End') { e.preventDefault(); goTo(panels.length - 1); }
  });

  // 滚轮：屏内还能滚就让它滚，滚到头才翻页
  pagerEl.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // 横向手势交给浏览器
    const panel = panels[current];
    if (!panel) return;
    const canScroll = panel.scrollHeight > panel.clientHeight + 2;
    const atTop = panel.scrollTop <= 1;
    const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2;
    const now = Date.now();

    if (e.deltaY > 0 && (!canScroll || atBottom)) {
      e.preventDefault();
      if (now > lockUntil) { lockUntil = now + 650; goTo(current + 1); }
    } else if (e.deltaY < 0 && (!canScroll || atTop)) {
      e.preventDefault();
      if (now > lockUntil) { lockUntil = now + 650; goTo(current - 1); }
    }
  }, { passive: false });

  syncUi(0);
}
// ---------- 9. 首屏舞台：展区切换 + 立绘随鼠标微倾 ----------
(function initStage() {
  const hero = document.getElementById('hero');
  if (!hero) return;

  const word = document.getElementById('stageWord');
  const blurb = document.getElementById('stageBlurb');
  const noEl = document.getElementById('stageNo');
  const tagEl = document.getElementById('stageTag');
  const tabs = Array.prototype.slice.call(hero.querySelectorAll('.stage-tab'));

  // 三个展区的文案（想改就改这里）
  const EX = [
    {
      color: '#e9e9e7',
      ink: '#101112',
      tag: '剧本 · 分镜 · 生成 · 成片',
      word: 'AI 设计',
      sub: '我是王瑞。从一句话开始，写剧本、拆分镜、定镜头，最后交出一部能看的片子。影像之外，也搭 AI 系统——机器人、知识库、本地模型。',
    },
    {
      color: '#22303f',
      ink: '#f2f4f7',
      tag: 'Bot · 本地部署 · 知识库',
      word: 'AI 工程',
      sub: '定制的 Bot、装在自己机器上的大模型、会先翻你资料的 RAG 知识库——不连外网也能跑起来。',
    },
    {
      color: '#14151a',
      ink: '#f2f4f7',
      tag: '想到 · 试出来 · 再复用',
      word: 'AI 创意',
      sub: '想到什么就试什么。新玩法通常藏在没人认真看的地方，我先去踩一遍，能用的再交到你手上。',
    },
  ];

  const pick = (i) => {
    const ex = EX[i];
    if (!ex) return;
    hero.setAttribute('data-exhibit', String(i));
    document.documentElement.style.setProperty('--stage', ex.color);
    document.documentElement.style.setProperty('--stage-ink', ex.ink);
    if (noEl) noEl.textContent = '0' + (i + 1) + ' / 03';
    if (tagEl && ex.tag) tagEl.textContent = ex.tag;
    tabs.forEach((t, idx) => {
      const on = idx === i;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (tagEl) {
      tagEl.classList.remove('is-swap');
      void tagEl.offsetWidth;
      tagEl.classList.add('is-swap');
    }
  };

  tabs.forEach((t, i) => t.addEventListener('click', () => pick(i)));
  // 首屏默认先把舞台色同步到 html，导航底色才对得上
  document.documentElement.style.setProperty('--stage', EX[0].color);
  document.documentElement.style.setProperty('--stage-ink', EX[0].ink);
  if (tagEl) tagEl.textContent = EX[0].tag;

  // 鼠标移动：立绘做一点点 3D 倾斜（只对鼠标设备、只在首屏）
  const fine = window.matchMedia('(pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduce) return;

  const root = document.documentElement;
  let raf = 0;
  let tx = 0;
  let ty = 0;

  const readEl = document.getElementById('stageRead');

  const apply = () => {
    raf = 0;
    root.style.setProperty('--tx', tx.toFixed(2) + 'deg');
    root.style.setProperty('--ty', ty.toFixed(2) + 'deg');
    // 整块舞台的透视旋转：字在后、方块在前，一起转出真 3D 的层次
    const rx = tx * 0.5;
    const ry = ty * 0.5;
    root.style.setProperty('--rx', rx.toFixed(2) + 'deg');
    root.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    // 另外给立绘和水印一份位移，做出前后不同的视差
    root.style.setProperty('--px', (ty * 1.7).toFixed(1) + 'px');
    root.style.setProperty('--py', (tx * 1.7).toFixed(1) + 'px');
    if (readEl) {
      readEl.textContent = 'ROT ' + Math.abs(rx).toFixed(1) + '\u00b0 / ' + Math.abs(ry).toFixed(1) + '\u00b0';
    }
  };

  window.addEventListener('pointermove', (e) => {
    if (!hero.classList.contains('is-active')) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    tx = -ny * 6;
    ty = nx * 9;
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
    if (!raf) raf = requestAnimationFrame(apply);
  });
})();

/* ===== 素材库画廊 + 灯箱 ===== */
(function () {
  var gallery = document.getElementById('gallery');
  if (!gallery) return;

  var stills = [];
  for (var i = 1; i <= 13; i++) {
    var a = String(i).padStart(2, '0');
    stills.push({ src: 'images/gallery/g' + a + '-comfyui_000' + a + '.jpg', cap: 'ComfyUI 出图 ' + a });
  }
  stills.push({ src: 'images/gallery/g14-demo_a_beauty_00001.jpg', cap: '人像 · 质感试验' });
  stills.push({ src: 'images/gallery/g15-demo_b_env_00001.jpg', cap: '场景 · 质感试验' });
  stills.push({ src: 'images/gallery/g16-demo_c_anime_00001.jpg', cap: '动画风 · 质感试验' });

  var videos = [];
  for (var v = 14; v <= 19; v++) {
    var n = v - 13;
    videos.push({
      video: true,
      src: 'videos/v' + v + '.mp4',
      poster: 'images/gallery/v' + v + '-poster.jpg',
      cap: '片段 ' + String(n).padStart(2, '0')
    });
  }

  var items = stills.concat(videos);

  gallery.innerHTML = items.map(function (it, idx) {
    var thumb = it.video ? it.poster : it.src;
    return '<div class="gal-item' + (it.video ? ' is-video' : '') + '" tabindex="0" role="button" data-i="' + idx + '" aria-label="' + it.cap + '">' +
      '<img src="' + thumb + '" alt="' + it.cap + '" loading="lazy" decoding="async">' +
      '<span class="gal-cap">' + it.cap + '</span></div>';
  }).join('');

  // 灯箱
  var lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = '<button class="lightbox-close" type="button" aria-label="关闭">×</button>' +
    '<div class="lightbox-body"></div><div class="lightbox-cap"></div>';
  document.body.appendChild(lb);
  var bodyEl = lb.querySelector('.lightbox-body');
  var capEl = lb.querySelector('.lightbox-cap');

  function open(it) {
    bodyEl.innerHTML = it.video
      ? '<video src="' + it.src + '" poster="' + (it.poster || '') + '" controls autoplay muted playsinline></video>'
      : '<img src="' + it.src + '" alt="' + it.cap + '">';
    capEl.textContent = it.cap;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.classList.remove('open');
    bodyEl.innerHTML = '';
    document.body.style.overflow = '';
  }

  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target.closest('.lightbox-close')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lb.classList.contains('open')) close();
  });

  gallery.addEventListener('click', function (e) {
    var el = e.target.closest('.gal-item');
    if (el) open(items[+el.dataset.i]);
  });
  gallery.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      var el = e.target.closest('.gal-item');
      if (el) { e.preventDefault(); open(items[+el.dataset.i]); }
    }
  });

  // 筛选
  var f = document.getElementById('galFilters');
  if (f) {
    f.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      Array.prototype.forEach.call(f.children, function (x) { x.classList.toggle('on', x === b); });
      var k = b.dataset.kind;
      Array.prototype.forEach.call(gallery.querySelectorAll('.gal-item'), function (el) {
        var it = items[+el.dataset.i];
        var show = k === 'all' || (k === 'video') === !!it.video;
        el.style.display = show ? '' : 'none';
      });
    });
  }
})();

// ---------- 内页编号：把 [ 01 ]、[ 02 ] 直接写进属性，不依赖 CSS 计数器 ----------
(function numberSections() {
  var secs = document.querySelectorAll('.panel.section');
  Array.prototype.forEach.call(secs, function (panel, i) {
    var num = ('0' + (i + 1)).slice(-2);
    panel.setAttribute('data-num', num);
    var head = panel.querySelector('.section-head');
    if (head) head.setAttribute('data-num', num);
    var h2 = panel.querySelector('.section-head h2');
    if (h2) h2.setAttribute('data-num', num);
  });
})();
