(function(){
  const PREFS_KEY = 'radar_interest_prefs_v1';
  const FAV_KEY = 'radar_saved_ideas_v2';
  const DONE_KEY = 'radar_done_keys_v1';
  const READ_KEY = 'radar_read_keys_v1';
  const GH_PAT_KEY = 'radar_gh_sync_pat_v1';
  const GH_REPO = 'William-Wul/ai-knowledge-base';
  const GH_DATA_BRANCH = 'radar-data';

  // 三档兴趣矢量图标：很感兴趣（点赞 👍）、感兴趣（对勾 ✓）、不感兴趣（叉叉 ✕）
  const VOTE_ICONS = {
    love: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
    like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    dislike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  };
  const VOTE_LABELS = { love: '很感兴趣', like: '感兴趣', dislike: '不感兴趣' };
  const VOTE_TIPS = {
    love: '很感兴趣（存入备选库，AI 将重点增加同类领域与特点推送）',
    like: '感兴趣（AI 将适度偏向此类题材与切口）',
    dislike: '不感兴趣（立即折叠隐藏，后续 AI 减少此类推送）',
  };
  const VOTE_WEIGHTS = { love: 2.4, like: 1.0, dislike: -1.8 };
  const CHANNEL_LABELS = { wave: '可借势热浪', video: '视觉爆款', wonder: '奇观与原件' };
  const ANGLE_TRAIT_RULES = [
    { label: '沙盘舆图与排行', re: /沙盘|舆图|地图|高程|航线|各省|各国|版图|地形|路径|分布图/ },
    { label: '数据折线与对比', re: /折线|曲线|数据|统计|走势|排行|对比|比例|图表|时间轴/ },
    { label: '原件手稿与活人吐槽', re: /手稿|原件|古画|古籍|真迹|长卷|红圈|吐槽|嘴替|打工人|考勤|职场|史料|反转/ },
    { label: '互动抽卡与二选一', re: /抽卡|本命|命格|签|二选一|站哪边|测试|博弈|互动/ },
    { label: 'AI奇观与结构推演', re: /短片|生视频|演化|剖面|推演|拆解|结构|几何|对称|物理|天文|光路/ },
  ];

  function loadJsonList(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  function loadInitialPrefs() {
    let prefs = { schemaVersion: 1, updatedAt: new Date().toISOString(), customNote: '', customNoteUpdatedAt: 0, votes: {} };
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          prefs = {
            schemaVersion: 1,
            updatedAt: parsed.updatedAt || new Date().toISOString(),
            customNote: String(parsed.customNote || ''),
            customNoteUpdatedAt: Number(parsed.customNoteUpdatedAt) || 0,
            votes: parsed.votes && typeof parsed.votes === 'object' ? parsed.votes : {},
          };
        }
      }
    } catch {}

    // 平滑兼容迁移旧版收藏夹与已略过数据，零数据丢失
    let migrated = false;
    const legacyFavs = loadJsonList(FAV_KEY);
    for (const f of legacyFavs) {
      if (f && f.cacheKey && !prefs.votes[f.cacheKey]) {
        prefs.votes[f.cacheKey] = {
          cacheKey: f.cacheKey,
          level: 'love',
          ratedAt: Date.now() - 60_000,
          zhTitle: f.zhTitle || '',
          videoTitle: f.videoTitle || '',
          domain: f.domain || '',
          channel: f.channel || '',
          sourceId: f.sourceId || '',
          sourceName: f.sourceName || '',
          emotion: f.emotion || '',
          traits: detectItemTraits(f),
          insight: f.insight || '',
          angle: f.angle || '',
          image: f.image || '',
          url: f.url || '',
          note: f.note || '',
        };
        migrated = true;
      }
    }
    if (migrated) {
      try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
    }
    return prefs;
  }

  const state = {
    latest: null,
    view: 'gallery',
    domain: 'all',
    sourceFilter: 'all',
    sortMode: 'auto', // 'auto' (有反馈时默认按口味) | 'personal' | 'score' | 'trend'
    savedFilter: 'positive', // 'positive' | 'love' | 'like' | 'dislike'
    onlyNew: false,
    showDisliked: false,
    query: '',
    prefs: loadInitialPrefs(),
    legacyDoneKeys: new Set(loadJsonList(DONE_KEY)),
    readKeys: new Set(loadJsonList(READ_KEY)),
    visibleList: [],
    lightboxIdx: -1,
    focusCalDate: '',
    syncMode: 'local-browser', // 'local-server' | 'github-api' | 'local-browser'
    syncStatusText: '保存在当前浏览器',
    syncBusy: false,
    resyncBusy: false,
    resolvedGhToken: '',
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

  function detectItemTraits(item) {
    if (!item) return [];
    const text = `${item.angle || ''} ${item.insight || ''} ${item.videoTitle || ''} ${item.zhTitle || item.title || ''} ${item.tag || ''}`;
    const out = [];
    for (const r of ANGLE_TRAIT_RULES) {
      if (r.re.test(text)) out.push(r.label);
    }
    if (item.channel === 'wave' && (item.crossCount || 1) >= 2) out.push('多平台共振热浪');
    return Array.from(new Set(out));
  }

  function compactTokens(title) {
    const s = String(title || '').toLowerCase().replace(/[^\u4e00-\u9fff0-9a-z]/g, '');
    const grams = new Set();
    for (let i = 0; i <= s.length - 2; i++) grams.add(s.slice(i, i + 2));
    return { s, grams };
  }

  function isTitleSimilar(a, b) {
    if (!a.s || !b.s) return false;
    if (a.s === b.s) return true;
    const [shorter, longer] = a.s.length <= b.s.length ? [a.s, b.s] : [b.s, a.s];
    if (shorter.length >= 4 && longer.includes(shorter)) return true;
    if (a.grams.size >= 3 && b.grams.size >= 3) {
      let hit = 0;
      for (const g of a.grams) if (b.grams.has(g)) hit++;
      if ((2 * hit) / (a.grams.size + b.grams.size) >= 0.46 && hit >= 3) return true;
    }
    return false;
  }

  function buildPreferenceProfile() {
    const votesObj = state.prefs.votes || {};
    const active = Object.values(votesObj)
      .filter(v => v && (v.level === 'love' || v.level === 'like' || v.level === 'dislike'))
      .sort((a, b) => (b.ratedAt || 0) - (a.ratedAt || 0));

    const domainWeights = {};
    const channelWeights = {};
    const emotionWeights = {};
    const traitWeights = {};
    const sourceWeights = {};
    const sourceNames = {};
    let loveCount = 0, likeCount = 0, dislikeCount = 0;
    const nowMs = Date.now();

    for (const v of active) {
      if (v.level === 'love') loveCount++;
      else if (v.level === 'like') likeCount++;
      else if (v.level === 'dislike') dislikeCount++;

      const base = VOTE_WEIGHTS[v.level] || 0;
      const ageDays = v.ratedAt > 0 ? Math.max(0, (nowMs - v.ratedAt) / 86400_000) : 0;
      const decay = ageDays <= 14 ? 1.0 : ageDays <= 45 ? 0.72 : 0.45;
      const w = base * decay;

      if (v.domain) domainWeights[v.domain] = Number(((domainWeights[v.domain] || 0) + w).toFixed(2));
      if (v.channel) channelWeights[v.channel] = Number(((channelWeights[v.channel] || 0) + w).toFixed(2));
      if (v.emotion) emotionWeights[v.emotion] = Number(((emotionWeights[v.emotion] || 0) + w).toFixed(2));
      if (v.sourceId) {
        sourceWeights[v.sourceId] = Number(((sourceWeights[v.sourceId] || 0) + w).toFixed(2));
        if (v.sourceName) sourceNames[v.sourceId] = v.sourceName;
      }
      const traits = Array.isArray(v.traits) && v.traits.length ? v.traits : detectItemTraits(v);
      for (const tr of traits) {
        traitWeights[tr] = Number(((traitWeights[tr] || 0) + w).toFixed(2));
      }
    }

    const boostedDomains = Object.entries(domainWeights)
      .filter(([, s]) => s >= 1.5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, score]) => ({ name, score }));

    const mutedDomains = Object.entries(domainWeights)
      .filter(([, s]) => s <= -1.6)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .map(([name, score]) => ({ name, score }));

    const traitPool = [
      ...Object.entries(traitWeights).map(([name, score]) => ({ name, score })),
      ...Object.entries(emotionWeights).map(([name, score]) => ({ name: `${name}调性`, score })),
      ...Object.entries(channelWeights).map(([id, score]) => ({ name: CHANNEL_LABELS[id] || id, score })),
      ...Object.entries(sourceWeights).map(([id, score]) => ({ name: sourceNames[id] || id, score })),
    ];
    const boostedTraits = traitPool.filter(x => x.score >= 1.4).sort((a, b) => b.score - a.score).slice(0, 6);
    const mutedTraits = traitPool.filter(x => x.score <= -1.6).sort((a, b) => a.score - b.score).slice(0, 5);

    return {
      hasSignals: active.length > 0 || Boolean((state.prefs.customNote || '').trim()),
      counts: { total: active.length, love: loveCount, like: likeCount, dislike: dislikeCount },
      customNote: (state.prefs.customNote || '').trim(),
      domainWeights,
      channelWeights,
      emotionWeights,
      traitWeights,
      sourceWeights,
      boostedDomains,
      mutedDomains,
      boostedTraits,
      mutedTraits,
      activeEntries: active,
      loveTokens: active.filter(v => v.level === 'love' && v.zhTitle).slice(0, 10).map(v => ({ key: v.cacheKey, tok: compactTokens(v.zhTitle) })),
      dislikeTokens: active.filter(v => v.level === 'dislike' && v.zhTitle).slice(0, 12).map(v => ({ key: v.cacheKey, tok: compactTokens(v.zhTitle) })),
    };
  }

  function evaluateLivePreference(it, profile) {
    if (!profile || !profile.hasSignals) {
      return { delta: 0, reason: it.prefReason || '', effectiveScore: it.displayScore || 0 };
    }
    const base = typeof it.baseScore === 'number' ? it.baseScore : (it.displayScore || 0);
    const tok = compactTokens(it.zhTitle || it.title || '');
    let delta = 0;
    const reasons = [];

    const curVote = getVoteLevel(it.cacheKey);
    if (curVote === 'love') { delta += 5; reasons.push('已标很感兴趣'); }
    else if (curVote === 'like') { delta += 2.5; }

    for (const d of profile.dislikeTokens) {
      if (d.key !== it.cacheKey && isTitleSimilar(tok, d.tok)) {
        delta -= 9;
        break;
      }
    }
    for (const l of profile.loveTokens) {
      if (l.key !== it.cacheKey && isTitleSimilar(tok, l.tok)) {
        delta += 5.8;
        reasons.push('贴近高赞母题');
        break;
      }
    }

    const domW = profile.domainWeights[it.domain] || 0;
    if (Math.abs(domW) >= 0.8) {
      const dd = Math.tanh(domW / 4.2) * 6.5;
      delta += dd;
      if (dd >= 2.2) reasons.push(`偏爱${it.domain}`);
    }
    const srcW = profile.sourceWeights[it.sourceId] || 0;
    if (Math.abs(srcW) >= 0.8) {
      const sd = Math.tanh(srcW / 3.6) * 3.2;
      delta += sd;
      if (sd >= 1.6 && reasons.length < 2) reasons.push(`常看${it.sourceName}`);
    }
    const chW = profile.channelWeights[it.channel] || 0;
    if (Math.abs(chW) >= 1.0) delta += Math.tanh(chW / 5.0) * 2.0;

    const emoW = profile.emotionWeights[it.emotion] || 0;
    if (Math.abs(emoW) >= 0.8) {
      const ed = Math.tanh(emoW / 3.5) * 2.2;
      delta += ed;
      if (ed >= 1.3 && reasons.length < 2) reasons.push(`${it.emotion}调性`);
    }

    const traits = Array.isArray(it.traits) && it.traits.length ? it.traits : detectItemTraits(it);
    let bestTw = 0, bestTn = '', worstTw = 0;
    for (const tr of traits) {
      const tw = profile.traitWeights[tr] || 0;
      if (tw > bestTw) { bestTw = tw; bestTn = tr; }
      if (tw < worstTw) worstTw = tw;
    }
    if (bestTw >= 0.9) {
      const td = Math.tanh(bestTw / 3.5) * 3.5;
      delta += td;
      if (td >= 1.5 && reasons.length < 2) reasons.push(bestTn);
    }
    if (worstTw <= -1.0) delta += Math.tanh(worstTw / 3.5) * 3.0;

    const clamped = Math.max(-15, Math.min(15, Number(delta.toFixed(1))));
    return {
      delta: clamped,
      reason: curVote === 'none' && clamped >= 3.2 ? (reasons[0] || it.prefReason || '契合近期口味') : (curVote === 'none' ? '' : ''),
      effectiveScore: Math.max(1, Math.min(99.5, Number((base + clamped).toFixed(1)))),
    };
  }

  function mergeRemotePrefs(remote) {
    if (!remote || typeof remote !== 'object') return false;
    let changed = false;
    const rVotes = remote.votes && typeof remote.votes === 'object' ? remote.votes : {};
    for (const [k, rv] of Object.entries(rVotes)) {
      if (!k || !rv || typeof rv !== 'object') continue;
      const lv = state.prefs.votes[k];
      if (!lv || (Number(rv.ratedAt) || 0) > (Number(lv.ratedAt) || 0)) {
        state.prefs.votes[k] = { ...rv, note: rv.note || lv?.note || '' };
        changed = true;
      }
    }
    if ((Number(remote.customNoteUpdatedAt) || 0) > (Number(state.prefs.customNoteUpdatedAt) || 0)) {
      state.prefs.customNote = String(remote.customNote || '');
      state.prefs.customNoteUpdatedAt = Number(remote.customNoteUpdatedAt) || 0;
      changed = true;
    }
    if (changed) savePrefsLocal();
    return changed;
  }

  function savePrefsLocal() {
    state.prefs.updatedAt = new Date().toISOString();
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs)); } catch {}
  }

  function saveRead() {
    try { localStorage.setItem(READ_KEY, JSON.stringify([...state.readKeys].slice(-400))); } catch {}
  }

  function getVoteLevel(key) {
    const v = state.prefs.votes?.[key];
    if (v && (v.level === 'love' || v.level === 'like' || v.level === 'dislike')) return v.level;
    return 'none';
  }

  function isHiddenDisliked(key) {
    const lvl = getVoteLevel(key);
    if (lvl === 'dislike') return true;
    if (lvl === 'none' && state.legacyDoneKeys.has(key)) return true;
    return false;
  }

  function isRead(key) { return state.readKeys.has(key); }

  function effectiveSortMode(profile) {
    if (state.sortMode === 'auto') return profile?.hasSignals ? 'personal' : 'score';
    return state.sortMode;
  }

  // ============================================================
  // 本地服务与云端 GitHub 偏好自动同步（支持 AES-256-GCM 专属口令解锁或浏览器配置）
  // ============================================================

  function hexToBytes(hex) {
    if (!hex || hex.length % 2 !== 0) return new Uint8Array(0);
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
  }

  async function resolveCloudToken() {
    if (state.resolvedGhToken) return state.resolvedGhToken;
    try {
      const manual = localStorage.getItem(GH_PAT_KEY);
      if (manual && manual.trim()) {
        state.resolvedGhToken = manual.trim();
        return state.resolvedGhToken;
      }
    } catch {}
    const enc = typeof window !== 'undefined' ? window.__RADAR_ENCRYPTED_SYNC : null;
    if (enc && enc.iv && enc.ciphertext && typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const ownerTokenHex = localStorage.getItem('radar_owner_token_v1');
        if (ownerTokenHex && ownerTokenHex.length === 64) {
          const domainBytes = new TextEncoder().encode(':radar-cloud-sync-v1');
          const ownerBytes = hexToBytes(ownerTokenHex);
          const merged = new Uint8Array(ownerBytes.length + domainBytes.length);
          merged.set(ownerBytes, 0);
          merged.set(domainBytes, ownerBytes.length);
          const aesRaw = await crypto.subtle.digest('SHA-256', merged);
          const aesKey = await crypto.subtle.importKey('raw', aesRaw, { name: 'AES-GCM' }, false, ['decrypt']);
          const plainBuf = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: hexToBytes(enc.iv) },
            aesKey,
            hexToBytes(enc.ciphertext),
          );
          const token = new TextDecoder().decode(plainBuf).trim();
          if (token) {
            state.resolvedGhToken = token;
            return token;
          }
        }
      } catch {}
    }
    return '';
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromBase64Utf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function hydrateRemotePreferences() {
    if (typeof window === 'undefined' || !window.location || !window.location.origin) return;
    const host = window.location.hostname;
    // 1. 本地增强预览服务优先（读写 preferences.json 并自动同步远端分支）
    if (host === 'localhost' || host === '127.0.0.1') {
      try {
        const res = await fetch('/radar/api/preferences', { cache: 'no-store' });
        if (res.ok && (res.headers?.get?.('content-type') || '').includes('json')) {
          const data = await res.json();
          state.syncMode = 'local-server';
          state.syncStatusText = '已连接本地同步服务（自动落盘并同步云端 AI）';
          if (mergeRemotePrefs(data)) render();
          return;
        }
      } catch {}
    }

    // 2. 尝试读取随站点发布的云端偏好快照基线
    try {
      const res = await fetch(`/radar/data/preferences.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok && (res.headers?.get?.('content-type') || '').includes('json')) {
        const data = await res.json();
        if (mergeRemotePrefs(data)) render();
      }
    } catch {}

    // 3. 若具备专属口令解密或配置的 GitHub 同步凭证，直接拉取最新 radar-data 分支偏好
    const ghToken = await resolveCloudToken();
    if (ghToken) {
      state.syncMode = 'github-api';
      state.syncStatusText = '已连接 GitHub 云端同步（跨设备实时喂给每日 AI）';
      try {
        const res = await fetch(`https://api.github.com/repos/${GH_REPO}/contents/preferences.json?ref=${GH_DATA_BRANCH}&t=${Date.now()}`, {
          headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github+json' },
        });
        if (res.ok) {
          const meta = await res.json();
          if (meta.content) {
            const remote = JSON.parse(fromBase64Utf8(meta.content));
            if (mergeRemotePrefs(remote)) render();
          }
        }
      } catch {}
    }
  }

  let syncTimer = null;
  function scheduleSyncPreferences() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushPreferencesToRemote(); }, 700);
  }

  async function pushPreferencesToRemote() {
    if (typeof window === 'undefined' || !window.location || !window.location.origin) return false;
    if (state.syncMode === 'local-server') {
      try {
        state.syncBusy = true;
        const res = await fetch('/radar/api/preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state.prefs),
        });
        if (res.ok) {
          const j = await res.json().catch(() => ({}));
          state.syncStatusText = j.pushedCloud ? '已落盘并同步至云端 AI 分支' : '已落盘至本地偏好库';
          return true;
        }
      } catch {} finally {
        state.syncBusy = false;
        if ($('prefs-modal')?.classList?.set?.has?.('open') || $('prefs-modal')?.classList?.contains?.('open')) renderPrefsModal();
      }
    }

    const ghToken = await resolveCloudToken();
    if (!ghToken) return false;
    state.syncMode = 'github-api';
    state.syncBusy = true;
    try {
      const apiUrl = `https://api.github.com/repos/${GH_REPO}/contents/preferences.json`;
      let sha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=${GH_DATA_BRANCH}&t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github+json' },
      });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
        if (existing.content) {
          try { mergeRemotePrefs(JSON.parse(fromBase64Utf8(existing.content))); } catch {}
        }
      }
      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${ghToken}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: '🎯 更新选题画廊导演兴趣偏好画像',
          branch: GH_DATA_BRANCH,
          content: toBase64Utf8(JSON.stringify(state.prefs, null, 2) + '\n'),
          ...(sha ? { sha } : {}),
        }),
      });
      if (!putRes.ok) throw new Error(`HTTP ${putRes.status}`);
      state.syncStatusText = '☁️ 已同步至云端 AI（下次定时或手动重刷即按新口味推送）';
      return true;
    } catch (err) {
      state.syncStatusText = `云端同步未成功（${err.message}），已安全保存在本地`;
      return false;
    } finally {
      state.syncBusy = false;
      if ($('prefs-modal')?.classList?.contains?.('open')) renderPrefsModal();
    }
  }

  async function triggerAiResyncNow() {
    if (state.resyncBusy) return;
    state.resyncBusy = true;
    renderPrefsModal();
    try {
      await pushPreferencesToRemote();
      if (state.syncMode === 'local-server') {
        showToast('正在让 AI 按最新口味重新抓取与精选，约需 15~30 秒…');
        const res = await fetch('/radar/api/resync', { method: 'POST' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await loadData(false);
        showToast('✨ AI 已按你的最新口味刷新整座画廊！');
      } else {
        const ghToken = await resolveCloudToken();
        if (!ghToken) {
          showToast('请先在下方绑定云端同步 Token，或在本地运行 npm run sync:radar');
          return;
        }
        const res = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/workflows/radar-sync.yml/dispatches`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${ghToken}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ref: 'main' }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showToast('🚀 已触发云端 AI 按新口味重抓精选，约 2 分钟后点右上角 ↻ 即可刷新');
      }
    } catch (err) {
      showToast(`触发重刷失败：${err.message}`);
    } finally {
      state.resyncBusy = false;
      renderPrefsModal();
    }
  }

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
    showToast._t = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function daysLabel(days) {
    if (days < 0) return '刚过';
    if (days === 0) return '就是今天';
    if (days === 1) return '明天';
    if (days === 2) return '后天';
    return `${days}天后`;
  }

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

  function matchesFilter(it, { ignoreNew = false, ignoreDisliked = false } = {}) {
    if (!ignoreDisliked && !state.showDisliked && isHiddenDisliked(it.cacheKey)) return false;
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

  function sortItems(arr, profile) {
    const mode = effectiveSortMode(profile);
    return [...arr].sort((a, b) => {
      if (mode === 'trend') {
        const diff = trendWeight(b) - trendWeight(a);
        if (Math.abs(diff) > 0.1) return diff;
      }
      if (mode === 'personal' && profile?.hasSignals) {
        const sa = evaluateLivePreference(a, profile).effectiveScore;
        const sb = evaluateLivePreference(b, profile).effectiveScore;
        if (Math.abs(sb - sa) >= 1.8) return sb - sa;
      }
      const rawA = typeof a.baseScore === 'number' && mode === 'score' ? a.baseScore : (a.displayScore || 0);
      const rawB = typeof b.baseScore === 'number' && mode === 'score' ? b.baseScore : (b.displayScore || 0);
      if (Math.abs(rawB - rawA) >= 3) return rawB - rawA;
      return (Boolean(b.image) - Boolean(a.image)) || (rawB - rawA);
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

  function renderInterestGroup(cacheKey, { onGlass = false, fullLabels = false } = {}) {
    const cur = getVoteLevel(cacheKey);
    return `
      <div class="interest-pill-group ${onGlass ? 'on-glass' : ''}" role="group" aria-label="感兴趣程度">
        ${['love', 'like', 'dislike'].map(lvl => {
          const active = cur === lvl;
          const showText = fullLabels || active;
          return `<button class="vote-btn ${active ? 'is-active' : ''}" type="button" data-vote="${esc(cacheKey)}" data-vote-level="${lvl}" title="${esc(VOTE_TIPS[lvl])}" aria-label="${esc(VOTE_LABELS[lvl])}" aria-pressed="${active ? 'true' : 'false'}">${VOTE_ICONS[lvl]}${showText ? `<span>${VOTE_LABELS[lvl]}</span>` : ''}</button>`;
        }).join('')}
      </div>
    `;
  }

  function renderLightboxVoteGroup(cacheKey) {
    const cur = getVoteLevel(cacheKey);
    return `
      <div class="lb-vote-group" role="group" aria-label="选择感兴趣程度">
        ${['love', 'like', 'dislike'].map(lvl => {
          const active = cur === lvl;
          return `<button class="lb-vote-btn ${active ? 'is-active' : ''}" type="button" data-vote="${esc(cacheKey)}" data-vote-level="${lvl}" title="${esc(VOTE_TIPS[lvl])}" aria-pressed="${active ? 'true' : 'false'}">${VOTE_ICONS[lvl]}<span>${VOTE_LABELS[lvl]}</span></button>`;
        }).join('')}
      </div>
    `;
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

  function renderHeroPlate(it, isLead, profile) {
    const read = isRead(it.cacheKey);
    const badge = renderTrendBadge(it);
    const targetUrl = bestOriginalUrl(it);
    const livePref = evaluateLivePreference(it, profile);
    const vTitle = it.videoTitle && it.videoTitle !== it.zhTitle ? `🎬 备选片名：《${it.videoTitle.replace(/^[《「]|[》」]$/g, '')}》` : '';
    return `
      <article class="hero-plate ${isLead ? 'lead' : ''} ${it.image ? '' : 'img-failed'}">
        <a class="card-hit-link" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer" data-read="${esc(it.cacheKey)}" aria-label="${esc(it.zhTitle || it.title)}（新窗口打开原文）"></a>
        ${it.image ? `<img src="${esc(it.image)}" ${it.fallbackImage ? `data-fallback="${esc(it.fallbackImage)}"` : ''} alt="" referrerpolicy="no-referrer">` : ''}
        <div class="hero-actions">
          ${renderInterestGroup(it.cacheKey, { onGlass: true, fullLabels: isLead })}
          <button class="glass-btn" type="button" data-copy="${esc(it.cacheKey)}">复制</button>
          <button class="glass-btn" type="button" data-open="${esc(it.cacheKey)}" title="展开大图与趋势详情">详情</button>
        </div>
        <div class="hero-content">
          <div class="hero-kicker">
            <span class="dot"></span>
            <span>${esc(it.sourceName)}</span>
            <span>·</span>
            <span>${esc(it.domain)}</span>
            ${it.heatText ? `<span>· ${esc(it.heatText)}</span>` : ''}
            ${badge}
            ${livePref.reason ? `<span class="t-badge" style="background:rgba(228,181,109,0.24);color:#ffd78a;border:1px solid rgba(246,203,120,0.45)">✨ ${esc(livePref.reason)}</span>` : ''}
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

  function renderPin(it, profile) {
    const voteLvl = getVoteLevel(it.cacheKey);
    const hiddenDisliked = isHiddenDisliked(it.cacheKey);
    const read = isRead(it.cacheKey);
    const hasImg = Boolean(it.image);
    const targetUrl = bestOriginalUrl(it);
    const statLabel = it.heatText || (it.tag && it.tag !== it.sourceName ? it.tag : '');
    const badge = renderTrendBadge(it);
    const livePref = evaluateLivePreference(it, profile);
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
        </div>
        <h3 class="pin-poster-title">${esc(it.zhTitle || it.title)}<span class="jump-arrow">↗</span></h3>
      </div>
    `;

    const stateCls = hiddenDisliked ? 'is-disliked' : (voteLvl === 'love' ? 'is-loved' : (voteLvl === 'like' ? 'is-liked' : ''));

    return `
      <article class="pin ${stateCls}">
        <a class="card-hit-link" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer" data-read="${esc(it.cacheKey)}" aria-label="${esc(it.zhTitle || it.title)}（新窗口打开原文）"></a>
        ${hasImg ? `
          <div class="pin-media">
            <img src="${esc(it.image)}" ${it.fallbackImage ? `data-fallback="${esc(it.fallbackImage)}"` : ''} alt="" loading="lazy" referrerpolicy="no-referrer">
            ${statLabel ? `<span class="pin-stat num">${esc(statLabel)}</span>` : ''}
          </div>
          ${posterBlock('fallback-poster')}
        ` : posterBlock('')}
        <div class="pin-caption">
          <div class="pin-meta">
            <span>${esc(it.sourceName)} · ${esc(it.domain)}</span>
            <span class="pin-meta-right">${livePref.reason ? `<span class="pref-match-tag">✨ ${esc(livePref.reason)}</span>` : ''}${read ? `<span class="read-tag">已看</span>` : ''}${badge}<span>${esc(it.emotion || '')}</span></span>
          </div>
          ${hasImg ? `<h3 class="pin-title">${esc(it.zhTitle || it.title)}<span class="jump-arrow">↗</span></h3>` : ''}
          ${vTitle ? `<div class="pin-vtitle">${esc(vTitle)}</div>` : ''}
          ${it.insight ? `<p class="pin-insight">${esc(it.insight)}</p>` : ''}
          ${it.angle ? `<div class="pin-angle">${esc(it.angle)}</div>` : ''}
          ${extraMentions}
          <div class="pin-foot">
            ${renderInterestGroup(it.cacheKey)}
            <div class="pin-util-btns">
              <button class="mini-act-btn" type="button" data-copy="${esc(it.cacheKey)}" title="复制立项线索">复制</button>
              <button class="mini-act-btn" type="button" data-open="${esc(it.cacheKey)}" title="放大图片与查看趋势线">详情</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderRowFirstMasonry(items, profile) {
    const colCount = Math.min(currentColumnCount(), Math.max(1, items.length));
    const cols = Array.from({ length: colCount }, () => []);
    items.forEach((it, idx) => cols[idx % colCount].push(renderPin(it, profile)));
    return `
      <section class="masonry">
        ${cols.map(colHtml => `<div class="masonry-col">${colHtml.join('')}</div>`).join('')}
      </section>
    `;
  }

  function renderTasteStrip(profile) {
    if (!profile || !profile.hasSignals) return '';
    const upDoms = profile.boostedDomains.map(d => `<span class="taste-chip up">↑ ${esc(d.name)}</span>`).join('');
    const upTraits = profile.boostedTraits.slice(0, 3).map(t => `<span class="taste-chip trait">✦ ${esc(t.name)}</span>`).join('');
    const downTags = [...profile.mutedDomains.map(d => d.name), ...profile.mutedTraits.slice(0, 2).map(t => t.name)]
      .slice(0, 2)
      .map(name => `<span class="taste-chip down">↓ ${esc(name)}</span>`)
      .join('');
    const noteTag = profile.customNote ? `<span class="taste-chip trait">叮嘱：${esc(profile.customNote.slice(0, 22))}${profile.customNote.length > 22 ? '…' : ''}</span>` : '';
    const summaryChips = [upDoms, upTraits, downTags, noteTag].filter(Boolean).join('');
    return `
      <div class="taste-strip">
        <div class="taste-strip-tags">
          <span>🎯 <strong>AI 口味调优生效中</strong>（已累计 <span class="num">${profile.counts.total}</span> 条反馈）</span>
          ${summaryChips || '<span style="color:var(--ink-3)">继续点选 👍 / ✓ / ✕，领域与特点倾向会越来越准</span>'}
        </div>
        <button class="icon-btn" type="button" data-open-prefs="1" style="padding:3px 10px;font-size:11.5px">查看与微调画像</button>
      </div>
    `;
  }

  function renderFilterControls(poolItems, profile) {
    const mode = effectiveSortMode(profile);
    const newCnt = poolItems.filter(it => it.trend?.isNew).length;
    const dislikedCnt = allUniqueItems().filter(it => isHiddenDisliked(it.cacheKey)).length;
    return `
      <div class="filter-controls">
        ${profile?.hasSignals ? `<button class="icon-btn ${mode === 'personal' ? 'active' : ''}" type="button" data-sort="personal">✨ 按我口味</button>` : ''}
        <button class="icon-btn ${mode === 'score' ? 'active' : ''}" type="button" data-sort="score">综合高分</button>
        <button class="icon-btn ${mode === 'trend' ? 'active' : ''}" type="button" data-sort="trend">🔥 热度与共振优先</button>
        ${newCnt > 0 || state.onlyNew ? `<button class="icon-btn ${state.onlyNew ? 'active' : ''}" type="button" data-toggle-new="1">🆕 只看新上榜 <span class="num">${newCnt}</span></button>` : ''}
        ${dislikedCnt > 0 ? `<button class="icon-btn ${state.showDisliked ? 'active' : ''}" type="button" data-toggle-disliked="1">${state.showDisliked ? '隐藏不感兴趣' : `不感兴趣 ${dislikedCnt}`}</button>` : ''}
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

  function renderGalleryView(profile) {
    const d = state.latest;
    const isUnfiltered = state.domain === 'all' && state.sourceFilter === 'all' && !state.onlyNew && !state.query.trim();
    const all = allUniqueItems();
    const mode = effectiveSortMode(profile);

    let heroItems = [];
    const usedKeys = new Set();
    let heroPool = (d.hero || []).filter(h => state.showDisliked || !isHiddenDisliked(h.cacheKey));
    if (mode === 'personal' && profile?.hasSignals && isUnfiltered) {
      // 若原首屏某张被标不感兴趣导致不足 3 张，自动用当前按口味最高分的有图条目补齐首屏
      if (heroPool.length < 3) {
        const extras = sortItems(all.filter(x => x.image && !isHiddenDisliked(x.cacheKey) && !heroPool.some(h => h.cacheKey === x.cacheKey)), profile);
        heroPool = [...heroPool, ...extras].slice(0, 3);
      }
      heroPool.sort((a, b) => evaluateLivePreference(b, profile).effectiveScore - evaluateLivePreference(a, profile).effectiveScore);
    }
    if (isUnfiltered && heroPool.length >= 3) {
      heroItems = heroPool.slice(0, 3);
      for (const h of heroItems) usedKeys.add(h.cacheKey);
    }

    const poolWithoutHero = all.filter(it => !usedKeys.has(it.cacheKey));
    const filteredRest = poolWithoutHero.filter(it => matchesFilter(it));
    const sortedRest = sortItems(filteredRest, profile);
    state.visibleList = [...heroItems, ...sortedRest];

    const heroHtml = heroItems.length === 3 ? `
      <section class="hero-spread" aria-label="今日跨频道封面头条">
        ${renderHeroPlate(heroItems[0], true, profile)}
        <div class="hero-side">
          ${renderHeroPlate(heroItems[1], false, profile)}
          ${renderHeroPlate(heroItems[2], false, profile)}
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
      ${renderTasteStrip(profile)}
      <div class="gallery-bar">
        <div class="gallery-head-row">
          <h2 class="gallery-title">${isUnfiltered ? '热点与视觉灵感流' : '筛选结果'} · <span class="num">${sortedRest.length}</span> 件</h2>
          ${renderFilterControls(poolWithoutHero.filter(it => state.showDisliked || !isHiddenDisliked(it.cacheKey)), profile)}
        </div>
        ${renderSourcePills(state.sourceFilter === 'all' ? pillBase : poolWithoutHero.filter(it => (state.showDisliked || !isHiddenDisliked(it.cacheKey)) && (state.domain === 'all' || it.domain === state.domain)))}
      </div>
      ${sortedRest.length
        ? renderRowFirstMasonry(sortedRest, profile)
        : `<div class="empty-state">当前筛选条件下暂无匹配的灵感卡片，可取消「只看新上榜」或切换领域查看全部。</div>`}
    `;
  }

  function renderChannelView(channel, heading, profile) {
    const raw = allUniqueItems().filter(it => it.channel === channel);
    const items = sortItems(raw.filter(it => matchesFilter(it)), profile);
    state.visibleList = items;
    return `
      ${renderTasteStrip(profile)}
      <div class="gallery-bar">
        <div class="gallery-head-row">
          <h2 class="gallery-title">${esc(heading)} · <span class="num">${items.length}</span> 件</h2>
          ${renderFilterControls(raw.filter(it => state.showDisliked || !isHiddenDisliked(it.cacheKey)), profile)}
        </div>
        ${renderSourcePills(raw.filter(it => state.showDisliked || !isHiddenDisliked(it.cacheKey)))}
      </div>
      ${items.length
        ? renderRowFirstMasonry(items, profile)
        : `<div class="empty-state">当前条件下暂无匹配的条目。</div>`}
    `;
  }

  function renderCalendarView(profile) {
    state.visibleList = [];
    const cal = liveCalendarItems().filter(c => state.domain === 'all' || c.domain === state.domain);
    const allVotes = profile.activeEntries;
    const positiveVotes = allVotes.filter(v => v.level === 'love' || v.level === 'like');
    const loveVotes = allVotes.filter(v => v.level === 'love');
    const likeVotes = allVotes.filter(v => v.level === 'like');
    const dislikeVotes = allVotes.filter(v => v.level === 'dislike');

    let shownVotes = positiveVotes;
    if (state.savedFilter === 'love') shownVotes = loveVotes;
    else if (state.savedFilter === 'like') shownVotes = likeVotes;
    else if (state.savedFilter === 'dislike') shownVotes = dislikeVotes;

    return `
      <div class="split-grid">
        <section class="list-col">
          <h2>
            <span>我的感兴趣选题库</span>
            ${positiveVotes.length ? `<button class="icon-btn" id="btn-export-favs" type="button">复制已选 ${positiveVotes.length} 条</button>` : ''}
          </h2>
          <div class="src-pills" style="margin-bottom:12px">
            <button class="src-pill ${state.savedFilter === 'positive' ? 'active' : ''}" type="button" data-saved-filter="positive">全部感兴趣 ${positiveVotes.length}</button>
            <button class="src-pill ${state.savedFilter === 'love' ? 'active' : ''}" type="button" data-saved-filter="love">很感兴趣 ${loveVotes.length}</button>
            <button class="src-pill ${state.savedFilter === 'like' ? 'active' : ''}" type="button" data-saved-filter="like">感兴趣 ${likeVotes.length}</button>
            <button class="src-pill ${state.savedFilter === 'dislike' ? 'active' : ''}" type="button" data-saved-filter="dislike">不感兴趣 ${dislikeVotes.length}</button>
          </div>
          ${shownVotes.length ? shownVotes.map(f => {
            const dateStr = f.ratedAt ? new Date(f.ratedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
            return `
              <div class="fav-card">
                <div class="fav-top">
                  ${f.image ? `<img class="fav-mini-img" src="${esc(f.image)}" alt="" referrerpolicy="no-referrer">` : ''}
                  <div style="min-width:0;flex:1">
                    <div style="font-size:11px;color:var(--ink-3)">${esc(f.sourceName || '')} · ${esc(f.domain || '')}${dateStr ? ` · 标于 ${esc(dateStr)}` : ''}</div>
                    <a href="${esc(normalizeReadUrl(f.url))}" target="_blank" rel="noopener noreferrer" style="font-weight:650;font-size:15px;display:block;margin-top:2px">${esc(f.zhTitle)} ↗</a>
                    ${f.videoTitle ? `<div style="font-size:12px;color:var(--warm);font-weight:600;margin-top:2px">🎬 备选片名：《${esc(f.videoTitle.replace(/^[《「]|[》」]$/g, ''))}》</div>` : ''}
                    ${f.insight ? `<div style="font-size:12.5px;color:var(--ink-2);margin-top:4px">${esc(f.insight)}</div>` : ''}
                  </div>
                </div>
                ${f.level !== 'dislike' ? `<textarea class="fav-note" placeholder="随手记一句你的拍法、大白话钩子或结尾落点…" data-note="${esc(f.cacheKey)}">${esc(f.note || '')}</textarea>` : ''}
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-top:9px">
                  ${renderInterestGroup(f.cacheKey)}
                  <div style="display:flex;gap:6px">
                    ${f.level !== 'dislike' ? `<button class="icon-btn" type="button" data-copy-fav="${esc(f.cacheKey)}">复制开拍</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('') : `<div class="empty-state">在任意热点卡片下方点选「很感兴趣（点赞）」或「感兴趣（对勾）」，即可收入这里并自动训练 AI 后续推送口味。</div>`}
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
    const imgUrl = it.fullImage || it.image || '';
    const hasImg = Boolean(imgUrl);
    shell.className = `lb-shell ${hasImg ? '' : 'no-img'}`;

    const mentionsHtml = Array.isArray(it.mentions) && it.mentions.length ? `
      <div>
        <div class="lb-block-label">全网共振与关联出处</div>
        <div class="lb-mentions">
          ${it.mentions.map(m => `<a class="lb-m-link" href="${esc(normalizeReadUrl(m.url))}" target="_blank" rel="noopener noreferrer">${esc(m.sourceName)}${m.rank ? ` #${m.rank}` : ''}${m.heatText ? ` · ${esc(m.heatText)}` : ''} ↗</a>`).join('')}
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
        <div>
          <div class="lb-block-label">你的感兴趣程度（AI 据此调整后续领域与切口特点）</div>
          ${renderLightboxVoteGroup(it.cacheKey)}
        </div>
        <div class="lb-actions">
          <button class="btn-primary" type="button" data-copy="${esc(it.cacheKey)}">复制立项线索</button>
          <a class="btn-outline" href="${esc(bestOriginalUrl(it))}" target="_blank" rel="noopener noreferrer">打开原出处 ↗</a>
        </div>
      </div>
    `;
    lb.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
  }

  function renderPrefsModal() {
    const body = $('prefs-modal-body');
    if (!body) return;
    const profile = buildPreferenceProfile();
    const hasCloudOrLocalTrigger = state.syncMode === 'local-server' || state.syncMode === 'github-api' || Boolean(state.resolvedGhToken);
    const savedManualPat = (() => { try { return localStorage.getItem(GH_PAT_KEY) || ''; } catch { return ''; } })();
    const cloudApplied = state.latest?.preferenceSummary;

    body.innerHTML = `
      <div class="pref-stat-row num">
        <div class="pref-stat-box">
          <span style="display:inline-flex;align-items:center;gap:5px;color:var(--warm);font-weight:600">${VOTE_ICONS.love} 很感兴趣</span>
          <strong style="font-size:16px">${profile.counts.love}</strong>
        </div>
        <div class="pref-stat-box">
          <span style="display:inline-flex;align-items:center;gap:5px;color:var(--accent);font-weight:600">${VOTE_ICONS.like} 感兴趣</span>
          <strong style="font-size:16px">${profile.counts.like}</strong>
        </div>
        <div class="pref-stat-box">
          <span style="display:inline-flex;align-items:center;gap:5px;color:var(--coral);font-weight:600">${VOTE_ICONS.dislike} 不感兴趣</span>
          <strong style="font-size:16px">${profile.counts.dislike}</strong>
        </div>
      </div>

      <div class="pref-sec">
        <div class="pref-sec-title">
          <span>AI 自动归纳的领域与特点倾向（保留 ~20% 跨界新鲜度防茧房）</span>
        </div>
        ${profile.boostedDomains.length || profile.boostedTraits.length || profile.mutedDomains.length || profile.mutedTraits.length ? `
          <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px">
            ${profile.boostedDomains.length ? `<div><span style="color:var(--ink-3)">重点加码领域：</span>${profile.boostedDomains.map(d => `<span class="taste-chip up" style="margin-right:5px">↑ ${esc(d.name)}</span>`).join('')}</div>` : ''}
            ${profile.boostedTraits.length ? `<div><span style="color:var(--ink-3)">偏爱内容特点：</span>${profile.boostedTraits.map(t => `<span class="taste-chip trait" style="margin-right:5px">✦ ${esc(t.name)}</span>`).join('')}</div>` : ''}
            ${(profile.mutedDomains.length || profile.mutedTraits.length) ? `<div><span style="color:var(--ink-3)">主动降权避雷：</span>${[...profile.mutedDomains.map(d => d.name), ...profile.mutedTraits.map(t => t.name)].map(n => `<span class="taste-chip down" style="margin-right:5px">↓ ${esc(n)}</span>`).join('')}</div>` : ''}
          </div>
        ` : `<div style="font-size:12.5px;color:var(--ink-3);line-height:1.6">多点几张卡片的点赞 / 对勾 / 叉叉（通常 2～3 条起），这里就会自动浮现你偏爱的领域、桌面切口武器与情绪特点。</div>`}
      </div>

      <div class="pref-sec">
        <div class="pref-sec-title">
          <label for="pref-custom-note-input">给选题 AI 的一句话补充偏好（直接注入 DeepSeek 精选系统提示词）</label>
        </div>
        <textarea id="pref-custom-note-input" class="pref-note-input" placeholder="例如：最近重点推中国历史制度拆解、打工人嘴替和 AI 新玩法，少推纯静态装置艺术与欧美地方琐事…">${esc(state.prefs.customNote || '')}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:6px">
          <button class="icon-btn" id="btn-save-custom-note" type="button">保存补充偏好</button>
        </div>
      </div>

      <div class="pref-sec">
        <div class="pref-sec-title">
          <span>AI 推送联动与云端同步状态</span>
          <span style="font-weight:400;color:var(--accent)">${esc(state.syncBusy ? '正在同步…' : state.syncStatusText)}</span>
        </div>
        <div class="pref-sync-box">
          <div>• <strong>实时生效：</strong>你在画廊点选的每一票都会立即重排当前页面的「✨ 按我口味」顺序并折叠不感兴趣项。</div>
          <div>• <strong>下轮生成生效：</strong>每日三轮采集与 DeepSeek 精选会自动读取你的口味画像，从源头倾斜候选名额、打分并调整切口写法。${cloudApplied?.active ? `（当前数据包已应用 <span class="num">${cloudApplied.totalVotes}</span> 条历史偏好）` : ''}</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
            ${hasCloudOrLocalTrigger ? `<button class="btn-primary" id="btn-resync-ai" type="button" ${state.resyncBusy ? 'disabled' : ''} style="padding:6px 14px;font-size:12px">${state.resyncBusy ? '正在触发 AI 重刷…' : '⚡ 立即让 AI 按最新口味重刷推送'}</button>` : ''}
            <button class="icon-btn" id="btn-export-prefs" type="button">导出偏好备份</button>
            ${profile.counts.total > 0 || profile.customNote ? `<button class="icon-btn" id="btn-reset-prefs" type="button" style="color:var(--coral)">清空重置口味</button>` : ''}
          </div>
          <details style="margin-top:10px">
            <summary style="cursor:pointer;color:var(--ink-3)">线上网页 / 手机直连 GitHub 云端同步配置（可选）</summary>
            <div style="margin-top:8px;display:flex;gap:6px">
              <input id="gh-sync-pat-input" type="password" value="${esc(savedManualPat)}" placeholder="粘贴仅限本仓库 Contents+Actions 权限的 Fine-grained Token" style="flex:1;padding:5px 9px;border-radius:8px;border:1px solid var(--line-strong);background:var(--bg-card);font-size:12px">
              <button class="icon-btn" id="btn-save-gh-pat" type="button">绑定云同步</button>
            </div>
            <div style="font-size:11px;color:var(--ink-3);margin-top:5px">提示：在电脑项目目录运行 <code>npm run radar:bind-sync</code> 也可用你的画廊专属口令加密绑定，手机解锁画廊后自动免配同步。</div>
          </details>
        </div>
      </div>
    `;

    const saveNoteBtn = $('btn-save-custom-note');
    if (saveNoteBtn) {
      saveNoteBtn.onclick = () => {
        const val = ($('pref-custom-note-input')?.value || '').trim();
        state.prefs.customNote = val;
        state.prefs.customNoteUpdatedAt = Date.now();
        savePrefsLocal();
        scheduleSyncPreferences();
        render();
        renderPrefsModal();
        showToast(val ? '已保存给 AI 的补充偏好并同步' : '已清空补充偏好');
      };
    }

    const resyncBtn = $('btn-resync-ai');
    if (resyncBtn) resyncBtn.onclick = () => triggerAiResyncNow();

    const exportBtn = $('btn-export-prefs');
    if (exportBtn) {
      exportBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(state.prefs, null, 2));
          showToast('已复制完整口味画像 JSON 到剪贴板');
        } catch { showToast('复制失败'); }
      };
    }

    const resetBtn = $('btn-reset-prefs');
    if (resetBtn) {
      resetBtn.onclick = () => {
        const now = Date.now();
        for (const k of Object.keys(state.prefs.votes)) {
          state.prefs.votes[k] = { ...state.prefs.votes[k], level: 'none', ratedAt: now };
        }
        state.prefs.customNote = '';
        state.prefs.customNoteUpdatedAt = now;
        savePrefsLocal();
        scheduleSyncPreferences();
        render();
        renderPrefsModal();
        showToast('已重置 AI 口味画像');
      };
    }

    const savePatBtn = $('btn-save-gh-pat');
    if (savePatBtn) {
      savePatBtn.onclick = async () => {
        const pat = ($('gh-sync-pat-input')?.value || '').trim();
        try {
          if (pat) localStorage.setItem(GH_PAT_KEY, pat);
          else localStorage.removeItem(GH_PAT_KEY);
        } catch {}
        state.resolvedGhToken = pat;
        if (pat) {
          const ok = await pushPreferencesToRemote();
          showToast(ok ? '☁️ 云端偏好直连同步绑定成功！' : 'Token 校验或推送未通过，请检查仓库 Contents 读写权限');
        } else {
          state.syncMode = 'local-browser';
          state.syncStatusText = '保存在当前浏览器';
          showToast('已移除手动配置的云端 Token');
        }
        renderPrefsModal();
      };
    }
  }

  function renderModal() {
    if (!state.latest) return;
    const d = state.latest;
    const l = d.llm || {};
    const ps = d.preferenceSummary;
    const estCny = (((l.promptTokens || 0) * 2 + (l.completionTokens || 0) * 3) / 1e6).toFixed(4);
    $('modal-llm-info').innerHTML = `
      <strong>精选模型：</strong>${esc(l.model || '未启用')} · 高清配图率 <strong class="num">${d.stats.imageCoverage || 0}%</strong>（${d.stats.withImageCount}/${d.stats.curatedCount} 条） · 今日新上榜 <strong class="num">${d.stats.newCount || 0}</strong> 条<br>
      <strong>增量省费：</strong>缓存命中 <strong class="num">${l.cachedHits || 0}</strong> 条 · 本轮新提炼 <strong class="num">${l.newlyProcessed || 0}</strong> 条（约 <strong class="num">¥${estCny}</strong>）${ps?.active ? ` · <strong>AI口味画像已介入</strong>（${ps.totalVotes} 票）` : ''} ·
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
    const profile = buildPreferenceProfile();
    const posCount = profile.counts.love + profile.counts.like;
    const newSuffix = d.stats.newCount ? ` · 新 ${d.stats.newCount}` : '';
    $('status-time').textContent = `${d.updatedAtBJ.slice(5)} · ${d.stats.curatedCount} 件${newSuffix}`;
    $('cnt-wonder').textContent = d.wonders?.length || 0;
    $('cnt-video').textContent = d.videos?.length || 0;
    $('cnt-wave').textContent = d.waves?.length || 0;
    $('cnt-fav').textContent = posCount ? `${posCount}` : '';
    if ($('cnt-prefs')) $('cnt-prefs').textContent = profile.counts.total ? `· ${profile.counts.total}` : '';
    if ($('btn-prefs')) $('btn-prefs').classList.toggle('active', profile.hasSignals);

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === state.view));
    $('search-clear').classList.toggle('show', state.query.length > 0);

    const domains = ['all', ...(d.domains || [])];
    $('domain-bar').innerHTML = domains.map(dom =>
      `<button class="dom-btn ${state.domain === dom ? 'active' : ''}" data-dom="${esc(dom)}" type="button">${esc(dom === 'all' ? '全部领域' : dom)}</button>`
    ).join('');

    let html = '';
    if (state.view === 'gallery') html = renderGalleryView(profile);
    else if (state.view === 'wave') html = renderChannelView('wave', '全网去噪可借势热浪与 AI 行业风向', profile);
    else if (state.view === 'video') html = renderChannelView('video', '国内外视觉科普、B站双榜与 AI 创意案例', profile);
    else if (state.view === 'wonder') html = renderChannelView('wonder', '全球奇观、公版真迹与数据视觉', profile);
    else html = renderCalendarView(profile);
    $('main-content').innerHTML = html;

    if (state.lightboxIdx >= 0) renderLightbox();
  }

  function setVote(key, targetLevel) {
    const cur = getVoteLevel(key);
    const nextLevel = cur === targetLevel ? 'none' : targetLevel;
    const it = allUniqueItems().find(x => x.cacheKey === key) || state.prefs.votes[key] || { cacheKey: key };
    const prevEntry = state.prefs.votes[key] || {};

    state.prefs.votes[key] = {
      cacheKey: key,
      level: nextLevel,
      ratedAt: Date.now(),
      zhTitle: it.zhTitle || it.title || prevEntry.zhTitle || '',
      videoTitle: it.videoTitle || prevEntry.videoTitle || '',
      domain: it.domain || prevEntry.domain || '',
      channel: it.channel || prevEntry.channel || '',
      sourceId: it.sourceId || prevEntry.sourceId || '',
      sourceName: it.sourceName || prevEntry.sourceName || '',
      emotion: it.emotion || prevEntry.emotion || '',
      traits: Array.isArray(it.traits) && it.traits.length ? it.traits : detectItemTraits(it),
      insight: it.insight || prevEntry.insight || '',
      angle: it.angle || prevEntry.angle || '',
      image: it.image || prevEntry.image || '',
      url: it.url || prevEntry.url || '',
      note: prevEntry.note || '',
    };

    if (nextLevel !== 'dislike' && state.legacyDoneKeys.has(key)) {
      state.legacyDoneKeys.delete(key);
      try { localStorage.setItem(DONE_KEY, JSON.stringify([...state.legacyDoneKeys])); } catch {}
    }

    savePrefsLocal();
    scheduleSyncPreferences();

    if (nextLevel === 'dislike' && state.lightboxIdx >= 0 && !state.showDisliked) {
      state.lightboxIdx = -1;
    }

    render();

    if (nextLevel === 'love') {
      showToast('👍 已标「很感兴趣」（已存入选题库，AI 将重点多推同类领域与特点）');
    } else if (nextLevel === 'like') {
      showToast('✓ 已标「感兴趣」（AI 将适度增加此类题材权重）');
    } else if (nextLevel === 'dislike') {
      showToast('✕ 已标「不感兴趣」（已折叠隐藏，后续 AI 将减少此类推送）');
    } else {
      showToast('已取消该条感兴趣标记');
    }
  }

  async function copyItem(key) {
    const voteEntry = state.prefs.votes?.[key];
    const it = allUniqueItems().find(x => x.cacheKey === key) || voteEntry;
    if (!it) return;
    try {
      await navigator.clipboard.writeText(formatCopyPack(it, voteEntry?.note || ''));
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
      if (!isManual) hydrateRemotePreferences();
      if (isManual) showToast(prevTs === next.updatedAt ? `已是最新画廊（${next.updatedAtBJ}）` : `已更新画廊（${next.updatedAtBJ}）`);
    } catch (err) {
      if (!state.latest) $('main-content').innerHTML = `<div class="empty-state">加载画廊失败（${esc(err.message)}）</div>`;
      else if (isManual) showToast('刷新失败');
    } finally { if (isManual && btn) btn.disabled = false; }
  }

  // 全局捕获图片加载失败：优先无缝切 16:9 备用图，仍失败则优雅切换为排版海报卡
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

  function openPrefsModal() {
    if (!$('prefs-modal')) return;
    renderPrefsModal();
    $('prefs-modal').classList.add('open');
  }

  $('main-content').addEventListener('click', async e => {
    const voteBtn = e.target.closest('[data-vote]');
    if (voteBtn) {
      e.preventDefault();
      e.stopPropagation();
      setVote(voteBtn.dataset.vote, voteBtn.dataset.voteLevel);
      return;
    }
    const openPrefsBtn = e.target.closest('[data-open-prefs]');
    if (openPrefsBtn) {
      e.preventDefault();
      openPrefsModal();
      return;
    }
    const savedFilterBtn = e.target.closest('[data-saved-filter]');
    if (savedFilterBtn) {
      state.savedFilter = savedFilterBtn.dataset.savedFilter;
      render();
      return;
    }
    const copyBtn = e.target.closest('[data-copy], [data-copy-fav]');
    if (copyBtn) { e.preventDefault(); e.stopPropagation(); await copyItem(copyBtn.dataset.copy || copyBtn.dataset.copyFav); return; }
    const copyCalBtn = e.target.closest('[data-copy-cal]');
    if (copyCalBtn) { e.stopPropagation(); await copyCalendarNode(copyCalBtn.dataset.copyCal); return; }
    if (e.target.id === 'btn-export-favs') {
      const pos = buildPreferenceProfile().activeEntries.filter(v => v.level === 'love' || v.level === 'like');
      const txt = pos.map((f, i) => `${i + 1}. [${VOTE_LABELS[f.level]}] ${formatCopyPack(f, f.note)}`).join('\n\n---\n\n');
      try { await navigator.clipboard.writeText(txt); showToast(`已复制 ${pos.length} 条感兴趣选题`); } catch {}
      return;
    }
    const sortBtn = e.target.closest('[data-sort]');
    if (sortBtn) { state.sortMode = sortBtn.dataset.sort; render(); return; }
    const newBtn = e.target.closest('[data-toggle-new]');
    if (newBtn) { state.onlyNew = !state.onlyNew; render(); return; }
    const toggleDislikedBtn = e.target.closest('[data-toggle-disliked]');
    if (toggleDislikedBtn) { state.showDisliked = !state.showDisliked; render(); return; }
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
    const entry = state.prefs.votes?.[ta.dataset.note];
    if (entry) {
      entry.note = ta.value;
      entry.ratedAt = Date.now();
      savePrefsLocal();
      scheduleSyncPreferences();
    }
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
    const voteBtn = e.target.closest('[data-vote]');
    if (voteBtn) { setVote(voteBtn.dataset.vote, voteBtn.dataset.voteLevel); return; }
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) { await copyItem(copyBtn.dataset.copy); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $('info-modal').classList.remove('open');
      if ($('prefs-modal')) $('prefs-modal').classList.remove('open');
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

  if ($('btn-prefs')) $('btn-prefs').addEventListener('click', openPrefsModal);
  if ($('prefs-close')) $('prefs-close').addEventListener('click', () => $('prefs-modal')?.classList.remove('open'));
  if ($('prefs-modal')) $('prefs-modal').addEventListener('click', e => { if (e.target === $('prefs-modal')) $('prefs-modal').classList.remove('open'); });

  // 仅在密码门禁解锁后拉取并渲染数据（无门禁的单元测试环境直接加载）
  const gateEl = $('ailinkstart-gate');
  if (gateEl && gateEl.style.display === 'flex' && !(typeof window !== 'undefined' && window.__RADAR_AUTH_READY)) {
    window.addEventListener('radar:unlocked', () => loadData(false), { once: true });
  } else {
    loadData(false);
  }
})();
