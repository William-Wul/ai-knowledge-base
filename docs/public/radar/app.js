(function(){
  const FAV_KEY = 'radar_saved_ideas_v2';
  const DONE_KEY = 'radar_done_keys_v1';
  const READ_KEY = 'radar_read_keys_v1';

  const state = {
    latest: null,
    view: 'gallery',
    domain: 'all',
    sourceFilter: 'all',
    sortMode: 'score', // 'score' | 'trend'
    onlyNew: false,
    showDone: false,
    query: '',
    favs: loadJsonList(FAV_KEY),
    doneKeys: new Set(loadJsonList(DONE_KEY)),
    readKeys: new Set(loadJsonList(READ_KEY)),
    visibleList: [],
    lightboxIdx: -1,
    focusCalDate: '',
  };

  const $ = id => document.getElementById(id);

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadJsonList(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
  function saveFavs() { try { localStorage.setItem(FAV_KEY, JSON.stringify(state.favs)); } catch {} }
  function saveDone() { try { localStorage.setItem(DONE_KEY, JSON.stringify([...state.doneKeys])); } catch {} }
  function saveRead() { try { localStorage.setItem(READ_KEY, JSON.stringify([...state.readKeys].slice(-400))); } catch {} }
  function isFaved(key) { return state.favs.some(f => f.cacheKey === key); }
  function isDone(key) { return state.doneKeys.has(key); }
  function isRead(key) { return state.readKeys.has(key); }

  // 把移动端百度 m.baidu.com 链接统一转为桌面端清爽版，且多源热浪优先跳知乎/维基/一手深度原文而非短视频搜索页
  function deepUrlRank(url) {
    const u = String(url || '');
    if (!u) return 0;
    if (/zhihu\.com\/question|wikipedia\.org\/wiki|ithome\.com|36kr\.com|arxiv\.org|github\.com|bilibili\.com\/video|youtube\.com|goodcase\.ai|quantamagazine|nautil\.us|publicdomainreview|ourworldindata|nasa\.gov/.test(u)) return 5;
    if (/weibo\.com/.test(u)) return 3;
    if (/baidu\.com/.test(u)) return 2;
    return 1;
  }

  function normalizeReadUrl(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    const m = s.match(/^https?:\/\/m\.baidu\.com\/s\?(?:[^#]*?&)?(?:word|wd)=([^&#]+)/i);
    if (m) return `https://www.baidu.com/s?wd=${m[1]}`;
    return s;
  }

  function bestOriginalUrl(it) {
    const candidates = [it.url, ...(Array.isArray(it.mentions) ? it.mentions.map(m => m.url) : [])]
      .map(normalizeReadUrl)
      .filter(Boolean);
    if (!candidates.length) return '#';
    candidates.sort((a, b) => deepUrlRank(b) - deepUrlRank(a));
    return candidates[0];
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function daysLabel(days) {
    if (days < 0) return '刚过';
    if (days === 0) return '就是今天';
    if (days === 1) return '明天';
    if (days === 2) return '后天';
    return `${days}天后`;
  }

  // 每次渲染按浏览器当前北京时间实时计算日历倒计时，彻底解决静态 JSON 隔天倒计时失准问题
  function liveCalendarItems() {
    const raw = state.latest?.calendar || [];
    const bjNow = new Date(Date.now() + 8 * 3600_000);
    const todayUtc = Date.UTC(bjNow.getUTCFullYear(), bjNow.getUTCMonth(), bjNow.getUTCDate());
    return raw
      .map(ev => {
        const parts = String(ev.date || '').split('-').map(Number);
        if (parts.length !== 3 || !parts[0]) return ev;
        const evMs = Date.UTC(parts[0], parts[1] - 1, parts[2]);
        const daysLeft = Math.round((evMs - todayUtc) / 86400_000);
        if (daysLeft < -1) return null;
        let stage = 'upcoming';
        let stageLabel = '提前储备';
        if (daysLeft <= 0) { stage = 'today'; stageLabel = '就是今天'; }
        else if (daysLeft <= 9) { stage = 'imminent'; stageLabel = '临近冲刺'; }
        else if (daysLeft <= 38) { stage = 'golden'; stageLabel = '黄金开拍期'; }
        return { ...ev, daysLeft, stage, stageLabel };
      })
      .filter(Boolean)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }

  function currentColumnCount() {
    const w = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1440;
    if (w <= 660) return 1;
    if (w <= 960) return 2;
    if (w <= 1320) return 3;
    return 4;
  }

  function allUniqueItems() {
    const list = state.latest?.items || [];
    const seen = new Set();
    return list.filter(it => {
      if (!it || seen.has(it.cacheKey)) return false;
      seen.add(it.cacheKey);
      return true;
    });
  }

  function matchesFilter(it, { ignoreNew = false, ignoreDone = false } = {}) {
    if (!ignoreDone && !state.showDone && isDone(it.cacheKey)) return false;
    if (!ignoreNew && state.onlyNew && !it.trend?.isNew) return false;
    if (state.domain !== 'all' && it.domain !== state.domain) return false;
    if (state.sourceFilter !== 'all' && it.sourceId !== state.sourceFilter) return false;
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = [it.zhTitle, it.videoTitle, it.origTitle, it.title, it.insight, it.angle, it.domain, it.emotion, it.sourceName, it.author, it.tag].join(' ').toLowerCase();
    return hay.includes(q);
  }

  function trendWeight(it) {
    const t = it.trend || {};
    const cross = (it.crossCount || 1) > 1 ? (it.crossCount - 1) * 18 : 0;
    const newBonus = t.isNew ? 16 : 0;
    const delta = Math.max(0, Number(t.scoreDelta || 0)) * 2.5;
    const waveBonus = it.channel === 'wave' ? 10 : 0;
    return cross + newBonus + delta + waveBonus + (it.displayScore || 0);
  }

  function sortItems(arr) {
    return [...arr].sort((a, b) => {
      if (state.sortMode === 'trend') {
        const diff = trendWeight(b) - trendWeight(a);
        if (Math.abs(diff) > 0.1) return diff;
      }
      // 保持高分优先，同分带图优先
      if (Math.abs((b.displayScore || 0) - (a.displayScore || 0)) >= 3) {
        return (b.displayScore || 0) - (a.displayScore || 0);
      }
      return (Boolean(b.image) - Boolean(a.image)) || ((b.displayScore || 0) - (a.displayScore || 0));
    });
  }

  function formatCopyPack(it, note = '') {
    const mainTitle = it.videoTitle ? `《${it.videoTitle.replace(/^[《「]|[》」]$/g, '')}》` : `《${it.zhTitle || it.title}》`;
    const sub = it.videoTitle && it.zhTitle && it.videoTitle !== it.zhTitle ? `（原热点/素材：${it.zhTitle}）` : '';
    const heatParts = [it.sourceName, it.heatText, it.trend?.statusLabel && it.trend.status !== 'steady' ? it.trend.statusLabel : ''].filter(Boolean).join(' · ');
    return [
      `【视频号立项线索】${mainTitle}${sub}`,
      `- 领域与情绪：${it.domain || '综合'} · ${it.emotion || '好奇'}｜来源：${heatParts}`,
      it.insight ? `- 核心事实看点：${it.insight}` : '',
      it.angle ? `- 9:16 桌面画面与前 2 秒切口：${it.angle}` : '',
      note ? `- 导演补充想法：${note}` : '',
      `- 原出处核对：${it.url || ''}`,
    ].filter(Boolean).join('\n');
  }

  function formatCalendarCopyPack(c) {
    return [
      `【日历借势立项】《${c.title}》（节点日期：${c.date} · ${daysLabel(c.daysLeft)}）`,
      `- 类型与领域：${c.type} · ${c.domain}（当前处于：${c.stageLabel}）`,
      `- 大众传播看点：${c.tip}`,
      c.asset ? `- 可复用引擎/母体建议：${c.asset}` : '',
    ].filter(Boolean).join('\n');
  }

  function renderTrendBadge(it) {
    const t = it.trend;
    if (!t) return '';
    if (t.status === 'burst' || (it.crossCount || 1) >= 2) {
      return `<span class="t-badge burst num">🔥 ${esc(t.statusLabel || `${it.crossCount}端共振`)}</span>`;
    }
    if (t.isNew || t.status === 'new') {
      return `<span class="t-badge new">🆕 新上榜</span>`;
    }
    if (t.status === 'surge') {
      return `<span class="t-badge surge num">📈 ${esc(t.statusLabel)}</span>`;
    }
    return '';
  }

  function renderSparklineSvg(spark) {
    if (!Array.isArray(spark) || spark.length < 2) return '';
    const vals = spark.map(v => Number(v) || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(4, max - min);
    const w = 96, h = 24;
    const pts = vals.map((v, i) => {
      const x = ((i / (vals.length - 1)) * (w - 6) + 3).toFixed(1);
      const y = (h - 4 - ((v - min) / span) * (h - 8)).toFixed(1);
      return `${x},${y}`;
    }).join(' ');
    const lastPt = pts.split(' ').at(-1).split(',');
    return `
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="flex:none;overflow:visible">
        <polyline fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
        <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.6" fill="var(--accent)"/>
      </svg>
    `;
  }

  function renderHeroPlate(it, isLead) {
    const faved = isFaved(it.cacheKey);
    const done = isDone(it.cacheKey);
    const read = isRead(it.cacheKey);
    const badge = renderTrendBadge(it);
    const targetUrl = bestOriginalUrl(it);
    const vTitle = it.videoTitle && it.videoTitle !== it.zhTitle ? `🎬 备选片名：《${it.videoTitle.replace(/^[《「]|[》」]$/g, '')}》` : '';
    return `
      <article class="hero-plate ${isLead ? 'lead' : ''} ${it.image ? '' : 'img-failed'}">
        <a class="card-hit-link" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer" data-read="${esc(it.cacheKey)}" aria-label="${esc(it.zhTitle || it.title)}（新窗口打开原文）"></a>
        ${it.image ? `<img src="${esc(it.image)}" ${it.fallbackImage ? `data-fallback="${esc(it.fallbackImage)}"` : ''} alt="" referrerpolicy="no-referrer">` : ''}
        <div class="hero-actions ${faved ? 'has-fav' : ''}">
          <button class="glass-btn ${faved ? 'faved' : ''}" type="button" data-fav="${esc(it.cacheKey)}">${faved ? '★ 已藏' : '☆ 收藏'}</button>
          <button class="glass-btn" type="button" data-copy="${esc(it.cacheKey)}">复制开拍</button>
          <button class="glass-btn" type="button" data-open="${esc(it.cacheKey)}" title="展开大图与趋势详情">详情</button>
          <button class="glass-btn ${done ? 'done' : ''}" type="button" data-done="${esc(it.cacheKey)}" title="标记已拍或略过">${done ? '✓ 已拍' : '略过'}</button>
        </div>
        <div class="hero-content">
          <div class="hero-kicker">
            <span class="dot"></span>
            <span>${esc(it.sourceName)}</span>
            <span>·</span>
            <span>${esc(it.domain)}</span>
            ${it.heatText ? `<span>· ${esc(it.heatText)}</span>` : ''}
            ${badge}
            ${read ? `<span class="t-badge" style="background:rgba(255,255,255,0.14);color:#ddd">已看</span>` : ''}
          </div>
          <h2 class="hero-title">${esc(it.zhTitle || it.title)}<span class="jump-arrow">↗</span></h2>
          ${vTitle ? `<div class="hero-vtitle">${esc(vTitle)}</div>` : ''}
          ${isLead && it.insight ? `<p class="hero-insight">${esc(it.insight)}</p>` : ''}
          ${isLead && it.angle ? `<div class="hero-angle">${esc(it.angle)}</div>` : ''}
        </div>
      </article>
    `;
  }

  function renderPin(it) {
    const faved = isFaved(it.cacheKey);
    const done = isDone(it.cacheKey);
    const read = isRead(it.cacheKey);
    const hasImg = Boolean(it.image);
    const targetUrl = bestOriginalUrl(it);
    const statLabel = it.heatText || (it.tag && it.tag !== it.sourceName ? it.tag : '');
    const badge = renderTrendBadge(it);
    const vTitle = it.videoTitle && it.videoTitle !== it.zhTitle ? `🎬 《${it.videoTitle.replace(/^[《「]|[》」]$/g, '')}》` : '';

    const extraMentions = Array.isArray(it.mentions) && it.mentions.length > 1
      ? `<div class="pin-mentions">${it.mentions.slice(0, 4).map(m =>
          `<a class="pin-m-chip" href="${esc(normalizeReadUrl(m.url))}" target="_blank" rel="noopener noreferrer" data-read="${esc(it.cacheKey)}">${esc(m.sourceName)}${m.rank ? ` #${m.rank}` : ''} ↗</a>`
        ).join('')}</div>`
      : '';

    const posterBlock = extraCls => `
      <div class="pin-poster ${extraCls}">
        <div class="pin-poster-top">
          <span class="pin-poster-domain">${esc(it.sourceName)} · ${esc(it.domain)}</span>
          <span class="pin-poster-actions">
            <button class="mini-act-btn ${faved ? 'faved' : ''}" type="button" data-fav="${esc(it.cacheKey)}" title="收藏">${faved ? '★' : '☆'}</button>
            <button class="mini-act-btn" type="button" data-copy="${esc(it.cacheKey)}">复制</button>
            <button class="mini-act-btn" type="button" data-open="${esc(it.cacheKey)}" title="查看趋势与详情">详情</button>
            <button class="mini-act-btn" type="button" data-done="${esc(it.cacheKey)}" title="标记已拍或略过">${done ? '✓' : '×'}</button>
          </span>
        </div>
        <h3 class="pin-poster-title">${esc(it.zhTitle || it.title)}<span class="jump-arrow">↗</span></h3>
      </div>
    `;

    return `
      <article class="pin ${done ? 'is-done' : ''}">
        <a class="card-hit-link" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer" data-read="${esc(it.cacheKey)}" aria-label="${esc(it.zhTitle || it.title)}（新窗口打开原文）"></a>
        ${hasImg ? `
          <div class="pin-media">
            <img src="${esc(it.image)}" ${it.fallbackImage ? `data-fallback="${esc(it.fallbackImage)}"` : ''} alt="" loading="lazy" referrerpolicy="no-referrer">
            <div class="pin-hover-bar ${faved ? 'has-fav' : ''}">
              <button class="glass-btn ${faved ? 'faved' : ''}" type="button" data-fav="${esc(it.cacheKey)}" title="收藏">${faved ? '★' : '☆'}</button>
              <button class="glass-btn" type="button" data-copy="${esc(it.cacheKey)}">复制</button>
              <button class="glass-btn" type="button" data-open="${esc(it.cacheKey)}" title="放大图片与趋势详情">详情</button>
              <button class="glass-btn ${done ? 'done' : ''}" type="button" data-done="${esc(it.cacheKey)}" title="标记已拍/略过">${done ? '✓' : '×'}</button>
            </div>
            ${statLabel ? `<span class="pin-stat num">${esc(statLabel)}</span>` : ''}
          </div>
          ${posterBlock('fallback-poster')}
        ` : posterBlock('')}
        <div class="pin-caption">
          <div class="pin-meta">
            <span>${esc(it.sourceName)} · ${esc(it.domain)}</span>
            <span class="pin-meta-right">${read ? `<span class="read-tag">已看</span>` : ''}${badge}<span>${esc(it.emotion || '')}</span></span>
          </div>
          ${hasImg ? `<h3 class="pin-title">${esc(it.zhTitle || it.title)}<span class="jump-arrow">↗</span></h3>` : ''}
          ${vTitle ? `<div class="pin-vtitle">${esc(vTitle)}</div>` : ''}
          ${it.insight ? `<p class="pin-insight">${esc(it.insight)}</p>` : ''}
          ${it.angle ? `<div class="pin-angle">${esc(it.angle)}</div>` : ''}
          ${extraMentions}
        </div>
      </article>
    `;
  }

  // 横向优先分配到 N 列瀑布流：确保第 1～4 名严格排在第一排从左到右，高分好题绝不沉底，← → 翻页顺序与视觉一致
  function renderRowFirstMasonry(items) {
    const colCount = Math.min(currentColumnCount(), Math.max(1, items.length));
    const cols = Array.from({ length: colCount }, () => []);
    items.forEach((it, idx) => cols[idx % colCount].push(renderPin(it)));
    return `
      <section class="masonry">
        ${cols.map(colHtml => `<div class="masonry-col">${colHtml.join('')}</div>`).join('')}
      </section>
    `;
  }

  function renderFilterControls(poolItems) {
    const newCnt = poolItems.filter(it => it.trend?.isNew).length;
    const doneCnt = allUniqueItems().filter(it => isDone(it.cacheKey)).length;
    return `
      <div class="filter-controls">
        <button class="icon-btn ${state.sortMode === 'score' ? 'active' : ''}" type="button" data-sort="score">综合高分</button>
        <button class="icon-btn ${state.sortMode === 'trend' ? 'active' : ''}" type="button" data-sort="trend">🔥 热度与共振优先</button>
        ${newCnt > 0 || state.onlyNew ? `<button class="icon-btn ${state.onlyNew ? 'active' : ''}" type="button" data-toggle-new="1">🆕 只看新上榜 <span class="num">${newCnt}</span></button>` : ''}
        ${doneCnt > 0 ? `<button class="icon-btn ${state.showDone ? 'active' : ''}" type="button" data-toggle-done="1">${state.showDone ? '隐藏已拍' : `已略过 ${doneCnt}`}</button>` : ''}
      </div>
    `;
  }

  function renderSourcePills(items) {
    const counts = new Map();
    const names = new Map();
    for (const it of items) {
      counts.set(it.sourceId, (counts.get(it.sourceId) || 0) + 1);
      names.set(it.sourceId, it.sourceName);
    }
    return `
      <div class="src-pills">
        <button class="src-pill ${state.sourceFilter === 'all' ? 'active' : ''}" data-src="all" type="button">全部来源 ${items.length}</button>
        ${[...counts.entries()].map(([id, n]) =>
          `<button class="src-pill ${state.sourceFilter === id ? 'active' : ''}" data-src="${esc(id)}" type="button">${esc(names.get(id))} ${n}</button>`
        ).join('')}
      </div>
    `;
  }

  function renderGalleryView() {
    const d = state.latest;
    const isUnfiltered = state.domain === 'all' && state.sourceFilter === 'all' && !state.onlyNew && !state.query.trim();
    const all = allUniqueItems();

    let heroItems = [];
    const usedKeys = new Set();
    const heroCandidates = (d.hero || []).filter(h => state.showDone || !isDone(h.cacheKey));
    if (isUnfiltered && heroCandidates.length >= 3) {
      heroItems = heroCandidates.slice(0, 3);
      for (const h of heroItems) usedKeys.add(h.cacheKey);
    }

    const poolWithoutHero = all.filter(it => !usedKeys.has(it.cacheKey));
    const filteredRest = poolWithoutHero.filter(it => matchesFilter(it));
    const sortedRest = sortItems(filteredRest);
    state.visibleList = [...heroItems, ...sortedRest];

    const heroHtml = heroItems.length === 3 ? `
      <section class="hero-spread" aria-label="今日跨频道封面头条">
        ${renderHeroPlate(heroItems[0], true)}
        <div class="hero-side">
          ${renderHeroPlate(heroItems[1], false)}
          ${renderHeroPlate(heroItems[2], false)}
        </div>
      </section>
    ` : '';

    const calItems = liveCalendarItems().filter(c => state.domain === 'all' || c.domain === state.domain).slice(0, 8);
    const calHtml = calItems.length && isUnfiltered ? `
      <section class="cal-rail" aria-label="日历借势预警">
        ${calItems.map(c => `
          <div class="cal-ticket ${c.stage === 'golden' ? 'golden' : (c.stage === 'imminent' || c.stage === 'today' ? 'imminent' : '')}" data-cal-jump="${esc(c.date)}">
            <div class="cal-t-top num">
              <span class="cal-t-days">${esc(daysLabel(c.daysLeft))} · ${esc(c.stageLabel)}</span>
              <span>${esc(c.date.slice(5))}</span>
            </div>
            <div class="cal-t-title">${esc(c.title)}</div>
            <div class="cal-t-tip">${esc(c.asset || c.tip)}</div>
          </div>
        `).join('')}
      </section>
    ` : '';

    const pillBase = poolWithoutHero.filter(it => matchesFilter(it, { ignoreNew: false }));

    return `
      ${heroHtml}
      ${calHtml}
      <div class="gallery-bar">
        <div class="gallery-head-row">
          <h2 class="gallery-title">${isUnfiltered ? '热点与视觉灵感流' : '筛选结果'} · <span class="num">${sortedRest.length}</span> 件</h2>
          ${renderFilterControls(poolWithoutHero.filter(it => state.showDone || !isDone(it.cacheKey)))}
        </div>
        ${renderSourcePills(state.sourceFilter === 'all' ? pillBase : poolWithoutHero.filter(it => (state.showDone || !isDone(it.cacheKey)) && (state.domain === 'all' || it.domain === state.domain)))}
      </div>
      ${sortedRest.length
        ? renderRowFirstMasonry(sortedRest)
        : `<div class="empty-state">当前筛选条件下暂无匹配的灵感卡片，可取消「只看新上榜」或切换领域查看全部。</div>`}
    `;
  }

  function renderChannelView(channel, heading) {
    const raw = allUniqueItems().filter(it => it.channel === channel);
    const items = sortItems(raw.filter(it => matchesFilter(it)));
    state.visibleList = items;
    return `
      <div class="gallery-bar">
        <div class="gallery-head-row">
          <h2 class="gallery-title">${esc(heading)} · <span class="num">${items.length}</span> 件</h2>
          ${renderFilterControls(raw.filter(it => state.showDone || !isDone(it.cacheKey)))}
        </div>
        ${renderSourcePills(raw.filter(it => state.showDone || !isDone(it.cacheKey)))}
      </div>
      ${items.length
        ? renderRowFirstMasonry(items)
        : `<div class="empty-state">当前条件下暂无匹配的条目。</div>`}
    `;
  }

  function renderCalendarView() {
    state.visibleList = [];
    const cal = liveCalendarItems().filter(c => state.domain === 'all' || c.domain === state.domain);
    return `
      <div class="split-grid">
        <section class="list-col">
          <h2>
            <span>我的灵感收藏夹</span>
            ${state.favs.length ? `<button class="icon-btn" id="btn-export-favs" type="button">复制全部 ${state.favs.length} 条</button>` : ''}
          </h2>
          ${state.favs.length ? state.favs.map(f => `
            <div class="fav-card">
              <div class="fav-top">
                ${f.image ? `<img class="fav-mini-img" src="${esc(f.image)}" alt="" referrerpolicy="no-referrer">` : ''}
                <div style="min-width:0;flex:1">
                  <div style="font-size:11px;color:var(--ink-3)">${esc(f.sourceName || '')} · ${esc(f.domain || '')} · 藏于 ${esc(f.savedAt || '')}</div>
                  <a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:650;font-size:15px;display:block;margin-top:2px">${esc(f.zhTitle)} ↗</a>
                  ${f.videoTitle ? `<div style="font-size:12px;color:var(--warm);font-weight:600;margin-top:2px">🎬 备选片名：《${esc(f.videoTitle.replace(/^[《「]|[》」]$/g, ''))}》</div>` : ''}
                  ${f.insight ? `<div style="font-size:12.5px;color:var(--ink-2);margin-top:4px">${esc(f.insight)}</div>` : ''}
                </div>
              </div>
              <textarea class="fav-note" placeholder="随手记一句你的拍法、大白话钩子或结尾落点…" data-note="${esc(f.cacheKey)}">${esc(f.note || '')}</textarea>
              <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
                <button class="icon-btn" type="button" data-copy-fav="${esc(f.cacheKey)}">复制开拍</button>
                <button class="icon-btn" type="button" data-fav="${esc(f.cacheKey)}">移除</button>
              </div>
            </div>
          `).join('') : `<div class="empty-state">点击任意画廊卡片右上角的「☆」即可收藏到这里，仅保存在你本地浏览器。</div>`}
        </section>

        <section class="list-col">
          <h2><span>未来 110 天日历借势表</span><span class="num" style="font-size:12px;color:var(--ink-3);font-weight:400">${cal.length} 个节点（实时倒计时）</span></h2>
          <div class="cal-list">
            ${cal.map(c => `
              <div class="cal-item ${c.stage === 'golden' ? 'golden' : (c.stage === 'imminent' || c.stage === 'today' ? 'imminent' : '')} ${state.focusCalDate === c.date ? 'highlight-focus' : ''}" id="cal-${esc(c.date)}">
                <div class="num">
                  <div style="font-weight:700;font-size:13.5px">${esc(c.date.slice(5))}</div>
                  <div style="font-size:11.5px;color:${c.stage === 'golden' ? 'var(--warm)' : (c.stage === 'imminent' || c.stage === 'today' ? 'var(--coral)' : 'var(--accent)')};font-weight:600;margin-top:2px">${esc(daysLabel(c.daysLeft))}</div>
                  <div style="font-size:11px;color:var(--ink-3);margin-top:2px">${esc(c.stageLabel)}</div>
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
                    <div style="font-weight:650;font-size:14.5px">${esc(c.title)}</div>
                    <button class="icon-btn" type="button" data-copy-cal="${esc(c.date)}" style="padding:2px 9px;font-size:11px">复制立项</button>
                  </div>
                  <div style="font-size:12.5px;color:var(--ink-2);margin-top:3px;line-height:1.55">${esc(c.tip)}</div>
                  ${c.asset ? `<div class="cal-asset">⚡ ${esc(c.asset)}</div>` : ''}
                  <div style="font-size:11px;color:var(--ink-3);margin-top:5px">${esc(c.type)} · ${esc(c.domain)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderLightbox() {
    const lb = $('lightbox');
    const shell = $('lb-shell');
    if (!lb || !shell) return;
    const it = state.visibleList[state.lightboxIdx];
    if (!it) {
      lb.classList.remove('open');
      document.documentElement.style.overflow = '';
      return;
    }
    const faved = isFaved(it.cacheKey);
    const done = isDone(it.cacheKey);
    const imgUrl = it.fullImage || it.image || '';
    const hasImg = Boolean(imgUrl);
    shell.className = `lb-shell ${hasImg ? '' : 'no-img'}`;

    const mentionsHtml = Array.isArray(it.mentions) && it.mentions.length ? `
      <div>
        <div class="lb-block-label">全网共振与关联出处</div>
        <div class="lb-mentions">
          ${it.mentions.map(m => `<a class="lb-m-link" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.sourceName)}${m.rank ? ` #${m.rank}` : ''}${m.heatText ? ` · ${esc(m.heatText)}` : ''} ↗</a>`).join('')}
        </div>
      </div>
    ` : '';

    const sparkSvg = renderSparklineSvg(it.trend?.sparkline);
    const trendHtml = it.trend ? `
      <div class="lb-trend-row num">
        <div>
          <strong>追踪状态：</strong>${esc(it.trend.statusLabel || '在榜')}
          · 综合分 <strong>${esc(it.displayScore)}</strong>
          ${it.trend.durationHours >= 1 ? ` · 已持续 ${esc(it.trend.durationHours)}h` : ''}
        </div>
        ${sparkSvg}
      </div>
    ` : '';

    const vTitle = it.videoTitle && it.videoTitle !== it.zhTitle
      ? `<div class="lb-vtitle">🎬 视频号备选片名：《${esc(it.videoTitle.replace(/^[《「]|[》」]$/g, ''))}》</div>`
      : '';

    shell.innerHTML = `
      <button class="lb-close" id="lb-close-btn" type="button" aria-label="关闭">×</button>
      ${hasImg ? `
        <div class="lb-stage">
          <img src="${esc(imgUrl)}" ${it.image && it.image !== imgUrl ? `data-fallback="${esc(it.image)}"` : (it.fallbackImage ? `data-fallback="${esc(it.fallbackImage)}"` : '')} alt="" referrerpolicy="no-referrer">
          ${state.visibleList.length > 1 ? `
            <button class="lb-nav lb-prev" id="lb-prev" type="button" aria-label="上一条">‹</button>
            <button class="lb-nav lb-next" id="lb-next" type="button" aria-label="下一条">›</button>
          ` : ''}
        </div>
      ` : ''}
      <div class="lb-info">
        <div class="lb-kicker">
          <span>${esc(it.sourceName)} · ${esc(it.domain)}${it.emotion ? ` · ${esc(it.emotion)}` : ''}${it.heatText ? ` · ${esc(it.heatText)}` : ''}</span>
          ${renderTrendBadge(it)}
        </div>
        <h2 class="lb-title">${esc(it.zhTitle || it.title)}</h2>
        ${it.origTitle ? `<div class="lb-orig">${esc(it.origTitle)}</div>` : ''}
        ${vTitle}
        ${trendHtml}
        ${it.insight ? `<div><div class="lb-block-label">核心事实与借势看点</div><p class="lb-text">${esc(it.insight)}</p></div>` : ''}
        ${it.angle ? `<div><div class="lb-block-label">9:16 桌面画面与前 2 秒切口</div><div class="lb-angle-box">${esc(it.angle)}</div></div>` : ''}
        ${mentionsHtml}
        <div class="lb-actions">
          <button class="btn-primary" type="button" data-copy="${esc(it.cacheKey)}">复制立项线索</button>
          <button class="btn-outline ${faved ? 'faved' : ''}" type="button" data-fav="${esc(it.cacheKey)}">${faved ? '★ 已收藏' : '☆ 收藏灵感'}</button>
          <button class="btn-outline ${done ? 'done' : ''}" type="button" data-done="${esc(it.cacheKey)}">${done ? '✓ 已标记拍过' : '标记已拍/略过'}</button>
          <a class="btn-outline" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">原出处 ↗</a>
        </div>
      </div>
    `;
    lb.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
  }

  function renderModal() {
    if (!state.latest) return;
    const d = state.latest;
    const l = d.llm || {};
    const estCny = (((l.promptTokens || 0) * 2 + (l.completionTokens || 0) * 3) / 1e6).toFixed(4);
    $('modal-llm-info').innerHTML = `
      <strong>精选模型：</strong>${esc(l.model || '未启用')} · 高清配图率 <strong class="num">${d.stats.imageCoverage || 0}%</strong>（${d.stats.withImageCount}/${d.stats.curatedCount} 条） · 今日新上榜 <strong class="num">${d.stats.newCount || 0}</strong> 条<br>
      <strong>增量省费：</strong>缓存命中 <strong class="num">${l.cachedHits || 0}</strong> 条 · 本轮新提炼 <strong class="num">${l.newlyProcessed || 0}</strong> 条（约 <strong class="num">¥${estCny}</strong>） ·
      <a href="https://github.com/William-Wul/ai-knowledge-base/actions/workflows/radar-sync.yml" target="_blank" rel="noopener noreferrer" style="color:var(--accent);text-decoration:underline;text-underline-offset:3px">手动触发云端同步 ↗</a> ·
      <button id="btn-lock-owner" type="button" style="border:0;background:none;color:var(--coral);text-decoration:underline;text-underline-offset:3px;padding:0;font-size:12.5px">锁定退出</button>
    `;
    const lockBtn = $('btn-lock-owner');
    if (lockBtn) {
      lockBtn.onclick = () => {
        try { localStorage.removeItem('radar_owner_token_v1'); } catch {}
        window.location.reload();
      };
    }
    $('modal-sources-body').innerHTML = `
      <div class="src-grid">
        ${(d.sourceStatus || []).map(s => `
          <div class="src-cell">
            <span>${esc(s.name)}</span>
            <span class="num" style="color:${s.ok ? 'var(--accent)' : 'var(--coral)'}">${s.ok ? `● ${s.count} 条` : '○ 暂不可用'}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function render() {
    if (!state.latest) return;
    const d = state.latest;
    const newSuffix = d.stats.newCount ? ` · 新 ${d.stats.newCount}` : '';
    $('status-time').textContent = `${d.updatedAtBJ.slice(5)} · ${d.stats.curatedCount} 件${newSuffix}`;
    $('cnt-wonder').textContent = d.wonders?.length || 0;
    $('cnt-video').textContent = d.videos?.length || 0;
    $('cnt-wave').textContent = d.waves?.length || 0;
    $('cnt-fav').textContent = state.favs.length ? `★${state.favs.length}` : '';

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === state.view));
    $('search-clear').classList.toggle('show', state.query.length > 0);

    const domains = ['all', ...(d.domains || [])];
    $('domain-bar').innerHTML = domains.map(dom =>
      `<button class="dom-btn ${state.domain === dom ? 'active' : ''}" data-dom="${esc(dom)}" type="button">${esc(dom === 'all' ? '全部领域' : dom)}</button>`
    ).join('');

    let html = '';
    if (state.view === 'gallery') html = renderGalleryView();
    else if (state.view === 'wave') html = renderChannelView('wave', '全网去噪可借势热浪与 AI 行业风向');
    else if (state.view === 'video') html = renderChannelView('video', '国内外视觉科普、B站双榜与 AI 创意案例');
    else if (state.view === 'wonder') html = renderChannelView('wonder', '全球奇观、公版真迹与数据视觉');
    else html = renderCalendarView();
    $('main-content').innerHTML = html;

    if (state.lightboxIdx >= 0) renderLightbox();
  }

  function toggleFav(key) {
    const idx = state.favs.findIndex(f => f.cacheKey === key);
    if (idx >= 0) {
      state.favs.splice(idx, 1);
      saveFavs();
      render();
      showToast('已从收藏夹移除');
      return;
    }
    const it = allUniqueItems().find(x => x.cacheKey === key);
    if (!it) return;
    const now = new Date();
    state.favs.unshift({
      cacheKey: it.cacheKey,
      zhTitle: it.zhTitle || it.title,
      videoTitle: it.videoTitle || '',
      insight: it.insight || '',
      angle: it.angle || '',
      domain: it.domain || '',
      emotion: it.emotion || '',
      sourceName: it.sourceName || '',
      heatText: it.heatText || '',
      image: it.image || '',
      url: it.url || '',
      note: '',
      savedAt: `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    });
    saveFavs();
    render();
    showToast('已收藏到「日历与收藏」');
  }

  function toggleDone(key) {
    if (state.doneKeys.has(key)) {
      state.doneKeys.delete(key);
      saveDone();
      render();
      showToast('已恢复展示该卡片');
    } else {
      state.doneKeys.add(key);
      saveDone();
      if (state.lightboxIdx >= 0 && !state.showDone) state.lightboxIdx = -1;
      render();
      showToast('已标记略过（可在筛选栏随时找回）');
    }
  }

  async function copyItem(key) {
    const fav = state.favs.find(f => f.cacheKey === key);
    const it = fav || allUniqueItems().find(x => x.cacheKey === key);
    if (!it) return;
    try {
      await navigator.clipboard.writeText(formatCopyPack(it, fav?.note || ''));
      showToast('已复制视频号立项线索');
    } catch { showToast('复制失败'); }
  }

  async function copyCalendarNode(dateStr) {
    const node = liveCalendarItems().find(c => c.date === dateStr);
    if (!node) return;
    try {
      await navigator.clipboard.writeText(formatCalendarCopyPack(node));
      showToast(`已复制「${node.title}」借势线索`);
    } catch { showToast('复制失败'); }
  }

  async function loadData(isManual = false) {
    const btn = $('btn-reload');
    if (isManual && btn) btn.disabled = true;
    try {
      const res = await fetch(`/radar/data/latest.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const next = await res.json();
      const prevTs = state.latest?.updatedAt;
      state.latest = next;
      render();
      if (isManual) showToast(prevTs === next.updatedAt ? `已是最新画廊（${next.updatedAtBJ}）` : `已更新画廊（${next.updatedAtBJ}）`);
    } catch (err) {
      if (!state.latest) $('main-content').innerHTML = `<div class="empty-state">加载画廊失败（${esc(err.message)}）</div>`;
      else if (isManual) showToast('刷新失败');
    } finally { if (isManual && btn) btn.disabled = false; }
  }

  // 全局捕获图片加载失败：优先无缝切 16:9 备用图，仍失败则优雅切换为排版海报卡，杜绝首屏/瀑布流/灯箱裂图
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    const fb = img.dataset?.fallback;
    if (fb && img.dataset.fbTried !== '1') {
      img.dataset.fbTried = '1';
      img.src = fb;
      return;
    }
    const pin = img.closest?.('.pin');
    if (pin) { pin.classList.add('img-failed'); return; }
    const hero = img.closest?.('.hero-plate');
    if (hero) { hero.classList.add('img-failed'); return; }
    const lbShell = img.closest?.('.lb-shell');
    if (lbShell) { lbShell.classList.add('no-img'); return; }
    img.classList?.add('img-failed');
  }, true);

  // 窗口断点跨越时重排横向多列瀑布流
  if (typeof window !== 'undefined' && window.addEventListener) {
    let lastCols = currentColumnCount();
    window.addEventListener('resize', () => {
      const nextCols = currentColumnCount();
      if (nextCols !== lastCols && state.latest && state.view !== 'calendar') {
        lastCols = nextCols;
        render();
      }
    });
  }

  // Events
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      state.sourceFilter = 'all';
      state.lightboxIdx = -1;
      state.focusCalDate = '';
      render();
    });
  });

  $('domain-bar').addEventListener('click', e => {
    const btn = e.target.closest('[data-dom]');
    if (!btn) return;
    state.domain = btn.dataset.dom;
    state.lightboxIdx = -1;
    render();
  });

  $('search-input').addEventListener('input', e => { state.query = e.target.value; render(); });
  $('search-clear').addEventListener('click', () => { state.query = ''; $('search-input').value = ''; render(); });

  $('main-content').addEventListener('click', async e => {
    const favBtn = e.target.closest('[data-fav]');
    if (favBtn) { e.stopPropagation(); toggleFav(favBtn.dataset.fav); return; }
    const doneBtn = e.target.closest('[data-done]');
    if (doneBtn) { e.stopPropagation(); toggleDone(doneBtn.dataset.done); return; }
    const copyBtn = e.target.closest('[data-copy], [data-copy-fav]');
    if (copyBtn) { e.stopPropagation(); await copyItem(copyBtn.dataset.copy || copyBtn.dataset.copyFav); return; }
    const copyCalBtn = e.target.closest('[data-copy-cal]');
    if (copyCalBtn) { e.stopPropagation(); await copyCalendarNode(copyCalBtn.dataset.copyCal); return; }
    if (e.target.id === 'btn-export-favs') {
      const txt = state.favs.map((f, i) => `${i + 1}. ${formatCopyPack(f, f.note)}`).join('\n\n---\n\n');
      try { await navigator.clipboard.writeText(txt); showToast(`已复制 ${state.favs.length} 条收藏`); } catch {}
      return;
    }
    const sortBtn = e.target.closest('[data-sort]');
    if (sortBtn) { state.sortMode = sortBtn.dataset.sort; render(); return; }
    const newBtn = e.target.closest('[data-toggle-new]');
    if (newBtn) { state.onlyNew = !state.onlyNew; render(); return; }
    const toggleDoneBtn = e.target.closest('[data-toggle-done]');
    if (toggleDoneBtn) { state.showDone = !state.showDone; render(); return; }
    const calJump = e.target.closest('[data-cal-jump]');
    if (calJump) {
      const targetDate = calJump.dataset.calJump;
      state.view = 'calendar';
      state.sourceFilter = 'all';
      state.focusCalDate = targetDate;
      render();
      setTimeout(() => {
        const el = document.getElementById(`cal-${targetDate}`);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
      return;
    }
    const srcBtn = e.target.closest('[data-src]');
    if (srcBtn) { state.sourceFilter = srcBtn.dataset.src; render(); return; }
    const readLink = e.target.closest('[data-read]');
    if (readLink) {
      const k = readLink.dataset.read;
      if (k && !state.readKeys.has(k)) {
        state.readKeys.add(k);
        saveRead();
        setTimeout(() => render(), 60);
      }
      return;
    }
    const openEl = e.target.closest('[data-open]');
    if (openEl) {
      e.preventDefault();
      e.stopPropagation();
      const idx = state.visibleList.findIndex(x => x.cacheKey === openEl.dataset.open);
      if (idx >= 0) { state.lightboxIdx = idx; renderLightbox(); }
    }
  });

  $('main-content').addEventListener('input', e => {
    const ta = e.target.closest('[data-note]');
    if (!ta) return;
    const fav = state.favs.find(f => f.cacheKey === ta.dataset.note);
    if (fav) { fav.note = ta.value; saveFavs(); }
  });

  $('lightbox').addEventListener('click', async e => {
    if (e.target === $('lightbox') || e.target.id === 'lb-close-btn') {
      state.lightboxIdx = -1; renderLightbox(); return;
    }
    if (e.target.id === 'lb-prev') {
      state.lightboxIdx = (state.lightboxIdx - 1 + state.visibleList.length) % state.visibleList.length;
      renderLightbox(); return;
    }
    if (e.target.id === 'lb-next') {
      state.lightboxIdx = (state.lightboxIdx + 1) % state.visibleList.length;
      renderLightbox(); return;
    }
    const favBtn = e.target.closest('[data-fav]');
    if (favBtn) { toggleFav(favBtn.dataset.fav); return; }
    const doneBtn = e.target.closest('[data-done]');
    if (doneBtn) { toggleDone(doneBtn.dataset.done); return; }
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) { await copyItem(copyBtn.dataset.copy); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $('info-modal').classList.remove('open');
      if (state.lightboxIdx >= 0) { state.lightboxIdx = -1; renderLightbox(); }
    } else if (state.lightboxIdx >= 0 && e.key === 'ArrowRight') {
      state.lightboxIdx = (state.lightboxIdx + 1) % state.visibleList.length; renderLightbox();
    } else if (state.lightboxIdx >= 0 && e.key === 'ArrowLeft') {
      state.lightboxIdx = (state.lightboxIdx - 1 + state.visibleList.length) % state.visibleList.length; renderLightbox();
    }
  });

  $('btn-reload').addEventListener('click', () => loadData(true));
  $('btn-theme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('radar_gallery_theme_v3', next); } catch {}
  });
  $('btn-sources').addEventListener('click', () => { renderModal(); $('info-modal').classList.add('open'); });
  $('modal-close').addEventListener('click', () => $('info-modal').classList.remove('open'));
  $('info-modal').addEventListener('click', e => { if (e.target === $('info-modal')) $('info-modal').classList.remove('open'); });

  // 仅在密码门禁解锁后拉取并渲染数据（无门禁的单元测试环境直接加载）
  const gateEl = $('ailinkstart-gate');
  if (gateEl && gateEl.style.display === 'flex' && !(typeof window !== 'undefined' && window.__RADAR_AUTH_READY)) {
    window.addEventListener('radar:unlocked', () => loadData(false), { once: true });
  } else {
    loadData(false);
  }
})();
