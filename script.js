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

// ---------- 0. 开场封面 ----------
// 封面一直在动，点一下才进站；动画由 CSS 循环，JS 只负责退场、解锁和兜底。
const introEl = document.getElementById('intro');
if (introEl) {
  const rootEl = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion) {
    // 系统里关了动效：不摆封面，直接进站
    introEl.remove();
  } else {
    rootEl.classList.add('intro-running');

    let leaving = false;
    let finished = false;

    const finishIntro = () => {
      if (finished) return;
      finished = true;
      rootEl.classList.remove('intro-running');
      if (typeof window.__stopIntroAnim === 'function') window.__stopIntroAnim();
      introEl.remove();
    };

    const enterSite = () => {
      if (leaving) return;
      leaving = true;
      introEl.classList.add('is-leaving');
      // 万一动画事件没来，1 秒后也必须进站
      setTimeout(finishIntro, 1000);
    };

    introEl.addEventListener('click', enterSite);
    introEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        enterSite();
      }
    });
    introEl.addEventListener('animationend', (e) => {
      if (e.animationName === 'intro-wipe') finishIntro();
    });

    // 兜底：万一没人点，15 秒后自己进站，别把人关在门口
    setTimeout(enterSite, 15000);
  }
}// ---------- 1. 页脚年份 ----------
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- 2. 皮肤切换 ----------
const THEME_KEY = 'wr-site-theme';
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
// ---------- 8. 开场：池底的光 ----------
// 全部用 canvas 画：水色分层、水下光网、顶光光束、五条锦鲤、浮尘、涟漪。
// 不加载任何素材；进站或切到后台立刻停掉，不占 CPU。
(function initIntroPond() {
  const canvas = document.getElementById('introCanvas');
  if (!canvas || !canvas.getContext) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let dpr = 1;
  let rafId = 0;
  let running = true;
  let clock = 0;
  let lastMs = 0;

  const TAU = Math.PI * 2;
  const WARM = '255, 236, 205';
  const COOL = '226, 226, 230';
  const rgb = (v, a) => 'rgba(' + v + ',' + a + ')';
  const hex = (h, a) => {
    const v = h.replace('#', '');
    return 'rgba(' + parseInt(v.slice(0, 2), 16) + ',' + parseInt(v.slice(2, 4), 16) + ',' + parseInt(v.slice(4, 6), 16) + ',' + a + ')';
  };
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  // 固定随机数：每次刷新画面一样，不会每帧乱变
  let seed = 20260301;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // 折线画顺（Path2D 和 ctx 都能用）
  const smooth = (p, pts, close) => {
    const n = pts.length;
    p.moveTo(pts[0].x, pts[0].y);
    if (n < 3) {
      for (let i = 1; i < n; i++) p.lineTo(pts[i].x, pts[i].y);
      if (close) p.closePath();
      return;
    }
    for (let i = 1; i < n - 1; i++) {
      p.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    }
    p.lineTo(pts[n - 1].x, pts[n - 1].y);
    if (close) p.closePath();
  };

  // 锦鲤配色：背深 → 侧浅 → 腹白，另配斑块/鳍/眼
  const KINDS = {
    kohaku: { back: '#b62f14', mid: '#e3a184', base: '#f6e6d2', belly: '#fdfaf1', mark: '#c22f12', markTop: '#98200a', markBot: '#d85536', fin: '#f7dbca', eye: '#2a180c' },
    kigoi: { back: '#9c5a12', mid: '#c98f37', base: '#e2b366', belly: '#f9e6b4', mark: '#8d5015', markTop: '#6b3a09', markBot: '#b57f34', fin: '#f0d5a0', eye: '#31220e' },
    sumi: { back: '#6d7c74', mid: '#c2cec2', base: '#eaece0', belly: '#fafbf4', mark: '#16231f', markTop: '#080f0e', markBot: '#31403a', fin: '#c7d9d0', eye: '#0b1816' },
    asagi: { back: '#3a4046', mid: '#8b9299', base: '#c2c7cb', belly: '#e2e5e7', mark: '#2d3338', markTop: '#191d21', markBot: '#4a5157', fin: '#c2c7cb', eye: '#101315' },
  };

  // Catmull-Rom 采样：把几个手工控制点变成顺滑曲线
  const spline = (pts, n) => {
    const out = [];
    const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = at(i - 1);
      const p1 = at(i);
      const p2 = at(i + 1);
      const p3 = at(i + 2);
      for (let j = 0; j < n; j++) {
        const t = j / n;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        });
      }
    }
    out.push({ x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] });
    return out;
  };

  // 手工定的侧面轮廓：背线（鼻→尾柄）和腹线（鼻→尾柄），坐标单位＝身长
  const TOP = [[0.5, -0.02], [0.472, -0.055], [0.43, -0.085], [0.34, -0.135], [0.2, -0.175], [0.02, -0.185], [-0.16, -0.165], [-0.32, -0.115], [-0.44, -0.05]];
  const BOT = [[0.5, 0.02], [0.474, 0.05], [0.44, 0.06], [0.38, 0.082], [0.26, 0.12], [0.1, 0.148], [-0.08, 0.15], [-0.24, 0.128], [-0.36, 0.085], [-0.44, 0.05]];

  // 画一条鱼：局部坐标 身长≈1，头朝 +x
  const koi = (g, kind, t, ph, marks, markAlpha) => {
    const k = KINDS[kind];
    const wag = Math.sin(t * 2.0 + ph) * 0.6 + Math.sin(t * 5.1 + ph * 1.7) * 0.2;
    // 摆尾：从头到尾逐渐加大的行波，头不动
    const bend = (x) => {
      const u = Math.min(1, Math.max(0, (0.5 - x) / 0.94));
      return 0.085 * Math.pow(u, 1.8) * Math.sin(u * 3.9 - wag);
    };
    const top = spline(TOP, 7).map((p) => ({ x: p.x, y: p.y + bend(p.x) }));
    const bot = spline(BOT, 7).map((p) => ({ x: p.x, y: p.y + bend(p.x) }));

    // 尾柄方向
    const tail = { x: -0.44, y: bend(-0.44) };
    const tSlope = Math.atan2(bend(-0.4) - tail.y, 0.04);

    // 尾鳍（画在身体后面）
    g.save();
    g.translate(tail.x, tail.y);
    g.rotate(tSlope + Math.sin(wag) * 0.12);
    const fan = new Path2D();
    fan.moveTo(0.03, -0.05);
    fan.bezierCurveTo(-0.07, -0.07, -0.17, -0.13, -0.26, -0.185);
    fan.quadraticCurveTo(-0.21, -0.09, -0.18, -0.02);
    fan.quadraticCurveTo(-0.17, 0, -0.18, 0.02);
    fan.quadraticCurveTo(-0.21, 0.09, -0.26, 0.185);
    fan.bezierCurveTo(-0.17, 0.13, -0.07, 0.07, 0.03, 0.05);
    fan.closePath();
    const fg = g.createLinearGradient(0.03, 0, -0.26, 0);
    fg.addColorStop(0, hex(k.fin, 0.82));
    fg.addColorStop(0.45, hex(k.fin, 0.4));
    fg.addColorStop(1, hex(k.fin, 0.1));
    g.fillStyle = fg;
    g.fill(fan);
    g.strokeStyle = hex(k.fin, 0.16);
    g.lineWidth = 0.004;
    for (let r = -2; r <= 2; r++) {
      g.beginPath();
      g.moveTo(0.0, 0);
      g.quadraticCurveTo(-0.1, r * 0.04, -0.2, r * 0.1);
      g.stroke();
    }
    g.restore();

    // 背鳍：背线上鼓起一小片（范围小、贴着背，才不乱）
    const i0 = Math.max(0, top.findIndex((p) => p.x <= 0.12));
    const i1 = top.findIndex((p) => p.x <= -0.05);
    if (i0 > 0 && i1 > i0) {
      const a = top[i0];
      const b = top[i1];
      const mid = top[Math.round((i0 + i1) / 2)];
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.quadraticCurveTo(a.x - 0.02, mid.y - 0.045, b.x, b.y);
      g.closePath();
      g.fillStyle = hex(k.fin, 0.34);
      g.fill();
    }

    // 身体
    const body = new Path2D();
    smooth(body, top.concat(bot.slice().reverse(), [{ x: 0.505, y: 0 }]), true);
    const bg = g.createLinearGradient(0, -0.2, 0, 0.16);
    bg.addColorStop(0, k.back);
    bg.addColorStop(0.16, k.mid);
    bg.addColorStop(0.44, k.base);
    bg.addColorStop(1, k.belly);
    g.fillStyle = bg;
    g.fill(body);

    g.save();
    g.clip(body);
    // 腹面的暗影，给出体积
    const belly = g.createLinearGradient(0, 0.05, 0, 0.15);
    belly.addColorStop(0, 'rgba(6,26,24,0)');
    belly.addColorStop(1, 'rgba(6,26,24,0.22)');
    g.fillStyle = belly;
    g.fillRect(-1, -1, 2, 2);
    // 斑块：上下也有明暗，不是一块平色
    const mg = g.createLinearGradient(0, -0.19, 0, 0.12);
    mg.addColorStop(0, hex(k.markTop, markAlpha * 0.9));
    mg.addColorStop(1, hex(k.markBot, markAlpha * 0.82));
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i];
      if (!m.path) continue;
      g.fillStyle = hex(k.mark, markAlpha * 0.26);
      g.save();
      g.translate(m.x, m.y);
      g.scale(1.16, 1.16);
      g.translate(-m.x, -m.y);
      g.fill(m.path);
      g.restore();
      g.fillStyle = mg;
      g.fill(m.path);
    }
    // 边缘的接触阴影：只在轮廓内侧压一点点，物体才"厚"
    g.strokeStyle = 'rgba(6,26,24,0.075)';
    g.lineWidth = 0.07;
    g.stroke(body);
    g.strokeStyle = 'rgba(6,26,24,0.14)';
    g.lineWidth = 0.024;
    g.stroke(body);
    // 背部的湿亮高光
    const sh = g.createLinearGradient(0, -0.2, 0, 0.02);
    sh.addColorStop(0, 'rgba(255,247,230,0)');
    sh.addColorStop(0.38, 'rgba(255,247,230,' + (0.13 + 0.05 * Math.sin(t * 1.4 + ph)) + ')');
    sh.addColorStop(1, 'rgba(255,247,230,0)');
    g.fillStyle = sh;
    g.fillRect(-1, -1, 2, 2);
    g.restore();

    // 背脊反光
    g.beginPath();
    smooth(g, top.slice(4, top.length - 6), false);
    g.strokeStyle = 'rgba(255,246,228,0.32)';
    g.lineWidth = 0.009;
    g.stroke();

    // 鳃盖线
    g.beginPath();
    g.moveTo(0.33, -0.085);
    g.quadraticCurveTo(0.375, 0.02, 0.33, 0.105);
    g.strokeStyle = hex(k.mark, 0.18);
    g.lineWidth = 0.005;
    g.stroke();

    // 胸鳍
    g.save();
    g.translate(0.29, 0.09);
    g.rotate(0.7 + Math.sin(t * 3.2 + ph) * 0.18);
    g.beginPath();
    g.ellipse(-0.075, 0, 0.095, 0.032, 0, 0, TAU);
    g.fillStyle = hex(k.fin, 0.38);
    g.fill();
    g.restore();

    // 眼（小一点才像鱼）
    g.beginPath();
    g.arc(0.415, -0.045, 0.0145, 0, TAU);
    g.fillStyle = k.eye;
    g.fill();
    g.beginPath();
    g.arc(0.4195, -0.05, 0.0042, 0, TAU);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fill();
  };



  // 五条鱼：远景两条虚焦、中景两条清晰、近景一条大虚影
  const fish = [
    {
      kind: 'asagi', cx: 0.42, cy: 0.2, rx: 0.3, ry: 0.09, sp: 0.24, ph: 0.4, rt: 1.13,
      size: 0.8, alpha: 0.38, blur: 5, ma: 0.45,
      marks: [{ x: -0.1, y: -0.03, r: 0.12, ry: 0.07, rot: 0.3 }],
    },
    {
      kind: 'kigoi', cx: 0.62, cy: 0.8, rx: 0.24, ry: 0.07, sp: 0.2, ph: 2.9, rt: 0.87,
      size: 0.9, alpha: 0.46, blur: 2.4, ma: 0.4,
      marks: [{ x: 0.1, y: -0.05, r: 0.13, ry: 0.08, rot: 0.4 }],
    },
    {
      kind: 'kohaku', cx: 0.27, cy: 0.58, rx: 0.14, ry: 0.11, sp: 0.33, ph: 1.2, rt: 1.02,
      size: 1.5, alpha: 0.96, blur: 0, ma: 0.94,
      marks: [
        { x: -0.02, y: -0.09, r: 0.15, ry: 0.1, rot: 0.2 },
        { x: -0.28, y: -0.05, r: 0.1, ry: 0.07, rot: -0.3 },
        { x: 0.26, y: -0.1, r: 0.07, ry: 0.05, rot: 0.5 },
      ],
    },
    {
      kind: 'kigoi', cx: 0.74, cy: 0.37, rx: 0.13, ry: 0.1, sp: 0.26, ph: 4.4, rt: 1.2,
      size: 1.2, alpha: 0.9, blur: 0, ma: 0.45,
      marks: [{ x: 0.05, y: -0.09, r: 0.13, ry: 0.08, rot: 0 }, { x: -0.25, y: -0.05, r: 0.09, ry: 0.06, rot: 0 }],
    },
  ];

  // 把每块斑纹变成"不规则团块"（不是圆点），只算一次
  const blobFor = (m) => {
    const K = 14;
    const pts = [];
    const n = [];
    for (let i = 0; i < K; i++) n.push(0.6 + rnd() * 0.66);
    for (let i = 0; i < K; i++) {
      const a = (i / K) * TAU;
      const rr = m.r * n[i];
      pts.push({ x: m.x + Math.cos(a) * rr, y: m.y + Math.sin(a) * rr * (m.ry / m.r) });
    }
    const p = new Path2D();
    smooth(p, pts, true);
    return p;
  };
  fish.forEach((f) => {
    for (let i = 0; i < f.marks.length; i++) f.marks[i].path = blobFor(f.marks[i]);
  });

  // 浮尘
  const motes = [];
  for (let i = 0; i < 54; i++) {
    motes.push({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.4, sp: 3 + rnd() * 9, ph: rnd() * TAU });
  }

  // 水下光网：一次烘焙成"细胞网格"，之后只做平移，不重算
  let caustic = null;
  const bakeCaustic = () => {
    if (caustic) return;
    const S = 1000;
    const c = mk(S, S);
    const g = c.getContext('2d');
    // 屏幕上每格约 110px，手机和电脑看起来一样细
    const drawS = Math.max(W, H) * 1.3;
    const COLS = Math.max(7, Math.min(26, Math.round(drawS / 68)));
    const ROWS = COLS;
    const pts = [];
    const at = (x, y) => pts[y * (COLS + 1) + x];
    for (let y = 0; y <= ROWS; y++) {
      for (let x = 0; x <= COLS; x++) {
        pts[y * (COLS + 1) + x] = {
          x: ((x + (rnd() - 0.5) * 0.9) / COLS) * S,
          y: ((y + (rnd() - 0.5) * 0.9) / ROWS) * S,
        };
      }
    }
    const edges = [];
    for (let y = 0; y <= ROWS; y++) {
      for (let x = 0; x <= COLS; x++) {
        if (x < COLS) edges.push([at(x, y), at(x + 1, y), 0.35 + rnd() * 0.65]);
        if (y < ROWS) edges.push([at(x, y), at(x, y + 1), 0.35 + rnd() * 0.65]);
      }
    }
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    // 每条线亮度都不一样，才不会像电脑画的格子
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < edges.length; i++) {
        const a = edges[i][0];
        const b = edges[i][1];
        const k = edges[i][2];
        g.lineWidth = pass === 0 ? S * 0.03 : S * 0.0038;
        g.strokeStyle = rgb(COOL, (pass === 0 ? 0.026 : 0.085) * k);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.quadraticCurveTo(
          (a.x + b.x) / 2 + (rnd() - 0.5) * S * 0.03,
          (a.y + b.y) / 2 + (rnd() - 0.5) * S * 0.03,
          b.x,
          b.y
        );
        g.stroke();
      }
    }
    // 聚光的亮点：小而亮，不是一团糊
    for (let i = 0; i < 40; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = S * (0.004 + rnd() * 0.011);
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, rgb(COOL, 0.2 + rnd() * 0.18));
      rg.addColorStop(1, rgb(COOL, 0));
      g.fillStyle = rg;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    // 光往下淡出：越深越没光
    g.globalCompositeOperation = 'destination-in';
    const vg = g.createLinearGradient(0, 0, 0, S);
    vg.addColorStop(0, 'rgba(0,0,0,1)');
    vg.addColorStop(0.45, 'rgba(0,0,0,0.5)');
    vg.addColorStop(1, 'rgba(0,0,0,0.08)');
    g.fillStyle = vg;
    g.fillRect(0, 0, S, S);
    // 往四周也淡出：光收在中间，边缘落到暗处
    const rg2 = g.createRadialGradient(S * 0.5, S * 0.42, S * 0.1, S * 0.5, S * 0.42, S * 0.72);
    rg2.addColorStop(0, 'rgba(0,0,0,1)');
    rg2.addColorStop(0.55, 'rgba(0,0,0,0.7)');
    rg2.addColorStop(1, 'rgba(0,0,0,0.04)');
    g.fillStyle = rg2;
    g.fillRect(0, 0, S, S);
    caustic = c;
  };

  const drawCaustic = (t, alpha, scale) => {
    if (!caustic) return;
    const S = Math.max(W, H) * 1.3 * scale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(caustic, (W - S) / 2 + Math.sin(t * 0.1) * S * 0.05, (H - S) / 2 + Math.cos(t * 0.08) * S * 0.04, S, S);
    const S2 = S * 1.7;
    ctx.globalAlpha = alpha * 0.5;
    ctx.drawImage(caustic, (W - S2) / 2 + Math.sin(t * 0.062 + 2.1) * S2 * 0.04, (H - S2) / 2 + Math.cos(t * 0.071 + 1.3) * S2 * 0.03, S2, S2);
    ctx.restore();
  };

  // 光束：烘焙一张柔边的光柱，之后只做平移和旋转
  let beam = null;
  const bakeBeam = () => {
    if (beam) return;
    const w = 300;
    const h = 700;
    const c = mk(w, h);
    const g = c.getContext('2d');
    const vg = g.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, rgb(WARM, 0.5));
    vg.addColorStop(0.3, rgb(WARM, 0.24));
    vg.addColorStop(1, rgb(WARM, 0));
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const hg = g.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.26, 'rgba(0,0,0,0.5)');
    hg.addColorStop(0.5, 'rgba(0,0,0,1)');
    hg.addColorStop(0.74, 'rgba(0,0,0,0.5)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hg;
    g.fillRect(0, 0, w, h);
    beam = c;
  };

  // 水面：顶部一条亮带 + 几道横向波纹，让人知道是"从水下往上看"
  const drawSurface = (t) => {
    const band = ctx.createLinearGradient(0, -H * 0.06, 0, H * 0.22);
    band.addColorStop(0, rgb(WARM, 0.1));
    band.addColorStop(0.45, rgb(WARM, 0.03));
    band.addColorStop(1, rgb(WARM, 0));
    ctx.fillStyle = band;
    ctx.fillRect(-W, -H, W * 3, H * 1.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const y0 = H * (0.012 + i * 0.03);
      const amp = H * (0.004 + i * 0.002);
      ctx.beginPath();
      for (let x = -40; x <= W + 40; x += 18) {
        const yy = y0 + Math.sin(x * 0.006 + t * (0.6 + i * 0.2) + i) * amp + Math.sin(x * 0.017 - t * 0.9) * amp * 0.5;
        if (x === -40) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.strokeStyle = rgb(WARM, 0.1 - i * 0.018);
      ctx.lineWidth = 1.5 - i * 0.2;
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawBeams = (t) => {
    if (!beam) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const bx = W * (0.22 + i * 0.28) + Math.sin(t * 0.1 + i * 1.7) * W * 0.025;
      const bw = W * (0.42 + i * 0.08);
      ctx.save();
      ctx.globalAlpha = 0.5 - i * 0.09;
      ctx.translate(bx, -H * 0.1);
      ctx.rotate((i - 1) * 0.03 + Math.sin(t * 0.07 + i) * 0.008);
      ctx.drawImage(beam, -bw / 2, 0, bw, H * 1.25);
      ctx.restore();
    }
    ctx.restore();
  };

  const ripples = [];
  let nextRipple = 600;

  // 泛光：把画面缩到很小再放大叠回去，高光就会"发亮"，这是电影感的来源
  let bloomC = null;
  const bloomPass = (strength) => {
    const bw = Math.max(48, Math.round(W / 6));
    const bh = Math.max(30, Math.round(H / 6));
    if (!bloomC || bloomC.width !== bw || bloomC.height !== bh) bloomC = mk(bw, bh);
    const g = bloomC.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, bw, bh);
    g.drawImage(canvas, 0, 0, bw, bh);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = strength;
    ctx.drawImage(bloomC, 0, 0, W, H);
    ctx.restore();
  };

  const drawFish = (f, t) => {
    const ang = t * f.sp + f.ph;
    const x = W * f.cx + Math.cos(ang) * W * f.rx;
    const y = H * f.cy + Math.sin(ang * f.rt) * H * f.ry;
    const dx = -Math.sin(ang) * W * f.rx;
    const dy = Math.cos(ang * f.rt) * f.rt * H * f.ry;
    const dir = Math.atan2(dy, dx);
    // 鱼永远背朝上：往左游就整体镜像，不再整个转 180°
    const facing = Math.cos(dir) < 0 ? -1 : 1;
    const pitch = Math.max(-0.38, Math.min(0.38, Math.atan2(dy, Math.abs(dx) || 1)));
    const len = Math.max(74, W * 0.105) * f.size;

    // 水底的落影（固定朝下，不跟着鱼转）
    ctx.save();
    ctx.translate(x, y + len * 0.36);
    ctx.scale(1, 0.4);
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 0.7);
    sg.addColorStop(0, 'rgba(2,10,9,' + 0.34 * f.alpha + ')');
    sg.addColorStop(0.6, 'rgba(2,10,9,' + 0.14 * f.alpha + ')');
    sg.addColorStop(1, 'rgba(2,10,9,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.7, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 鱼身上的一圈光雾
    const gl = ctx.createRadialGradient(x, y, 0, x, y, len * 0.9);
    gl.addColorStop(0, rgb(WARM, 0.08 * f.alpha));
    gl.addColorStop(1, rgb(WARM, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(x, y, len * 0.9, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (f.blur) {
      // 虚焦：先画进小画布，再用模糊放大回来
      const s = Math.ceil(len * 2.6);
      if (!f.buf || f.buf.width !== s) f.buf = mk(s, s);
      const g = f.buf.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, s, s);
      g.translate(s / 2, s / 2);
      g.scale(len, len);
      koi(g, f.kind, t, f.ph, f.marks, f.ma);
      ctx.save();
      ctx.translate(x, y);
      if (facing < 0) ctx.scale(-1, 1);
      ctx.rotate(pitch);
      ctx.globalAlpha = f.alpha;
      ctx.filter = 'blur(' + f.blur + 'px)';
      ctx.drawImage(f.buf, -s / 2, -s / 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(x, y);
      if (facing < 0) ctx.scale(-1, 1);
      ctx.rotate(pitch);
      ctx.scale(len, len);
      ctx.globalAlpha = f.alpha;
      koi(ctx, f.kind, t, f.ph, f.marks, f.ma);
      ctx.restore();
    }
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bakeCaustic();
    bakeBeam();
  };

  const draw = (ms) => {
    if (!running) return;
    if (!lastMs) lastMs = ms;
    clock += Math.min((ms - lastMs) / 1000, 0.05);
    lastMs = ms;
    const t = clock;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 缓慢推镜：26 秒推进 4.5%，像片头
    const push = 1 + Math.min(t / 26, 1) * 0.045;
    ctx.translate(W / 2, H / 2);
    ctx.scale(push, push);
    ctx.translate(-W / 2, -H / 2);

    // 1. 水色：上浅下深
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#26262a');
    bg.addColorStop(0.3, '#151517');
    bg.addColorStop(0.66, '#0a0a0b');
    bg.addColorStop(1, '#020202');
    ctx.fillStyle = bg;
    ctx.fillRect(-W, -H, W * 3, H * 3);

    // 2. 水面透下来的暖光
    const glow = ctx.createRadialGradient(W * 0.48, -H * 0.05, 0, W * 0.48, -H * 0.05, Math.max(W, H) * 0.56);
    glow.addColorStop(0, rgb(WARM, 0.27));
    glow.addColorStop(0.45, rgb(WARM, 0.05));
    glow.addColorStop(1, rgb(WARM, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-W, -H, W * 3, H * 3);

    // 3. 水面 + 光束
    drawSurface(t);
    drawBeams(t);

    // 4. 水下光网（鱼后面一层）
    drawCaustic(t, 0.62, 1);

    // 5. 鱼：远 → 近
    for (let i = 0; i < fish.length; i++) drawFish(fish[i], t);

    // 6. 鱼前面再压一层光网，做出"鱼在光里"的层次
    drawCaustic(t, 0.1, 1.5);

    // 7. 涟漪
    if (ms > nextRipple) {
      ripples.push({ x: W * (0.15 + rnd() * 0.7), y: H * (0.18 + rnd() * 0.62), r: 0, life: 1 });
      nextRipple = ms + 1700 + rnd() * 2400;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 0.42;
      rp.life -= 0.0042;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, TAU);
      ctx.strokeStyle = rgb(COOL, 0.07 * rp.life);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // 8. 浮尘
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const yy = ((m.y - t * m.sp * 0.0012) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(m.x * W, yy * H, m.r, 0, TAU);
      ctx.fillStyle = rgb(WARM, Math.max(0.05, 0.14 + 0.14 * Math.sin(t * 1.1 + m.ph)));
      ctx.fill();
    }
    ctx.restore();

    // 9. 泛光收尾
    bloomPass(0.17);

    rafId = requestAnimationFrame(draw);
  };

  const start = () => {
    if (!running) return;
    cancelAnimationFrame(rafId);
    lastMs = 0;
    rafId = requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (!running) return;
    if (document.hidden) cancelAnimationFrame(rafId);
    else start();
  });

  window.__stopIntroAnim = () => {
    running = false;
    cancelAnimationFrame(rafId);
  };

  start();
})();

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

// ---------- 10. 真 3D 玻璃方块：拖动旋转 + 惯性 + 待机自转 ----------
(function initCube() {
  const wrap = document.getElementById('stageCube');
  if (!wrap) return;
  const cube = wrap.querySelector('.cube');
  if (!cube) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let rx = -14;
  let ry = -22;
  let vx = 0;
  let vy = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let spin = 0;

  const apply = () => {
    cube.style.setProperty('--crx', rx.toFixed(2) + 'deg');
    cube.style.setProperty('--cry', ry.toFixed(2) + 'deg');
  };
  apply();

  wrap.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    vx = 0;
    vy = 0;
    spin = 0;
    try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
  });

  wrap.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    ry += dx * 0.5;
    rx -= dy * 0.5;
    rx = Math.max(-30, Math.min(20, rx));
    vy = dx * 0.5;
    vx = -dy * 0.5;
    apply();
  });

  const release = (e) => {
    if (!dragging) return;
    dragging = false;
    // 甩一下：光标离开前还很快，就多转半圈
    if (Math.abs(vy) > 6) spin = Math.sign(vy) * 90;
    try { wrap.releasePointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
  };
  wrap.addEventListener('pointerup', release);
  wrap.addEventListener('pointercancel', release);

  const tick = () => {
    if (!dragging) {
      ry += vy + 0.16;   // 待机也在慢慢转
      rx += vx;
      vy *= 0.95;
      vx *= 0.93;
      if (Math.abs(vy) < 0.01) vy = 0;
      if (Math.abs(vx) < 0.01) vx = 0;
      if (spin !== 0) {
        const step = spin * 0.12;
        ry += step;
        spin -= step;
        if (Math.abs(spin) < 0.5) spin = 0;
      }
      // 俯仰缓慢回正，也不会翻过头
      rx += (-16 - rx) * 0.012;
      rx = Math.max(-30, Math.min(20, rx));
      apply();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
      cap: '片段 ' + String(n).padStart(2, '0') + ' · 带音轨'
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
      ? '<video src="' + it.src + '" poster="' + (it.poster || '') + '" controls autoplay playsinline></video>'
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
