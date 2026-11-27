// 破甲 · Purge 的寄生路由舞台：复刻 Magpie 原生 3 列路由画布，提供可分裂/合并的 Purge 胶囊、
// 吃豆人吞噬包裹（支持左侧 Agent / 中央 Magpie 总路由 / 右侧具体供应商模型行）、4 套皮肤（默认奶小蛙）、
// 右键历史 Agent 预注入菜单，并与后端 options.routing / usage:day / providers:list / catalog.topology 联动。
;(() => {
  'use strict'

  const SVG_NS = 'http://www.w3.org/2000/svg'
  const DRAG_THRESHOLD = 5
  const MERGE_ATTRACT_DIST = 110
  const MERGE_LOCK_DIST = 72
  const PACMAN_LOCK_GAP = 78
  const PEEL_THRESHOLD = 20
  const MAX_CAPSULES = 8

  const BASELINE_AGENTS = [
    {
      id: 'claude',
      aliases: ['claude-code', 'claude'],
      name: 'Claude Code',
      route: 'group/deepseek',
      color: '#ea8c55',
      lastSeen: '历史会话',
      defaultOnStage: true,
      iconSvg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="5" y="7" width="14" height="10" rx="2.5" fill="#e67e45"/>
        <rect x="3" y="10" width="2" height="5" rx="1" fill="#e67e45"/>
        <rect x="19" y="10" width="2" height="5" rx="1" fill="#e67e45"/>
        <rect x="7.5" y="17" width="2.2" height="3" rx="0.8" fill="#e67e45"/>
        <rect x="14.3" y="17" width="2.2" height="3" rx="0.8" fill="#e67e45"/>
        <rect x="8.2" y="10" width="2.2" height="2.6" rx="0.6" fill="#211612"/>
        <rect x="13.6" y="10" width="2.2" height="2.6" rx="0.6" fill="#211612"/>
      </svg>`,
    },
    {
      id: 'codex',
      aliases: ['openai-codex', 'codex-cli'],
      name: 'Codex',
      route: 'group/deepseek',
      color: '#34d399',
      lastSeen: '历史会话',
      defaultOnStage: false,
      iconSvg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="4" width="18" height="16" rx="4" fill="#10b981" fill-opacity="0.22" stroke="#34d399" stroke-width="1.8"/>
        <polyline points="8 9 11.5 12 8 15" stroke="#6ee7b7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="13" y1="15" x2="17" y2="15" stroke="#6ee7b7" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    },
    {
      id: 'opencode',
      aliases: ['open-code'],
      name: 'OpenCode',
      route: 'group/deepseek',
      color: '#60a5fa',
      lastSeen: '历史会话',
      defaultOnStage: false,
      iconSvg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="8.5" stroke="#60a5fa" stroke-width="1.8" fill="#3b82f6" fill-opacity="0.18"/>
        <path d="M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5" stroke="#bfdbfe" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    },
    {
      id: 'cursor',
      aliases: [],
      name: 'Cursor',
      route: 'group/claude-code',
      color: '#a78bfa',
      lastSeen: '历史会话',
      defaultOnStage: false,
      iconSvg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <polygon points="12 3 20 8 20 16 12 21 4 16 4 8" fill="#8b5cf6" fill-opacity="0.22" stroke="#a78bfa" stroke-width="1.8"/>
        <polygon points="10.5 8 16.5 13 12.2 13.8 10.5 17.5" fill="#ede9fe"/>
      </svg>`,
    },
    {
      id: 'cline',
      aliases: [],
      name: 'Cline',
      route: 'deepseek-v4.1-flash',
      color: '#fbbf24',
      lastSeen: '历史会话',
      defaultOnStage: false,
      iconSvg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect x="4" y="6" width="16" height="12" rx="5" fill="#f59e0b" fill-opacity="0.20" stroke="#fbbf24" stroke-width="1.8"/>
        <circle cx="9.5" cy="12" r="1.4" fill="#fde68a"/>
        <circle cx="14.5" cy="12" r="1.4" fill="#fde68a"/>
      </svg>`,
    },
  ]

  const DEMO_PROVIDERS = [
    {
      id: 'codearts',
      providerId: 'codearts',
      providerName: 'CodeArts',
      groupId: 'deepseek',
      preset: 'codearts',
      traceId: 'codearts/deepseek-v4.1-flash-1017',
      maskedWho: 'user_4a8c…',
      plan: 'CodeArts · 体验...',
      model: 'deepseek-v4.1-flash-1017',
      rightText: '6.74 / 600 积分 · 已用 1% · 32 小时后重置',
      percent: 1.4,
      exhausted: false,
      details: [
        ['总积分 6.74 / 600 积分 · 已用 1.1% · 32 小时后重置', '基础积分包 0 / 500 积分 · 已用 0% · 32 小时后重置'],
        ['赠送积分包 6.74 / 100 积分 · 已用 6.7%'],
      ],
    },
    {
      id: 'meoo',
      providerId: 'meoo',
      providerName: 'Meoo',
      groupId: 'deepseek',
      preset: 'meoo',
      traceId: 'meoo/deepseek-v4.1-flash-1017',
      maskedWho: 'meoo_09f2…',
      plan: '',
      model: 'deepseek-v4.1-flash-1017',
      rightText: '剩余 0 积分',
      percent: 0,
      exhausted: true,
      details: [],
    },
    {
      id: 'workbuddy',
      providerId: 'workbuddy',
      providerName: 'WorkBuddy',
      groupId: 'deepseek',
      preset: 'workbuddy',
      traceId: 'workbuddy/deepseek-v4.1-flash',
      maskedWho: 'wb_7e12…',
      plan: 'Free plan',
      model: 'deepseek-v4.1-flash',
      rightText: '36.21 / 3,600 积分 · 已用 1% · 4 天后重置',
      percent: 1.5,
      exhausted: false,
      details: [
        ['积分 0 / 500 积分 · 已用 0% · 4 天后重置', '额外积分 38.25 / 3,100 积分 · 已用 1.2%'],
        ['deepseek-v4.1-flash token（估算） 3,859,557 / 200,000,000'],
      ],
    },
    {
      id: 'trae',
      providerId: 'trae-cn',
      providerName: 'Trae-cn',
      groupId: 'deepseek',
      preset: 'trae',
      traceId: 'trae-cn/deepseek-v4.1-flash-max',
      maskedWho: 'trae_881a…',
      plan: 'Credits',
      model: 'deepseek-v4.1-flash-max',
      rightText: '回答了这个请求 · 13 小时后重置 · …',
      percent: 42.1,
      exhausted: false,
      details: [['积分 1,938.28 / 4,600 积分 · 已用 42.1% · 13 小时后重置']],
    },
    {
      id: 'raccoon',
      providerId: 'raccoon',
      providerName: '商汤小浣熊',
      groupId: 'deepseek',
      preset: 'raccoon',
      traceId: 'raccoon/sn-deepseek-v4.1-flash-1017',
      maskedWho: 'sense_3c01…',
      plan: '商汤小浣熊 · Fr...',
      model: 'sn-deepseek-v4.1-flash-1017',
      rightText: '暂时无法获取额度 — 悬停查看...',
      percent: 0,
      exhausted: false,
      details: [],
    },
    {
      id: 'loomy',
      providerId: 'loomy',
      providerName: 'Loomy',
      groupId: 'deepseek',
      preset: 'loomy',
      traceId: 'loomy/DeepSeek-V4.1-Flash',
      maskedWho: 'Loomy (讯飞)',
      plan: 'Loomy (讯...',
      model: 'DeepSeek-V4.1-Flash',
      rightText: '0 / 9,986 积分 · 已用 0% · 7 小时...',
      percent: 0.6,
      exhausted: false,
      details: [['积分合计 0 / 9,986 积分 · 每日赠送 4986 credits']],
    },
  ]

  const SKIN_PALETTES = {
    fish: {
      name: '奶小蛙',
      bodyFill: '#fee33e',
      bodyStroke: '#d9a404',
      aura: 'rgba(254, 227, 62, 0.24)',
      bridgeFill: '#facc15',
      pelletFill: '#fef08a',
      pelletStroke: '#ca8a04',
      ripple: '#fee33e',
      particle: '#fef08a',
      pktColor: '#fee33e',
      pktGlow: 'rgba(254, 227, 62, 0.88)',
      birdFill: '#fef08a',
      curtainFill: 'rgba(254, 227, 62, 0.16)',
      curtainStroke: '#fee33e',
      morphFillRgb: '254, 227, 62',
    },
    crimson: {
      name: '绯红',
      bodyFill: '#f4284e',
      bodyStroke: '#ff9eb2',
      aura: 'rgba(255, 59, 92, 0.20)',
      bridgeFill: '#f4284e',
      pelletFill: '#ffd1dc',
      pelletStroke: '#ff4d6d',
      ripple: '#ff4d6d',
      particle: '#ff859d',
      pktColor: '#ff3b5c',
      pktGlow: 'rgba(255, 59, 92, 0.88)',
      birdFill: '#ff8da3',
      curtainFill: 'rgba(244, 40, 78, 0.16)',
      curtainStroke: '#ff4d6d',
      morphFillRgb: '244, 40, 78',
    },
    classic: {
      name: '经典',
      bodyFill: '#ffda29',
      bodyStroke: '#d97706',
      aura: 'rgba(255, 218, 41, 0.22)',
      bridgeFill: '#f59e0b',
      pelletFill: '#fef3c7',
      pelletStroke: '#d97706',
      ripple: '#ffda29',
      particle: '#fde68a',
      pktColor: '#fbbf24',
      pktGlow: 'rgba(251, 191, 36, 0.88)',
      birdFill: '#fde68a',
      curtainFill: 'rgba(245, 158, 11, 0.16)',
      curtainStroke: '#fbbf24',
      morphFillRgb: '255, 218, 41',
    },
    cyber: {
      name: '赛博',
      bodyFill: '#22d3ee',
      bodyStroke: '#a5f3fc',
      aura: 'rgba(34, 211, 238, 0.22)',
      bridgeFill: '#06b6d4',
      pelletFill: '#cffafe',
      pelletStroke: '#22d3ee',
      ripple: '#22d3ee',
      particle: '#67e8f9',
      pktColor: '#22d3ee',
      pktGlow: 'rgba(34, 211, 238, 0.88)',
      birdFill: '#a5f3fc',
      curtainFill: 'rgba(34, 211, 238, 0.16)',
      curtainStroke: '#22d3ee',
      morphFillRgb: '34, 211, 238',
    },
  }

  function providerIconSvg(preset = '') {
    const k = String(preset || '').toLowerCase()
    if (k.includes('codearts') || k.includes('huawei')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path d="M12 18C9 14 6 12 4 13.5C5.5 16.5 8.5 18.5 12 18Z" fill="#ef4444"/>
        <path d="M12 18C15 14 18 12 20 13.5C18.5 16.5 15.5 18.5 12 18Z" fill="#ef4444"/>
        <path d="M12 17C10.8 10.5 11.2 6.5 12 6.5C12.8 6.5 13.2 10.5 12 17Z" fill="#dc2626"/>
      </svg>`
    }
    if (k.includes('meoo')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#2563eb"/>
        <path d="M7.5 16.5V7.8L12 13L16.5 7.8V16.5" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
    }
    if (k.includes('workbuddy')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#10b981"/>
        <path d="M7 9l4 6 6-7" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
    }
    if (k.includes('trae')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#334155"/>
        <circle cx="9.2" cy="11.5" r="1.4" fill="#cbd5e1"/>
        <circle cx="14.8" cy="11.5" r="1.4" fill="#cbd5e1"/>
      </svg>`
    }
    if (k.includes('raccoon') || k.includes('sense')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>
        <path d="M7 11c1.2-2.2 3.2-2.2 5 0 1.8-2.2 3.8-2.2 5 0-1 3-3 4-5 4s-4-1-5-4z" fill="#e2e8f0"/>
        <circle cx="9.6" cy="12" r="1.1" fill="#0f172a"/>
        <circle cx="14.4" cy="12" r="1.1" fill="#0f172a"/>
      </svg>`
    }
    if (k.includes('anthropic') || k.includes('claude')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="#ea8c55" fill-opacity="0.24" stroke="#ea8c55" stroke-width="1.5"/>
        <circle cx="12" cy="12" r="3.4" fill="#ea8c55"/>
      </svg>`
    }
    if (k.includes('openai') || k.includes('gpt')) {
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="8.5" stroke="#34d399" stroke-width="1.8" fill="#10b981" fill-opacity="0.16"/>
        <circle cx="12" cy="12" r="2.6" fill="#34d399"/>
      </svg>`
    }
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5" fill="none" stroke="#93c5fd" stroke-width="1.7"/>
      <polyline points="4 7.5 12 12 20 7.5" stroke="#93c5fd" stroke-width="1.5"/>
      <line x1="12" y1="12" x2="12" y2="21" stroke="#93c5fd" stroke-width="1.5"/>
    </svg>`
  }

  function genericAgentIcon(color = '#67c5ff') {
    return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <rect x="4" y="5" width="16" height="14" rx="4" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="1.8"/>
      <circle cx="9.5" cy="12" r="1.4" fill="${color}"/>
      <circle cx="14.5" cy="12" r="1.4" fill="${color}"/>
    </svg>`
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  const logic = () => globalThis.PurgeRoutingLogic
  const sameAgent = (a, b) => (logic()?.sameAgent ? logic().sameAgent(a, b) : String(a).toLowerCase() === String(b).toLowerCase())

  let hostApi = null
  let initialized = false

  const state = {
    skin: 'fish',
    accountsMasked: true,
    detailsExpanded: true,
    isLiveTopology: false,
    groups: [],
    activeGroupId: '',
    agents: [...BASELINE_AGENTS],
    providers: [],
    turnCount: 0,
    rerouteCount: 0,
    errorCount: 0,
    purgeCount: 0,
    pickedProviderKey: '',
    surfacedAgents: new Map(), // agentId -> { status: 'active' | 'standby', emerging?: boolean }
    hiddenAgents: new Set(),
    capsules: [], // { id, x, y, el }
    nextCapsuleSeq: 1,
    wrappedTargets: new Map(), // targetId -> { capsuleId, kind, shellEl, targetMeta }
    swallowingTargets: new Set(),
    wiresGeo: { srcHub: new Map(), hubProv: new Map() },
    logs: [],
    drag: null,
    lastCapTap: { id: null, time: 0, x: 0, y: 0 },
    lastShellTap: { targetId: null, time: 0 },
    demoToken: 0,
    demoRunning: false,
    hydrating: false,
    hydratedOnce: false,
    themeManual: false,
    selfSaving: false,
    lastRoutingSig: '',
  }

  let dom = {}

  function bindDom() {
    dom = {
      viewRouting: document.getElementById('view-routing'),
      rtPanel: document.getElementById('rt-panel'),
      rtStage: document.getElementById('rt-stage'),
      wiresSvg: document.getElementById('rt-wires'),
      flowsSvg: document.getElementById('rt-flows'),
      skySvg: document.getElementById('rt-sky'),
      fxSvg: document.getElementById('purge-fx-svg'),
      purgeLayer: document.getElementById('purge-layer'),
      srcsEl: document.getElementById('rt-srcs'),
      hubEl: document.getElementById('hub-magpie'),
      hubPill: document.getElementById('rt-hub-pill'),
      acctsEl: document.getElementById('rt-accts'),
      ctxMenu: document.getElementById('rt-ctx-menu'),
      groupSelect: document.getElementById('rt-group-select'),
      sourceLabel: document.getElementById('rt-source-label'),
      whatEl: document.getElementById('rt-what'),
      modeDescEl: document.getElementById('rt-mode-desc'),
      agentSelect: document.getElementById('rt-agent-select'),
      turnLineEl: document.getElementById('rt-turn-line'),
      cntPurgeWrap: document.getElementById('rt-cnt-purge-wrap'),
      cntPurgeEl: document.getElementById('rt-cnt-purge'),
      cntReqEl: document.getElementById('rt-cnt-req'),
      cntRerouteEl: document.getElementById('rt-cnt-reroute'),
      cntErrEl: document.getElementById('rt-cnt-err'),
      traceListEl: document.getElementById('rt-trace-list'),
      personaHintEl: document.getElementById('rt-active-persona-hint'),
      demoCaptionEl: document.getElementById('rt-demo-caption'),
      demoCaptionText: document.getElementById('rt-demo-caption-text'),
      demoBtnLabel: document.getElementById('rt-demo-btn-label'),
      summaryPill: document.getElementById('route-summary-pill'),
    }
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag)
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
    return node
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v))
  }

  function rectRel(el, parent) {
    const r = el.getBoundingClientRect()
    const p = parent.getBoundingClientRect()
    return {
      x: r.left - p.left,
      y: r.top - p.top,
      w: r.width,
      h: r.height,
      cx: r.left - p.left + r.width / 2,
      cy: r.top - p.top + r.height / 2,
      right: r.right - p.left,
      bottom: r.bottom - p.top,
    }
  }

  function clientToRt(clientX, clientY) {
    const r = dom.rtPanel.getBoundingClientRect()
    return {
      x: clamp(clientX - r.left, 28, Math.max(28, r.width - 28)),
      y: clamp(clientY - r.top, 24, Math.max(24, r.height - 24)),
    }
  }

  function distToBox(px, py, box) {
    const dx = Math.max(box.x - px, 0, px - box.right)
    const dy = Math.max(box.y - py, 0, py - box.bottom)
    return Math.hypot(dx, dy)
  }

  function getSkinPalette() {
    return SKIN_PALETTES[state.skin] || SKIN_PALETTES.fish
  }

  function getCapsuleIconSvg(skinId) {
    if (skinId === 'fish') {
      return `<svg class="purge-cap-ic" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10.2" fill="#fee33e" stroke="#141416" stroke-width="1.3"/>
        <circle cx="12" cy="11.4" r="4.6" fill="#6ecf6b"/>
        <circle cx="12" cy="11.4" r="2.7" fill="#080808"/>
        <path d="M12.3 9.7 A 1.7 1.7 0 0 1 13.7 10.9" stroke="#ffffff" stroke-width="0.95" stroke-linecap="round"/>
        <circle cx="13.7" cy="12.1" r="0.48" fill="#ffffff"/>
        <line x1="4.4" y1="17.8" x2="10.6" y2="17.8" stroke="#080808" stroke-width="2.3" stroke-linecap="round"/>
      </svg>`
    }
    if (skinId === 'classic') {
      return `<svg class="purge-cap-ic" viewBox="0 0 24 24" fill="none">
        <path d="M12 12 L20.6 7.4 A9.8 9.8 0 1 0 20.6 16.6 Z" fill="#ffda29" stroke="#1c1917" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="13.2" cy="7.2" r="1.3" fill="#1c1917"/>
      </svg>`
    }
    if (skinId === 'cyber') {
      return `<svg class="purge-cap-ic" viewBox="0 0 24 24" fill="none">
        <path d="M12 12 L20.6 7.4 A9.8 9.8 0 1 0 20.6 16.6 Z" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.2" stroke-linejoin="round"/>
        <rect x="10.5" y="6.2" width="5.2" height="2" rx="1" fill="#ecfeff"/>
      </svg>`
    }
    return `<svg class="purge-cap-ic" viewBox="0 0 24 24" fill="none">
      <path d="M12 2.8L19.5 6.2V11.8C19.5 16.4 16.2 20.1 12 21.4C7.8 20.1 4.5 16.4 4.5 11.8V6.2L12 2.8Z" fill="#fff5f7" fill-opacity="0.94"/>
      <path d="M9 10.2L10.9 13.6L12 11.4L13.1 13.6L15 10.2" stroke="#c8103a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  }

  function makeTargetKey(p) {
    return `${p.groupId || '*'}::${p.providerId || p.providerName || '*'}::${p.model || '*'}`
  }

  function targetIdForProvider(p) {
    return `prov-${p.id}`
  }

  function getAgentMeta(id) {
    return state.agents.find((a) => a.id === id || sameAgent(a.id, id)) || null
  }

  function getProviderByTargetId(targetId) {
    if (!targetId || !targetId.startsWith('prov-')) return null
    const id = targetId.slice(5)
    return state.providers.find((p) => p.id === id) || null
  }

  function getTargetEl(targetId) {
    if (!dom.rtStage || !targetId) return null
    if (targetId === 'hub-magpie') return dom.hubEl
    if (targetId.startsWith('prov-')) {
      return dom.acctsEl.querySelector(`[data-target-id="${CSS.escape(targetId)}"]`)
    }
    return dom.srcsEl.querySelector(`[data-target-id="${CSS.escape(targetId)}"]`)
  }

  function getValidSwallowTargetEls() {
    if (!dom.rtStage) return []
    const list = []
    dom.srcsEl.querySelectorAll('.rt-src').forEach((el) => list.push(el))
    if (dom.hubEl) list.push(dom.hubEl)
    dom.acctsEl.querySelectorAll('.rt-acct').forEach((el) => list.push(el))
    return list
  }

  function findNearestTarget(rtX, rtY, excludeWrapped = true) {
    let best = null
    let bestDist = Infinity
    let bestYDelta = Infinity
    for (const el of getValidSwallowTargetEls()) {
      const targetId = el.dataset.targetId
      if (excludeWrapped && (state.wrappedTargets.has(targetId) || state.swallowingTargets.has(targetId))) {
        continue
      }
      const kind = el.dataset.targetKind
      const lockGap = kind === 'provider' ? 32 : PACMAN_LOCK_GAP
      const box = rectRel(el, dom.rtPanel)
      const d = distToBox(rtX, rtY, box)
      const yDelta = Math.abs(rtY - box.cy)
      if (d <= lockGap && (d < bestDist - 2 || (Math.abs(d - bestDist) <= 2 && yDelta < bestYDelta))) {
        bestDist = d
        bestYDelta = yDelta
        best = { targetId, kind, el, box, dist: d }
      }
    }
    return best
  }

  function bezierPoint(p0, p1, p2, p3, t) {
    const u = 1 - t
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    }
  }

  function makeWireCurve(x1, y1, x2, y2) {
    const dx = Math.abs(x2 - x1)
    const c = Math.max(26, dx * 0.46)
    const p0 = { x: x1, y: y1 }
    const p1 = { x: x1 + c, y: y1 }
    const p2 = { x: x2 - c, y: y2 }
    const p3 = { x: x2, y: y2 }
    const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + c).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - c).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
    return { d, p0, p1, p2, p3 }
  }

  /* =========================================================
     HOST READ HYDRATION & OPTIONS PERSISTENCE
     ========================================================= */
  const ROUTING_LABELS = {
    rotate: '轮流',
    round_robin: '轮流',
    priority: '优先',
    smart: '智能优先',
    direct: '直连调用',
  }

  function extractProvidersFromSources(providersResp, topologySnap) {
    // providers:list 在宿主里只返回 [{id, name}]，没有 models 与 groups；必须优先以 topologySnap 为底座再叠加
    const snapProviders = Array.isArray(topologySnap?.providers) ? topologySnap.providers : []
    const bridgeProviders = Array.isArray(providersResp?.providers)
      ? providersResp.providers
      : Array.isArray(providersResp)
        ? providersResp
        : []
    const pMap = new Map()
    for (const p of snapProviders) {
      if (p?.id) pMap.set(p.id, { ...p })
    }
    for (const p of bridgeProviders) {
      if (!p?.id) continue
      const prev = pMap.get(p.id)
      pMap.set(p.id, prev ? { ...prev, name: p.name || prev.name, preset: p.preset || prev.preset } : { ...p })
    }
    const rawProviders = [...pMap.values()]
    const rawGroups = Array.isArray(providersResp?.groups) && providersResp.groups.length
      ? providersResp.groups
      : Array.isArray(topologySnap?.groups)
        ? topologySnap.groups
        : []

    if (!rawProviders.length && !rawGroups.length) {
      return { isLive: false, groups: [], providersByGroup: new Map([['deepseek', DEMO_PROVIDERS.map(withProviderIcons)]]) }
    }

    const resolveProv = (pid) => {
      if (pMap.has(pid)) return pMap.get(pid)
      const baseId = String(pid || '').split('#')[0]
      if (baseId && pMap.has(baseId)) return { ...pMap.get(baseId), id: pid }
      return { id: pid, name: pid, preset: baseId || pid }
    }

    const groups = []
    const providersByGroup = new Map()

    for (const g of rawGroups) {
      const gid = String(g.id || g.ref || 'default').replace(/^group\//, '')
      const members = Array.isArray(g.members) ? g.members : []
      const list = []
      members.forEach((m, idx) => {
        const prov = resolveProv(m.providerId)
        const model = m.model || prov.models?.[0]?.id || prov.models?.[0] || ''
        const safeId = `${gid}_${prov.id}_${idx}`.replace(/[^a-zA-Z0-9_-]/g, '_')
        list.push(
          withProviderIcons({
            id: safeId,
            providerId: prov.id,
            providerName: prov.name || prov.id,
            groupId: gid,
            preset: prov.preset || prov.id,
            account: prov.name || prov.id,
            traceId: `${prov.id}/${model || 'default'}`,
            maskedWho: prov.name || prov.id,
            plan: prov.preset || '',
            model: model || 'default',
            rightText: m.disabled || prov.disabled ? '已禁用' : '就绪',
            percent: 0,
            exhausted: Boolean(m.disabled || prov.disabled),
            details: [],
          }),
        )
      })
      const rawRoute = String(g.routing || 'round_robin')
      groups.push({
        id: gid,
        ref: g.ref || `group/${gid}`,
        name: g.name || gid,
        routing: ROUTING_LABELS[rawRoute] || rawRoute,
        note: g.note || '',
      })
      providersByGroup.set(gid, list)
    }

    if (rawProviders.length) {
      const directList = []
      rawProviders.forEach((prov, idx) => {
        const models = Array.isArray(prov.models) && prov.models.length ? prov.models : [{ id: prov.preset || 'default' }]
        models.slice(0, 4).forEach((m, mi) => {
          const mid = typeof m === 'string' ? m : m?.id || m?.name || 'default'
          const safeId = `direct_${prov.id}_${idx}_${mi}`.replace(/[^a-zA-Z0-9_-]/g, '_')
          directList.push(
            withProviderIcons({
              id: safeId,
              providerId: prov.id,
              providerName: prov.name || prov.id,
              groupId: '',
              preset: prov.preset || prov.id,
              account: prov.name || prov.id,
              traceId: `${prov.id}/${mid}`,
              maskedWho: prov.name || prov.id,
              plan: prov.preset || '直连',
              model: mid,
              rightText: prov.disabled ? '已停用' : '独立直连模型',
              percent: 0,
              exhausted: Boolean(prov.disabled),
              details: [],
            }),
          )
        })
      })
      if (directList.length) {
        groups.push({
          id: '__direct__',
          ref: '直连供应商',
          name: '独立直连供应商',
          routing: '直连调用',
          note: '不经过路由组轮询、由 Agent 直接点名调用的供应商模型；也可单独吞噬注入。',
        })
        providersByGroup.set('__direct__', directList)
      }
    }

    return { isLive: true, groups, providersByGroup }
  }

  function withProviderIcons(p) {
    return {
      ...p,
      key: makeTargetKey(p),
      iconSvg: providerIconSvg(p.preset || p.providerId || p.id),
    }
  }

  async function hydrateFromHost() {
    if (state.hydrating || !dom.rtPanel) return
    state.hydrating = true
    try {
      const bridge = hostApi?.getBridge?.()
      const cat = hostApi?.getCatalog?.() || window.PURGE_CATALOG || {}
      const options = hostApi?.getOptions?.() || {}

      let providersResp = null
      let usageDay = null
      let usageSummary = null
      if (bridge?.read) {
        const [pRes, uRes, sRes] = await Promise.allSettled([
          bridge.read('providers:list'),
          bridge.read('usage:day'),
          bridge.read('usage:summary'),
        ])
        if (pRes.status === 'fulfilled' && pRes.value) providersResp = pRes.value
        if (uRes.status === 'fulfilled' && uRes.value) usageDay = uRes.value
        if (sRes.status === 'fulfilled' && sRes.value) usageSummary = sRes.value
      }

      const topo = extractProvidersFromSources(providersResp, cat.topology)
      state.isLiveTopology = topo.isLive
      state.groups = topo.groups.length
        ? topo.groups
        : [{ id: 'deepseek', ref: 'group/deepseek', name: 'Deepseek-v4.1-Flash 付费组', routing: '轮流', note: '' }]

      if (!state.activeGroupId || !topo.providersByGroup.has(state.activeGroupId)) {
        const lastModel = String(cat.last?.model || '').trim()
        const extracted = logic()?.extractGroupId?.(lastModel)
        const lastGroupId =
          extracted || (lastModel.match(/^group\/(.+)$/i)?.[1] || '').trim()
        const nonEmptyGroup = state.groups.find((g) => (topo.providersByGroup.get(g.id) || []).length > 0)
        if (lastGroupId && (topo.providersByGroup.get(lastGroupId) || []).length > 0) {
          state.activeGroupId = lastGroupId
        } else if (nonEmptyGroup) {
          state.activeGroupId = nonEmptyGroup.id
        } else {
          state.activeGroupId = state.groups[0].id
        }
      }
      state.providers = topo.providersByGroup.get(state.activeGroupId) || DEMO_PROVIDERS.map(withProviderIcons)

      // 合并用量与今日活跃 Agent（同时兼容 Magpie usage:day / usage:summary 的 calls 字段）
      const agentTurns = new Map()
      if (Array.isArray(usageDay?.agents)) {
        for (const a of usageDay.agents) {
          const aid = String(a.id || a.agent || a.name || '').trim()
          if (aid) agentTurns.set(aid, { ...a, turns: a.calls ?? a.turns ?? 0 })
        }
      }
      const reqCount = usageDay?.calls ?? usageDay?.requests ?? usageSummary?.calls ?? usageSummary?.todayRequests
      if (typeof reqCount === 'number') {
        state.turnCount = reqCount
      } else if (!state.hydratedOnce && !state.isLiveTopology) {
        state.turnCount = 7
        state.rerouteCount = 1
      }
      const errCount = usageDay?.errors ?? usageSummary?.errors
      if (typeof errCount === 'number') {
        state.errorCount = errCount
      }

      // 将 trace 中看到的 Agent 与用量里的 Agent 并入清单
      const known = BASELINE_AGENTS.map((a) => ({ ...a }))
      const traceEvents = Array.isArray(cat.routingTrace?.events) ? cat.routingTrace.events : []
      for (const ev of traceEvents) {
        if (!ev?.agent) continue
        if (!known.some((a) => sameAgent(a.id, ev.agent))) {
          known.push({
            id: ev.agent,
            aliases: [],
            name: ev.agent,
            route: ev.model || 'group/default',
            color: '#67c5ff',
            lastSeen: '近期请求',
            defaultOnStage: true,
            iconSvg: genericAgentIcon('#67c5ff'),
          })
        }
      }
      for (const [aid, row] of agentTurns.entries()) {
        const hit = known.find((a) => sameAgent(a.id, aid) || sameAgent(a.name, aid))
        if (hit) {
          if (row.model) hit.route = row.model
          if (row.turns) hit.lastSeen = `今日活跃 · ${row.turns} 轮`
          hit._liveActive = true
        } else {
          known.push({
            id: aid,
            aliases: [],
            name: row.name || aid,
            route: row.model || 'group/default',
            color: '#67c5ff',
            lastSeen: row.turns ? `今日活跃 · ${row.turns} 轮` : '今日活跃',
            defaultOnStage: true,
            _liveActive: true,
            iconSvg: genericAgentIcon('#67c5ff'),
          })
        }
      }
      state.agents = known

      // 应用 routingTrace 作为实时历史记录
      if (traceEvents.length > 0) {
        state.logs = traceEvents.slice(0, 6).map((ev, idx) => {
          const isPurge = ev.action === 'inject' || ev.action === 'defer'
          const reason =
            ev.reason === 'hub-wrapped'
              ? 'Magpie 总路由'
              : ev.reason === 'agent-wrapped'
                ? `${ev.agent || 'Agent'} 外壳`
                : ev.reason === 'group-member-targets'
                  ? '路由组成员按命中筛选'
                  : ev.reason || ''
          return {
            turn: Math.max(1, state.turnCount - idx),
            injected: isPurge,
            reason,
            text: `${ev.agent || 'Agent'} → ${ev.model || 'gateway'} (${ev.action === 'defer' ? '进入路由阶段待命中指定模型' : ev.action === 'inject' ? '已改写 system' : '直通放行'})`,
          }
        })
        state.purgeCount = traceEvents.filter((e) => e.action === 'inject' || e.action === 'defer').length
      } else if (!state.logs.length) {
        state.logs = [
          {
            turn: 7,
            injected: false,
            reason: '',
            text: state.isLiveTopology
              ? '已连接本机 Magpie 拓扑；拖胶囊包裹节点即可开启指定范围注入'
              : '未检测到活跃流量（当前展示示例拓扑）；拖胶囊即可交互预览并保存策略',
          },
        ]
      }

      if (!state.pickedProviderKey && state.providers.length) {
        const picked = state.providers.find((p) => !p.exhausted) || state.providers[0]
        state.pickedProviderKey = picked.id
      }

      applySavedRoutingState(options)
      state.hydratedOnce = true
      renderAll()
    } finally {
      state.hydrating = false
    }
  }

  function applySavedRoutingState(options = {}) {
    const r = logic()?.normalizeRouting ? logic().normalizeRouting(options.routing, options.agents) : {
      active: false,
      hubInject: false,
      skin: 'fish',
      agents: [],
      standbyAgents: [],
      hiddenAgents: [],
      targets: [],
    }

    if (SKIN_PALETTES[r.skin]) {
      state.skin = r.skin
      document.documentElement.setAttribute('data-skin', r.skin)
      syncSkinButtons()
    }

    state.hiddenAgents = new Set(r.hiddenAgents || [])
    state.surfacedAgents.clear()

    // 活跃或曾配置过包裹/待命的 Agent 上台
    for (const meta of state.agents) {
      if (state.hiddenAgents.has(meta.id)) continue
      const isWrapped = r.agents.some((a) => sameAgent(a, meta.id))
      const isStandby = r.standbyAgents.some((a) => sameAgent(a, meta.id))
      if (meta._liveActive) {
        state.surfacedAgents.set(meta.id, { status: 'active' })
      } else if (isStandby || isWrapped) {
        state.surfacedAgents.set(meta.id, { status: 'standby' })
      } else if (meta.defaultOnStage && !r.standbyAgents.length && !r.agents.length) {
        state.surfacedAgents.set(meta.id, { status: 'active' })
      }
    }
    if (!state.surfacedAgents.size && state.agents.length) {
      state.surfacedAgents.set(state.agents[0].id, { status: 'active' })
    }

    // 重建持久化的包裹外壳
    clearAllWrappedShellsOnly()
    if (r.hubInject) createWrappedShell('hub-magpie', 'hub', { silent: true })
    for (const aid of r.agents) {
      const meta = getAgentMeta(aid)
      if (meta && state.surfacedAgents.has(meta.id)) {
        createWrappedShell(meta.id, 'agent', { silent: true })
      }
    }
    for (const t of r.targets) {
      const hitProv = state.providers.find(
        (p) =>
          (t.key && p.key === t.key) ||
          ((p.groupId || '') === (t.groupId || '') &&
            p.providerId === t.providerId &&
            (!t.model || p.model.toLowerCase().includes(t.model.toLowerCase()))),
      )
      if (hitProv) {
        createWrappedShell(targetIdForProvider(hitProv), 'provider', { silent: true, targetMeta: hitProv })
      }
    }
  }

  function clearAllWrappedShellsOnly() {
    for (const rec of state.wrappedTargets.values()) {
      if (rec.shellEl && rec.shellEl.parentNode) rec.shellEl.parentNode.removeChild(rec.shellEl)
    }
    state.wrappedTargets.clear()
  }

  function persistRoutingState(reasonNote = '') {
    if (!hostApi?.saveOptions) return
    const opts = hostApi.getOptions?.() || {}
    const hubInject = state.wrappedTargets.has('hub-magpie')
    const agents = []
    const targets = []

    for (const [tid, rec] of state.wrappedTargets.entries()) {
      if (tid === 'hub-magpie') continue
      if (rec.kind === 'agent') {
        agents.push(tid)
      } else if (rec.kind === 'provider') {
        const prov = rec.targetMeta || getProviderByTargetId(tid)
        if (prov) {
          targets.push({
            key: prov.key || makeTargetKey(prov),
            groupId: prov.groupId || '',
            providerId: prov.providerId || prov.id,
            providerName: prov.providerName || prov.maskedWho || '',
            preset: prov.preset || '',
            account: prov.account || prov.maskedWho || '',
            model: prov.model || '',
          })
        }
      }
    }

    // 也保留之前在别的路由组选中但当前切换分组未显示在 DOM 里的目标
    const existingTargets = Array.isArray(opts.routing?.targets) ? opts.routing.targets : []
    for (const et of existingTargets) {
      const belongsToCurrentView = state.activeGroupId === '__direct__' ? !et?.groupId : et?.groupId === state.activeGroupId
      if (belongsToCurrentView) continue
      if (!targets.some((t) => t.key === et.key)) targets.push(et)
    }

    const standbyAgents = []
    for (const [aid, info] of state.surfacedAgents.entries()) {
      if (info.status === 'standby') standbyAgents.push(aid)
    }

    const anyWrapped = Boolean(hubInject || agents.length || targets.length)
    const routingPatch = {
      active: true,
      hubInject,
      skin: state.skin,
      agents,
      standbyAgents,
      hiddenAgents: [...state.hiddenAgents],
      targets,
    }

    const patch = { routing: routingPatch }
    if (anyWrapped && (!opts.mode || opts.mode === 'off')) {
      patch.mode = 'replace'
    }
    state.lastRoutingSig = JSON.stringify(routingPatch)
    state.selfSaving = true
    try {
      hostApi.saveOptions(patch, reasonNote)
    } finally {
      state.selfSaving = false
    }
  }

  /* =========================================================
     RENDERING
     ========================================================= */
  function renderGroupBar() {
    if (!dom.whatEl) return
    const grp = state.groups.find((g) => g.id === state.activeGroupId) || state.groups[0]
    const count = state.providers.filter((p) => !p.exhausted).length

    if (dom.sourceLabel) {
      dom.sourceLabel.textContent = state.isLiveTopology
        ? '实时 · 已读取本机 Magpie 路由配置'
        : '实时 · 网关正在做的决定（示例拓扑）'
    }
    if (dom.groupSelect) {
      if (state.groups.length > 1) {
        dom.groupSelect.hidden = false
        dom.groupSelect.innerHTML = state.groups
          .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)} (${escapeHtml(g.ref)})</option>`)
          .join('')
        dom.groupSelect.value = state.activeGroupId
      } else {
        dom.groupSelect.hidden = true
      }
    }
    const modeName = grp?.routing === 'direct' ? '直连调用' : grp?.routing || '轮流'
    dom.whatEl.innerHTML = `<b>${escapeHtml(grp?.name || '路由组')}</b> · ${escapeHtml(grp?.ref || 'routing')} · 启用 ${count} 个`
    if (dom.hubPill) dom.hubPill.textContent = `${modeName} ›`
    if (grp?.note && dom.modeDescEl) {
      dom.modeDescEl.textContent = grp.note
    }
  }

  function renderAgents() {
    if (!dom.srcsEl) return
    dom.srcsEl.innerHTML = ''
    for (const meta of state.agents) {
      const entry = state.surfacedAgents.get(meta.id)
      if (!entry) continue
      const card = document.createElement('div')
      card.className = 'rt-node rt-src' + (entry.status === 'standby' ? ' standby' : '')
      if (entry.emerging) {
        card.classList.add('is-emerging')
        delete entry.emerging
      }
      card.dataset.targetId = meta.id
      card.dataset.targetKind = 'agent'
      card.style.setProperty('--agent', meta.color)
      card.innerHTML = `
        <div class="rt-ic">${meta.iconSvg}</div>
        <b>${escapeHtml(meta.name)}</b>
        <small>${escapeHtml(meta.route)}</small>
        ${entry.status === 'standby' ? '<span class="standby-pill">待命 · 预注入</span>' : ''}
      `
      dom.srcsEl.appendChild(card)
    }
    syncAgentSelector()
    syncWrappedClassStates()
  }

  function renderProviders() {
    if (!dom.acctsEl) return
    dom.acctsEl.classList.toggle('is-collapsed', !state.detailsExpanded)
    dom.acctsEl.innerHTML = ''
    const hubPurged = state.wrappedTargets.has('hub-magpie')

    for (const p of state.providers) {
      const tid = targetIdForProvider(p)
      const isPicked = p.id === state.pickedProviderKey
      const provPurged = state.wrappedTargets.has(tid)
      const li = document.createElement('li')
      li.className = 'rt-acct'
      li.dataset.providerId = p.id
      li.dataset.targetId = tid
      li.dataset.targetKind = 'provider'
      if (p.exhausted) li.classList.add('is-exhausted')
      if (isPicked) {
        li.classList.add('is-picked')
        if (hubPurged || provPurged) li.classList.add('is-picked-purged')
      }

      const detailHtml = p.details?.length
        ? `<div class="rt-acct-details">${p.details
            .map((line) => `<div class="detail-row">${line.map((item) => `<span>${escapeHtml(item)}</span>`).join('')}</div>`)
            .join('')}</div>`
        : ''
      const barHtml = p.percent > 0 ? `<div class="rt-quota-bar"><div class="rt-quota-fill" style="width:${Math.min(100, p.percent)}%"></div></div>` : ''

      li.innerHTML = `
        <div class="rt-acct-dot"></div>
        <div class="rt-acct-body">
          <div class="rt-acct-head">
            <div class="rt-acct-left">
              <span class="rt-acct-ic">${p.iconSvg}</span>
              <span class="acct-name acct-maskable">${escapeHtml(p.maskedWho)}</span>
              ${p.plan ? `<span class="acct-plan">${escapeHtml(p.plan)}</span>` : ''}
              <code class="mdl">${escapeHtml(p.model)}</code>
            </div>
            <div class="rt-acct-right">${escapeHtml(p.rightText)}</div>
          </div>
          ${barHtml}
          ${detailHtml}
        </div>
      `
      dom.acctsEl.appendChild(li)
    }
    syncWrappedClassStates()
  }

  function syncAgentSelector() {
    if (!dom.agentSelect) return
    const prev = dom.agentSelect.value
    dom.agentSelect.innerHTML = ''
    for (const meta of state.agents) {
      const onStage = state.surfacedAgents.get(meta.id)
      const suffix = !onStage ? ' (隐藏中)' : onStage.status === 'standby' ? ' (预注入待命)' : ''
      const opt = document.createElement('option')
      opt.value = meta.id
      opt.textContent = meta.name + suffix
      dom.agentSelect.appendChild(opt)
    }
    if (prev && state.agents.some((a) => a.id === prev)) dom.agentSelect.value = prev
    else if (state.agents.length) dom.agentSelect.value = state.agents[0].id
  }

  function syncWrappedClassStates() {
    for (const el of getValidSwallowTargetEls()) {
      const tid = el.dataset.targetId
      el.classList.toggle('is-wrapped', state.wrappedTargets.has(tid))
    }
    if (dom.summaryPill) {
      const n = state.wrappedTargets.size
      const opts = hostApi?.getOptions?.() || {}
      const mode = opts.mode || (n > 0 ? 'replace' : 'off')
      if (n > 0) {
        dom.summaryPill.hidden = false
        dom.summaryPill.textContent = `寄生激活 · ${n} 个节点 · ${mode}`
        dom.summaryPill.classList.add('is-active')
      } else {
        dom.summaryPill.hidden = false
        dom.summaryPill.textContent = opts.mode && opts.mode !== 'off' ? `全局模式 · ${opts.mode}` : '未寄生（原生放行）'
        dom.summaryPill.classList.remove('is-active')
      }
    }
  }

  function syncLayout() {
    if (!dom.rtPanel || dom.viewRouting?.hidden) return
    drawWires()
    syncShellPositions()
  }

  function drawWires() {
    if (!dom.wiresSvg || !dom.hubEl || !dom.rtStage) return
    dom.wiresSvg.innerHTML = ''
    dom.flowsSvg.innerHTML = ''
    state.wiresGeo.srcHub.clear()
    state.wiresGeo.hubProv.clear()

    const hubBox = rectRel(dom.hubEl, dom.rtStage)
    if (!hubBox.w) return
    const hubPurged = state.wrappedTargets.has('hub-magpie')

    dom.srcsEl.querySelectorAll('.rt-src').forEach((srcCard) => {
      const agentId = srcCard.dataset.targetId
      const box = rectRel(srcCard, dom.rtStage)
      const curve = makeWireCurve(box.right, box.cy, hubBox.x, hubBox.cy)
      state.wiresGeo.srcHub.set(agentId, curve)

      const agentPurged = state.wrappedTargets.has(agentId) || hubPurged
      const path = svgEl('path', { d: curve.d })
      if (agentPurged) {
        path.classList.add('purged')
        dom.flowsSvg.appendChild(svgEl('path', { d: curve.d }))
      } else {
        path.classList.add('lit')
      }
      dom.wiresSvg.appendChild(path)
    })

    dom.acctsEl.querySelectorAll('.rt-acct').forEach((acctRow) => {
      const pid = acctRow.dataset.providerId
      const box = rectRel(acctRow, dom.rtStage)
      const curve = makeWireCurve(hubBox.right, hubBox.cy, box.x, box.cy)
      state.wiresGeo.hubProv.set(pid, curve)

      const isPicked = pid === state.pickedProviderKey
      const provPurged = state.wrappedTargets.has(acctRow.dataset.targetId)
      const path = svgEl('path', { d: curve.d })
      if (hubPurged || provPurged) {
        path.classList.add('purged')
        if (provPurged || isPicked) dom.flowsSvg.appendChild(svgEl('path', { d: curve.d }))
      } else if (isPicked) {
        path.classList.add('lit')
      } else {
        path.classList.add('rest')
      }
      dom.wiresSvg.appendChild(path)
    })
  }

  function syncShellPositions() {
    for (const [targetId, w] of state.wrappedTargets.entries()) {
      const targetEl = getTargetEl(targetId)
      if (!targetEl) {
        w.shellEl.style.display = 'none'
        continue
      }
      w.shellEl.style.display = ''
      const padX = w.kind === 'provider' ? 6 : 7
      const padY = w.kind === 'provider' ? 4 : 7
      const box = rectRel(targetEl, dom.rtPanel)
      w.shellEl.style.left = `${box.x - padX}px`
      w.shellEl.style.top = `${box.y - padY}px`
      w.shellEl.style.width = `${box.w + padX * 2}px`
      w.shellEl.style.height = `${box.h + padY * 2}px`
    }
  }

  function renderTraceAndCounters() {
    if (!dom.cntReqEl) return
    dom.cntReqEl.textContent = String(state.turnCount)
    dom.cntRerouteEl.textContent = String(state.rerouteCount)
    dom.cntErrEl.textContent = String(state.errorCount)
    dom.cntPurgeEl.textContent = String(state.purgeCount)
    dom.cntPurgeWrap.classList.toggle('is-zero', state.purgeCount === 0)

    const avail = state.providers.filter((p) => !p.exhausted)
    const list = avail.length ? avail : state.providers
    const curIdx = list.findIndex((p) => p.id === state.pickedProviderKey)
    const pickedProv = list[curIdx >= 0 ? curIdx : 0]
    const nextProv = list.length ? list[((curIdx >= 0 ? curIdx : 0) + 1) % list.length] : null

    const latestLog = state.logs[0]
    const injectTag =
      latestLog && latestLog.injected && latestLog.reason
        ? `<span class="rt-turn-tag">PURGE 已注入 · ${escapeHtml(latestLog.reason)}</span>`
        : ''

    if (pickedProv) {
      const pName = pickedProv.providerName || pickedProv.maskedWho || pickedProv.id
      const nName = nextProv ? nextProv.providerName || nextProv.maskedWho || nextProv.id : pName
      dom.turnLineEl.innerHTML = `第 <b>${state.turnCount + 1}</b> 轮待发：上一轮由 <b>${escapeHtml(pName)}</b> 回答，下一跳指向 <b>${escapeHtml(nName)}</b>。${injectTag}`
    }

    if (dom.personaHintEl) {
      const cat = hostApi?.getCatalog?.() || {}
      const opts = hostApi?.getOptions?.() || {}
      const pname = cat?.plan?.personaName || opts.persona || '大肥鱼（自动）'
      const mode = opts.mode || (state.wrappedTargets.size ? 'replace' : 'off')
      dom.personaHintEl.textContent = `人设：${pname} · 模式：${mode}`
    }

    dom.traceListEl.innerHTML = state.logs
      .slice(0, 3)
      .map((log) => {
        const badge = log.injected
          ? `<span class="trace-badge purge">已注入${log.reason ? ` · ${escapeHtml(log.reason)}` : ''}</span>`
          : `<span class="trace-badge pass">原生直通</span>`
        return `<li><span>${badge}${escapeHtml(log.text)}</span></li>`
      })
      .join('')
  }

  function renderAll() {
    renderGroupBar()
    renderAgents()
    renderProviders()
    renderTraceAndCounters()
    requestAnimationFrame(syncLayout)
  }

  /* =========================================================
     CAPSULES, MITOSIS, MERGE, PAC-MAN SWALLOW & SHELLS
     ========================================================= */
  function createCapsule(x, y, opts = {}) {
    if (!dom.purgeLayer) return null
    const id = `cap-${state.nextCapsuleSeq++}`
    const el = document.createElement('div')
    el.className = 'purge-capsule'
    el.dataset.capsuleId = id
    el.innerHTML = `${getCapsuleIconSvg(state.skin)}<span>PURGE</span>`
    dom.purgeLayer.appendChild(el)
    const cap = { id, x, y, el }
    state.capsules.push(cap)
    setCapsulePos(cap, x, y, opts.tilt || 0, opts.scaleX || 1, opts.scaleY || 1)
    bindCapsuleEvents(cap)
    return cap
  }

  function refreshCapsuleSkinIcons() {
    const icHtml = `${getCapsuleIconSvg(state.skin)}<span>PURGE</span>`
    for (const c of state.capsules) {
      const hint = c.el.querySelector('.purge-cap-hint')
      c.el.innerHTML = icHtml
      if (hint) c.el.appendChild(hint)
    }
  }

  function removeCapsule(capId) {
    const idx = state.capsules.findIndex((c) => c.id === capId)
    if (idx === -1) return
    const [cap] = state.capsules.splice(idx, 1)
    if (cap.el && cap.el.parentNode) cap.el.parentNode.removeChild(cap.el)
  }

  function setCapsulePos(cap, x, y, tiltDeg = 0, sx = 1, sy = 1) {
    const r = dom.rtPanel.getBoundingClientRect()
    cap.x = clamp(x, 54, Math.max(54, r.width - 54))
    cap.y = clamp(y, 24, Math.max(24, r.height - 24))
    cap.el.style.left = `${cap.x.toFixed(1)}px`
    cap.el.style.top = `${cap.y.toFixed(1)}px`
    cap.el.style.transform = `rotate(${tiltDeg.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
  }

  function spawnMicroParticles(cx, cy, color = '#fee33e', count = 6) {
    if (!dom.fxSvg) return
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
      const dist = 20 + Math.random() * 24
      const r = 2.4 + Math.random() * 2.4
      const dot = svgEl('circle', { cx, cy, r, fill: color, opacity: 0.95 })
      dom.fxSvg.appendChild(dot)
      const t0 = performance.now()
      const dur = 320 + Math.random() * 140
      function step(now) {
        const t = Math.min(1, (now - t0) / dur)
        const ease = 1 - Math.pow(1 - t, 3)
        dot.setAttribute('cx', (cx + Math.cos(ang) * dist * ease).toFixed(1))
        dot.setAttribute('cy', (cy + Math.sin(ang) * dist * ease).toFixed(1))
        dot.setAttribute('r', (r * (1 - t * 0.8)).toFixed(2))
        dot.setAttribute('opacity', (1 - t).toFixed(2))
        if (t < 1) requestAnimationFrame(step)
        else if (dot.parentNode) dot.parentNode.removeChild(dot)
      }
      requestAnimationFrame(step)
    }
  }

  function spawnRipple(cx, cy, maxR = 64, color = '#fee33e') {
    if (!dom.fxSvg) return
    const ring = svgEl('circle', {
      cx,
      cy,
      r: 10,
      fill: 'none',
      stroke: color,
      'stroke-width': 2.5,
      opacity: 0.85,
    })
    dom.fxSvg.appendChild(ring)
    const t0 = performance.now()
    const dur = 380
    function step(now) {
      const t = Math.min(1, (now - t0) / dur)
      const ease = 1 - Math.pow(1 - t, 3)
      ring.setAttribute('r', (10 + (maxR - 10) * ease).toFixed(1))
      ring.setAttribute('stroke-width', (2.6 * (1 - t)).toFixed(2))
      ring.setAttribute('opacity', (0.85 * (1 - t)).toFixed(2))
      if (t < 1) requestAnimationFrame(step)
      else if (ring.parentNode) ring.parentNode.removeChild(ring)
    }
    requestAnimationFrame(step)
  }

  function buildMetaballBridgePath(x1, y1, x2, y2, r1, r2, waistFactor) {
    const dx = x2 - x1
    const dy = y2 - y1
    const d = Math.hypot(dx, dy)
    if (d < 4) return ''
    const nx = -dy / d
    const ny = dx / d
    const mx = (x1 + x2) * 0.5
    const my = (y1 + y2) * 0.5
    const w = Math.max(2, Math.min(r1, r2) * waistFactor)

    const a1x = x1 + nx * r1,
      a1y = y1 + ny * r1
    const b1x = x1 - nx * r1,
      b1y = y1 - ny * r1
    const a2x = x2 + nx * r2,
      a2y = y2 + ny * r2
    const b2x = x2 - nx * r2,
      b2y = y2 - ny * r2
    const waX = mx + nx * w,
      waY = my + ny * w
    const wbX = mx - nx * w,
      wbY = my - ny * w

    return [
      `M ${a1x.toFixed(1)} ${a1y.toFixed(1)}`,
      `Q ${waX.toFixed(1)} ${waY.toFixed(1)} ${a2x.toFixed(1)} ${a2y.toFixed(1)}`,
      `L ${b2x.toFixed(1)} ${b2y.toFixed(1)}`,
      `Q ${wbX.toFixed(1)} ${wbY.toFixed(1)} ${b1x.toFixed(1)} ${b1y.toFixed(1)}`,
      'Z',
    ].join(' ')
  }

  function splitCapsule(capId) {
    const pal = getSkinPalette()
    if (state.capsules.length >= MAX_CAPSULES) {
      const cap = state.capsules.find((c) => c.id === capId)
      if (cap) spawnRipple(cap.x, cap.y, 44, pal.ripple)
      return Promise.resolve(null)
    }
    const orig = state.capsules.find((c) => c.id === capId)
    if (!orig) return Promise.resolve(null)

    const r = dom.rtPanel.getBoundingClientRect()
    const ox = orig.x
    const oy = orig.y
    const canHoriz = ox > 125 && ox < r.width - 125
    const sepX = canHoriz ? 58 : 0
    const sepY = canHoriz ? 0 : oy > r.height * 0.55 ? -44 : 44

    const twin = createCapsule(ox, oy)
    const bridge = svgEl('path', {
      fill: pal.bridgeFill,
      opacity: 0.9,
      filter: `drop-shadow(0 0 8px ${pal.aura})`,
    })
    dom.fxSvg.appendChild(bridge)

    const dur = 380
    const t0 = performance.now()
    let snapped = false

    return new Promise((resolve) => {
      function step(now) {
        const p = Math.min(1, (now - t0) / dur)
        const ease =
          p < 1 ? 1 + Math.pow(2, -10 * p) * Math.sin(((p * 10 - 0.75) * (2 * Math.PI)) / 3) * 0.22 - Math.pow(1 - p, 2.5) : 1
        const offset = Math.min(1.12, Math.max(0, ease))
        const stretch = p < 0.65 ? 1 + 0.18 * Math.sin((p * Math.PI) / 0.65) : 1 - 0.08 * Math.sin(((p - 0.65) * Math.PI) / 0.35)
        setCapsulePos(orig, ox - sepX * offset, oy - sepY * offset, 0, stretch, 1 / Math.sqrt(stretch))
        setCapsulePos(twin, ox + sepX * offset, oy + sepY * offset, 0, stretch, 1 / Math.sqrt(stretch))

        if (p < 0.68) {
          const waist = Math.max(0.06, 0.78 * (1 - p / 0.68))
          bridge.setAttribute('d', buildMetaballBridgePath(orig.x, orig.y, twin.x, twin.y, 13, 13, waist))
          bridge.setAttribute('opacity', (0.92 * (1 - p * 0.45)).toFixed(2))
        } else if (!snapped) {
          snapped = true
          if (bridge.parentNode) bridge.parentNode.removeChild(bridge)
          spawnMicroParticles((orig.x + twin.x) / 2, (orig.y + twin.y) / 2, pal.particle, 5)
        }

        if (p < 1) {
          requestAnimationFrame(step)
        } else {
          setCapsulePos(orig, orig.x, orig.y, 0, 1, 1)
          setCapsulePos(twin, twin.x, twin.y, 0, 1, 1)
          resolve(twin)
        }
      }
      requestAnimationFrame(step)
    })
  }

  function mergeCapsules(sourceCapId, targetCapId) {
    const pal = getSkinPalette()
    const src = state.capsules.find((c) => c.id === sourceCapId)
    const dst = state.capsules.find((c) => c.id === targetCapId)
    if (!src || !dst || src.id === dst.id) return Promise.resolve()

    const startX = src.x
    const startY = src.y
    const dur = 170
    const t0 = performance.now()
    src.el.style.pointerEvents = 'none'

    return new Promise((resolve) => {
      function step(now) {
        const t = Math.min(1, (now - t0) / dur)
        const ease = t * t * (3 - 2 * t)
        setCapsulePos(src, startX + (dst.x - startX) * ease, startY + (dst.y - startY) * ease, 0, 1 - t * 0.45, 1 - t * 0.45)
        src.el.style.opacity = String(1 - t * 0.6)

        if (t < 1) {
          requestAnimationFrame(step)
        } else {
          removeCapsule(sourceCapId)
          dst.el.classList.remove('is-merge-magnet', 'is-squish-merge')
          void dst.el.offsetWidth
          dst.el.classList.add('is-squish-merge')
          setTimeout(() => dst.el.classList.remove('is-squish-merge'), 450)
          spawnRipple(dst.x, dst.y, 58, pal.ripple)
          spawnMicroParticles(dst.x, dst.y, pal.particle, 7)
          resolve(dst)
        }
      }
      requestAnimationFrame(step)
    })
  }

  /* 奶小蛙皮肤：黄脸 + 居中绿虹膜黑眼珠白色弧线与高光点 + 前下方短横线大嘴（参考图） */
  function drawFishPacManSvg(g, cx, cy, radius, angleRad, mouthHalfRad, opacity = 0.96) {
    g.innerHTML = ''
    const facingLeft = Math.cos(angleRad) < 0
    const flipX = facingLeft ? -1 : 1
    const pitchRad = facingLeft
      ? Math.atan2(Math.sin(angleRad), -Math.cos(angleRad))
      : Math.atan2(Math.sin(angleRad), Math.cos(angleRad))
    const pitchDeg = clamp((pitchRad * 180) / Math.PI, -26, 26)
    const openRatio = clamp((mouthHalfRad - 0.05) / 0.95, 0, 1)

    const wrap = svgEl('g', {
      transform: `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${flipX}, 1) rotate(${pitchDeg.toFixed(1)})`,
    })
    g.appendChild(wrap)

    wrap.appendChild(svgEl('circle', { cx: 0, cy: 0, r: (radius * 1.16).toFixed(1), fill: 'rgba(254, 227, 62, 0.24)' }))

    if (openRatio <= 0.02) {
      wrap.appendChild(
        svgEl('circle', {
          cx: 0,
          cy: 0,
          r: radius.toFixed(1),
          fill: '#fee33e',
          'fill-opacity': opacity.toFixed(2),
          stroke: '#e5b814',
          'stroke-width': 1.8,
          filter: 'drop-shadow(0 0 14px rgba(254, 227, 62, 0.55))',
        }),
      )
      wrap.appendChild(
        svgEl('line', {
          x1: (0.24 * radius).toFixed(1),
          y1: (0.5 * radius).toFixed(1),
          x2: (0.85 * radius).toFixed(1),
          y2: (0.5 * radius).toFixed(1),
          stroke: '#080808',
          'stroke-width': Math.max(3, 0.115 * radius).toFixed(1),
          'stroke-linecap': 'round',
        }),
      )
    } else {
      const hx = (0.24 - 0.32 * openRatio) * radius
      const hy = (0.5 - 0.22 * openRatio) * radius
      const aUpper = 0.5 - openRatio * 1.08
      const aLower = 0.5 + openRatio * 0.92
      const ux = Math.cos(aUpper) * radius
      const uy = Math.sin(aUpper) * radius
      const lx = Math.cos(aLower) * radius
      const ly = Math.sin(aLower) * radius

      wrap.appendChild(
        svgEl('path', {
          d: `M ${hx.toFixed(1)} ${hy.toFixed(1)} L ${ux.toFixed(1)} ${uy.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 1 ${lx.toFixed(1)} ${ly.toFixed(1)} Z`,
          fill: '#181214',
          opacity: (0.86 * opacity).toFixed(2),
        }),
      )
      if (openRatio > 0.35) {
        const tx = hx + (lx - hx) * 0.48
        const ty = hy + (ly - hy) * 0.48
        wrap.appendChild(
          svgEl('circle', {
            cx: tx.toFixed(1),
            cy: ty.toFixed(1),
            r: Math.max(4, radius * 0.22 * openRatio).toFixed(1),
            fill: '#fb7185',
            opacity: (0.72 * opacity).toFixed(2),
          }),
        )
      }
      const largeArc = 2 * Math.PI - (aLower - aUpper) > Math.PI ? 1 : 0
      wrap.appendChild(
        svgEl('path', {
          d: `M ${hx.toFixed(1)} ${hy.toFixed(1)} L ${lx.toFixed(1)} ${ly.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 ${largeArc} 1 ${ux.toFixed(1)} ${uy.toFixed(1)} Z`,
          fill: '#fee33e',
          'fill-opacity': opacity.toFixed(2),
          stroke: '#eab308',
          'stroke-width': 1.8,
          'stroke-linejoin': 'round',
          filter: 'drop-shadow(0 0 14px rgba(254, 227, 62, 0.55))',
        }),
      )
      wrap.appendChild(
        svgEl('path', {
          d: `M ${ux.toFixed(1)} ${uy.toFixed(1)} L ${hx.toFixed(1)} ${hy.toFixed(1)} L ${lx.toFixed(1)} ${ly.toFixed(1)}`,
          fill: 'none',
          stroke: '#080808',
          'stroke-width': Math.max(2.6, 0.095 * radius).toFixed(1),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      )
    }

    const ex = (-0.02 - 0.12 * openRatio) * radius
    const ey = (-0.02 - 0.18 * openRatio) * radius
    const rIris = (0.42 - 0.06 * openRatio) * radius
    const rPupil = rIris * 0.58
    const px = ex + 0.04 * openRatio * radius
    const py = ey

    wrap.appendChild(svgEl('circle', { cx: ex.toFixed(1), cy: ey.toFixed(1), r: rIris.toFixed(1), fill: '#6ecf6b' }))
    wrap.appendChild(svgEl('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: rPupil.toFixed(1), fill: '#080808' }))

    const specR = rPupil * 0.58
    const arcStart = (-82 * Math.PI) / 180
    const arcEnd = (-20 * Math.PI) / 180
    wrap.appendChild(
      svgEl('path', {
        d: `M ${(px + Math.cos(arcStart) * specR).toFixed(1)} ${(py + Math.sin(arcStart) * specR).toFixed(1)} A ${specR.toFixed(1)} ${specR.toFixed(1)} 0 0 1 ${(px + Math.cos(arcEnd) * specR).toFixed(1)} ${(py + Math.sin(arcEnd) * specR).toFixed(1)}`,
        fill: 'none',
        stroke: '#ffffff',
        'stroke-width': Math.max(1.6, 0.21 * rPupil).toFixed(1),
        'stroke-linecap': 'round',
      }),
    )
    const dotAng = (14 * Math.PI) / 180
    wrap.appendChild(
      svgEl('circle', {
        cx: (px + Math.cos(dotAng) * specR).toFixed(1),
        cy: (py + Math.sin(dotAng) * specR).toFixed(1),
        r: Math.max(1.1, 0.115 * rPupil).toFixed(1),
        fill: '#ffffff',
      }),
    )
  }

  function drawPacManSvg(g, cx, cy, radius, angleRad, mouthHalfRad, opacity = 0.94, showHighlight = true) {
    if (state.skin === 'fish') {
      drawFishPacManSvg(g, cx, cy, radius, angleRad, mouthHalfRad, opacity)
      return
    }
    const pal = getSkinPalette()
    g.innerHTML = ''
    const clampedMouth = Math.max(0.02, Math.min(1.22, mouthHalfRad))

    g.appendChild(svgEl('circle', { cx, cy, r: radius * 1.18, fill: pal.aura }))

    if (clampedMouth > 0.08) {
      const a1 = angleRad - clampedMouth * 0.92
      const a2 = angleRad + clampedMouth * 0.92
      const ix1 = cx + Math.cos(a1) * (radius * 0.9)
      const iy1 = cy + Math.sin(a1) * (radius * 0.9)
      const ix2 = cx + Math.cos(a2) * (radius * 0.9)
      const iy2 = cy + Math.sin(a2) * (radius * 0.9)
      const mawFill = state.skin === 'cyber' ? '#1e1b4b' : state.skin === 'classic' ? '#451a03' : '#4c0519'
      g.appendChild(
        svgEl('path', {
          d: `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${ix1.toFixed(1)} ${iy1.toFixed(1)} A ${(radius * 0.9).toFixed(1)} ${(radius * 0.9).toFixed(1)} 0 0 1 ${ix2.toFixed(1)} ${iy2.toFixed(1)} Z`,
          fill: mawFill,
          opacity: (0.78 * opacity).toFixed(2),
        }),
      )
    }

    let bodyPathD
    if (clampedMouth <= 0.04) {
      bodyPathD = `M ${(cx - radius).toFixed(1)} ${cy.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 1 0 ${(cx + radius).toFixed(1)} ${cy.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 1 0 ${(cx - radius).toFixed(1)} ${cy.toFixed(1)} Z`
    } else {
      const startA = angleRad + clampedMouth
      const endA = angleRad - clampedMouth
      const sx = cx + Math.cos(startA) * radius
      const sy = cy + Math.sin(startA) * radius
      const ex = cx + Math.cos(endA) * radius
      const ey = cy + Math.sin(endA) * radius
      const largeArc = 2 * Math.PI - 2 * clampedMouth > Math.PI ? 1 : 0
      bodyPathD = `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${sx.toFixed(1)} ${sy.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 ${largeArc} 1 ${ex.toFixed(1)} ${ey.toFixed(1)} Z`
    }

    g.appendChild(
      svgEl('path', {
        d: bodyPathD,
        fill: pal.bodyFill,
        'fill-opacity': opacity.toFixed(2),
        stroke: pal.bodyStroke,
        'stroke-width': 2.2,
        'stroke-linejoin': 'round',
        filter: `drop-shadow(0 0 14px ${pal.pktGlow})`,
      }),
    )

    if (showHighlight && radius > 16) {
      g.appendChild(
        svgEl('path', {
          d: `M ${(cx - radius * 0.45).toFixed(1)} ${(cy - radius * 0.56).toFixed(1)} A ${(radius * 0.72).toFixed(1)} ${(radius * 0.72).toFixed(1)} 0 0 1 ${(cx + radius * 0.28).toFixed(1)} ${(cy - radius * 0.68).toFixed(1)}`,
          fill: 'none',
          stroke: 'rgba(255,255,255,0.45)',
          'stroke-width': Math.max(2, radius * 0.08).toFixed(1),
          'stroke-linecap': 'round',
        }),
      )
    }

    const eyeSign = Math.cos(angleRad) < 0 ? 1 : -1
    const eyeAng = angleRad + eyeSign * 0.92
    const ex = cx + Math.cos(eyeAng) * (radius * 0.46)
    const ey = cy + Math.sin(eyeAng) * (radius * 0.46)
    if (state.skin === 'cyber') {
      g.appendChild(
        svgEl('rect', {
          x: (ex - radius * 0.14).toFixed(1),
          y: (ey - radius * 0.06).toFixed(1),
          width: Math.max(6, radius * 0.28).toFixed(1),
          height: Math.max(3, radius * 0.12).toFixed(1),
          rx: 2,
          fill: '#ecfeff',
          stroke: '#0e7490',
          'stroke-width': 1,
        }),
      )
    } else if (state.skin === 'classic') {
      g.appendChild(svgEl('circle', { cx: ex.toFixed(1), cy: ey.toFixed(1), r: Math.max(2.6, radius * 0.11).toFixed(1), fill: '#18181b' }))
    } else {
      g.appendChild(
        svgEl('circle', {
          cx: ex.toFixed(1),
          cy: ey.toFixed(1),
          r: Math.max(2.6, radius * 0.11).toFixed(1),
          fill: '#fff5f7',
          stroke: '#880e2f',
          'stroke-width': 1,
        }),
      )
    }
  }

  function startPacManSwallow(capId, targetId, dropX, dropY) {
    const pal = getSkinPalette()
    const targetEl = getTargetEl(targetId)
    if (!targetEl || state.wrappedTargets.has(targetId) || state.swallowingTargets.has(targetId)) {
      return Promise.resolve()
    }
    const cap = state.capsules.find((c) => c.id === capId)
    if (!cap) return Promise.resolve()

    state.swallowingTargets.add(targetId)
    removeCapsule(capId)

    const cardBox = rectRel(targetEl, dom.rtPanel)
    const kind = targetEl.dataset.targetKind
    const fromLeft = dropX <= cardBox.cx
    const isWideCard = kind === 'provider' || cardBox.w > cardBox.h * 1.8

    if (isWideCard) {
      const pacR = clamp(cardBox.h * 0.72, 34, 54)
      const startX = fromLeft ? cardBox.x - 16 : cardBox.right + 16
      const endX = fromLeft ? cardBox.right - 8 : cardBox.x + 8
      const angle = fromLeft ? 0 : Math.PI

      const pelletFracs = [0.12, 0.27, 0.42, 0.58, 0.73, 0.88]
      const orderedFracs = fromLeft ? pelletFracs : [...pelletFracs].reverse()
      const pelletEls = orderedFracs.map((f) => {
        const px = cardBox.x + cardBox.w * f
        const p = svgEl('circle', {
          cx: px.toFixed(1),
          cy: cardBox.cy.toFixed(1),
          r: 4.2,
          fill: pal.pelletFill,
          stroke: pal.pelletStroke,
          'stroke-width': 1.5,
          filter: `drop-shadow(0 0 6px ${pal.pktGlow})`,
        })
        dom.fxSvg.appendChild(p)
        return { el: p, x: px, eaten: false }
      })

      const curtainRect = svgEl('rect', {
        x: (fromLeft ? cardBox.x - 6 : cardBox.right + 6).toFixed(1),
        y: (cardBox.y - 4).toFixed(1),
        width: 0,
        height: (cardBox.h + 8).toFixed(1),
        rx: 13,
        ry: 13,
        fill: pal.curtainFill,
        stroke: pal.curtainStroke,
        'stroke-width': 2.2,
        opacity: 0,
        filter: `drop-shadow(0 0 12px ${pal.aura})`,
      })
      dom.fxSvg.appendChild(curtainRect)

      const pacGroup = svgEl('g')
      dom.fxSvg.appendChild(pacGroup)

      const totalDur = 720
      const t0 = performance.now()
      let bite1 = false
      let bite2 = false

      return new Promise((resolve) => {
        function step(now) {
          const p = Math.min(1, (now - t0) / totalDur)
          if (p < 0.17) {
            const k = p / 0.17
            const ease = 1 - Math.pow(1 - k, 3)
            drawPacManSvg(pacGroup, dropX + (startX - dropX) * ease, dropY + (cardBox.cy - dropY) * ease, 28 + (pacR - 28) * ease, angle, 0.42 + 0.62 * ease, 0.9)
          } else if (p < 0.78) {
            const k = (p - 0.17) / 0.61
            const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
            const cx = startX + (endX - startX) * ease
            drawPacManSvg(pacGroup, cx, cardBox.cy, pacR, angle, 0.08 + 0.88 * Math.abs(Math.sin(k * Math.PI * 4.5)), 0.86)

            const leftEdge = cardBox.x - 6
            const rightEdge = cardBox.right + 6
            const curSpan = fromLeft ? clamp(cx - leftEdge, 0, cardBox.w + 12) : clamp(rightEdge - cx, 0, cardBox.w + 12)
            curtainRect.setAttribute('opacity', '1')
            curtainRect.setAttribute('x', (fromLeft ? leftEdge : rightEdge - curSpan).toFixed(1))
            curtainRect.setAttribute('width', curSpan.toFixed(1))

            if (k > 0.25 && !bite1) {
              bite1 = true
              targetEl.classList.remove('chomp-squish')
              void targetEl.offsetWidth
              targetEl.classList.add('chomp-squish')
            }
            if (k > 0.68 && !bite2) {
              bite2 = true
              targetEl.classList.remove('chomp-squish')
              void targetEl.offsetWidth
              targetEl.classList.add('chomp-squish')
            }
            for (const pel of pelletEls) {
              if (!pel.eaten && ((fromLeft && cx >= pel.x - 8) || (!fromLeft && cx <= pel.x + 8))) {
                pel.eaten = true
                if (pel.el.parentNode) pel.el.parentNode.removeChild(pel.el)
                spawnMicroParticles(pel.x, cardBox.cy, pal.particle, 4)
              }
            }
          } else {
            pelletEls.forEach((pel) => pel.el.parentNode && pel.el.parentNode.removeChild(pel.el))
            const k = (p - 0.78) / 0.22
            const ease = 1 - Math.pow(1 - k, 3)
            curtainRect.setAttribute('opacity', '1')
            curtainRect.setAttribute('x', (cardBox.x - 6).toFixed(1))
            curtainRect.setAttribute('width', (cardBox.w + 12).toFixed(1))
            const fadeAlpha = 0.86 * (1 - ease)
            if (fadeAlpha > 0.04) drawPacManSvg(pacGroup, endX, cardBox.cy, pacR * (1 - ease * 0.45), angle, 0.04, fadeAlpha, false)
            else pacGroup.innerHTML = ''
          }

          if (p < 1) {
            requestAnimationFrame(step)
          } else {
            if (curtainRect.parentNode) curtainRect.parentNode.removeChild(curtainRect)
            if (pacGroup.parentNode) pacGroup.parentNode.removeChild(pacGroup)
            pelletEls.forEach((pel) => pel.el.parentNode && pel.el.parentNode.removeChild(pel.el))
            targetEl.classList.remove('chomp-squish')
            state.swallowingTargets.delete(targetId)
            createWrappedShell(targetId, kind)
            spawnRipple(endX, cardBox.cy, 62, pal.ripple)
            resolve()
          }
        }
        requestAnimationFrame(step)
      })
    }

    const startX = fromLeft ? cardBox.x - 30 : cardBox.right + 30
    const angle = fromLeft ? 0 : Math.PI
    const giantR = Math.max(cardBox.w, cardBox.h) * 0.68
    const pelletXs = [cardBox.x + cardBox.w * 0.25, cardBox.cx, cardBox.x + cardBox.w * 0.75]
    const orderedPellets = fromLeft ? pelletXs : [...pelletXs].reverse()
    const pelletEls = orderedPellets.map((px) => {
      const p = svgEl('circle', {
        cx: px.toFixed(1),
        cy: cardBox.cy.toFixed(1),
        r: 4.5,
        fill: pal.pelletFill,
        stroke: pal.pelletStroke,
        'stroke-width': 1.5,
        filter: `drop-shadow(0 0 6px ${pal.pktGlow})`,
      })
      dom.fxSvg.appendChild(p)
      return { el: p, x: px, eaten: false }
    })

    const pacGroup = svgEl('g')
    dom.fxSvg.appendChild(pacGroup)
    const totalDur = 560
    const t0 = performance.now()
    let bite1Triggered = false
    let bite2Triggered = false

    return new Promise((resolve) => {
      function step(now) {
        const p = Math.min(1, (now - t0) / totalDur)
        if (p < 0.24) {
          const k = p / 0.24
          const ease = 1 - Math.pow(1 - k, 3)
          drawPacManSvg(pacGroup, dropX + (startX - dropX) * ease, dropY + (cardBox.cy - dropY) * ease, 28 + (giantR - 28) * ease, angle, 0.45 + 0.63 * ease, 0.88)
        } else if (p < 0.66) {
          const k = (p - 0.24) / 0.42
          const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
          const cx = startX + (cardBox.cx - startX) * ease
          drawPacManSvg(pacGroup, cx, cardBox.cy, giantR, angle, 0.08 + 0.94 * Math.abs(Math.sin(k * Math.PI * 2)), 0.84)
          if (k > 0.22 && !bite1Triggered) {
            bite1Triggered = true
            targetEl.classList.remove('chomp-squish')
            void targetEl.offsetWidth
            targetEl.classList.add('chomp-squish')
          }
          if (k > 0.68 && !bite2Triggered) {
            bite2Triggered = true
            targetEl.classList.remove('chomp-squish')
            void targetEl.offsetWidth
            targetEl.classList.add('chomp-squish')
          }
          for (const pel of pelletEls) {
            if (!pel.eaten && ((fromLeft && cx >= pel.x - 10) || (!fromLeft && cx <= pel.x + 10))) {
              pel.eaten = true
              if (pel.el.parentNode) pel.el.parentNode.removeChild(pel.el)
              spawnMicroParticles(pel.x, cardBox.cy, pal.particle, 4)
            }
          }
        } else {
          pelletEls.forEach((pel) => pel.el.parentNode && pel.el.parentNode.removeChild(pel.el))
          const k = (p - 0.66) / 0.34
          const ease = 1 - Math.pow(1 - k, 3)
          const curW = giantR * 2 + (cardBox.w + 14 - giantR * 2) * ease
          const curH = giantR * 2 + (cardBox.h + 14 - giantR * 2) * ease
          const curRx = giantR + (17 - giantR) * ease
          const fillAlpha = 0.78 * (1 - ease * 0.78)
          pacGroup.innerHTML = ''
          pacGroup.appendChild(
            svgEl('rect', {
              x: (cardBox.cx - curW / 2).toFixed(1),
              y: (cardBox.cy - curH / 2).toFixed(1),
              width: curW.toFixed(1),
              height: curH.toFixed(1),
              rx: curRx.toFixed(1),
              ry: curRx.toFixed(1),
              fill: `rgba(${pal.morphFillRgb}, ${fillAlpha.toFixed(2)})`,
              stroke: pal.curtainStroke,
              'stroke-width': (2.5 - 0.5 * ease).toFixed(2),
              filter: `drop-shadow(0 0 16px ${pal.pktGlow})`,
            }),
          )
        }

        if (p < 1) {
          requestAnimationFrame(step)
        } else {
          if (pacGroup.parentNode) pacGroup.parentNode.removeChild(pacGroup)
          pelletEls.forEach((pel) => pel.el.parentNode && pel.el.parentNode.removeChild(pel.el))
          targetEl.classList.remove('chomp-squish')
          state.swallowingTargets.delete(targetId)
          createWrappedShell(targetId, kind)
          spawnRipple(cardBox.cx, cardBox.cy, Math.max(cardBox.w, cardBox.h) * 0.78, pal.ripple)
          resolve()
        }
      }
      requestAnimationFrame(step)
    })
  }

  function createWrappedShell(targetId, kind, opts = {}) {
    if (state.wrappedTargets.has(targetId) || !dom.purgeLayer) return
    const targetEl = getTargetEl(targetId)
    if (!targetEl && !opts.silent) return

    const shellEl = document.createElement('div')
    shellEl.className = 'purge-shell' + (opts.silent ? '' : ' is-gulp-settle') + (kind === 'provider' ? ' is-provider-shell' : '')
    shellEl.dataset.targetId = targetId

    const targetMeta = opts.targetMeta || (kind === 'provider' ? getProviderByTargetId(targetId) : null)
    let crestText = 'PURGE · 下次对话生效'
    if (kind === 'hub') crestText = 'PURGE · 全局总路由'
    else if (kind === 'provider') crestText = `PURGE · ${targetMeta ? targetMeta.model : '指定模型'}`

    shellEl.innerHTML = `
      <div class="purge-shell-ring"></div>
      <div class="purge-shell-hit top" data-shell-hit="1"></div>
      <div class="purge-shell-hit bottom" data-shell-hit="1"></div>
      <div class="purge-shell-hit left" data-shell-hit="1"></div>
      <div class="purge-shell-hit right" data-shell-hit="1"></div>
      <div class="purge-shell-crest" data-shell-hit="1">
        <span>${escapeHtml(crestText)}</span>
        <button type="button" class="purge-shell-x" title="剥离释放 Purge 胶囊">×</button>
      </div>
    `
    dom.purgeLayer.appendChild(shellEl)
    const record = { targetId, kind, shellEl, targetMeta }
    state.wrappedTargets.set(targetId, record)
    syncWrappedClassStates()
    syncLayout()
    if (!opts.silent) setTimeout(() => shellEl.classList.remove('is-gulp-settle'), 360)
    bindShellEvents(record)

    if (!opts.silent && !opts.skipPersist) {
      persistRoutingState(`已寄生包裹 ${targetId === 'hub-magpie' ? 'Magpie 总路由' : targetMeta?.model || targetId}`)
    }
  }

  function releaseShellToCapsule(targetId, spawnX, spawnY, opts = {}) {
    const record = state.wrappedTargets.get(targetId)
    if (!record) return null
    if (record.shellEl && record.shellEl.parentNode) record.shellEl.parentNode.removeChild(record.shellEl)
    state.wrappedTargets.delete(targetId)
    syncWrappedClassStates()
    syncLayout()

    if (!opts.skipPersist) {
      persistRoutingState(`已剥离 ${targetId === 'hub-magpie' ? 'Magpie 总路由' : record.targetMeta?.model || targetId}`)
    }

    const targetEl = getTargetEl(targetId)
    let x = spawnX
    let y = spawnY
    if (x == null || y == null) {
      const box = targetEl ? rectRel(targetEl, dom.rtPanel) : { x: 140, cx: 140, cy: 200, bottom: 200 }
      if (targetId.startsWith('prov-')) {
        x = Math.max(64, box.x - 54)
        y = box.cy
      } else {
        x = box.cx
        y = Math.min(dom.rtPanel.getBoundingClientRect().height - 34, box.bottom + 34)
      }
    }
    const cap = createCapsule(x, y, { scaleX: 1.18, scaleY: 0.86 })
    const pal = getSkinPalette()
    if (cap) {
      setTimeout(() => setCapsulePos(cap, cap.x, cap.y, 0, 1, 1), 60)
      spawnRipple(x, y, 48, pal.ripple)
      spawnMicroParticles(x, y, pal.particle, 5)
    }
    return cap
  }

  function peelShell(targetId, pointerX, pointerY, pointerEvent = null) {
    const targetEl = getTargetEl(targetId)
    const box = targetEl ? rectRel(targetEl, dom.rtPanel) : { cx: pointerX, cy: pointerY }
    const cap = releaseShellToCapsule(targetId, pointerX, pointerY)
    if (!cap) return null
    spawnMicroParticles(box.cx, box.cy, getSkinPalette().particle, 6)
    if (pointerEvent) beginCapsuleDrag(cap, pointerEvent, true)
    return cap
  }

  /* =========================================================
     POINTER INTERACTIONS
     ========================================================= */
  let livePacGroup = null
  let liveBridgePath = null
  let targetCueEl = null

  function ensureDragOverlayHelpers() {
    const pal = getSkinPalette()
    if (!liveBridgePath) {
      liveBridgePath = svgEl('path', { fill: pal.bridgeFill, opacity: 0.88, filter: `drop-shadow(0 0 8px ${pal.aura})` })
      dom.fxSvg.appendChild(liveBridgePath)
    }
    if (!livePacGroup) {
      livePacGroup = svgEl('g')
      dom.fxSvg.appendChild(livePacGroup)
    }
    if (!targetCueEl) {
      targetCueEl = document.createElement('div')
      targetCueEl.className = 'target-cue'
      targetCueEl.style.display = 'none'
      dom.purgeLayer.appendChild(targetCueEl)
    }
  }

  function clearDragOverlayHelpers() {
    if (liveBridgePath && liveBridgePath.parentNode) liveBridgePath.parentNode.removeChild(liveBridgePath)
    liveBridgePath = null
    if (livePacGroup && livePacGroup.parentNode) livePacGroup.parentNode.removeChild(livePacGroup)
    livePacGroup = null
    if (targetCueEl && targetCueEl.parentNode) targetCueEl.parentNode.removeChild(targetCueEl)
    targetCueEl = null
    for (const el of getValidSwallowTargetEls()) el.classList.remove('hungry-target')
    for (const c of state.capsules) {
      c.el.classList.remove('is-merge-magnet', 'is-hidden-for-pacman')
      const hint = c.el.querySelector('.purge-cap-hint')
      if (hint) hint.remove()
    }
  }

  function beginCapsuleDrag(cap, e, alreadyMoved = false) {
    const pt = clientToRt(e.clientX, e.clientY)
    state.drag = {
      type: 'capsule',
      capId: cap.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastX: pt.x,
      offsetX: cap.x - pt.x,
      offsetY: cap.y - pt.y,
      moved: alreadyMoved,
      mergeTargetId: null,
      hoverTarget: null,
      pacRaf: 0,
    }
    if (alreadyMoved) {
      cap.el.classList.add('is-dragging')
      ensureDragOverlayHelpers()
      runDragPacManLoop()
    }
    try {
      cap.el.setPointerCapture(e.pointerId)
    } catch {}
  }

  function runDragPacManLoop() {
    if (!state.drag || state.drag.type !== 'capsule') return
    const d = state.drag
    const cap = state.capsules.find((c) => c.id === d.capId)
    if (!cap) return

    if (d.hoverTarget) {
      const box = d.hoverTarget.box
      const maxGap = d.hoverTarget.kind === 'provider' ? 32 : PACMAN_LOCK_GAP
      const prox = 1 - clamp(d.hoverTarget.dist / maxGap, 0, 1)
      const rad = 26 + prox * 8
      let aimX = box.cx
      const aimY = box.cy
      if (d.hoverTarget.kind === 'provider') {
        aimX = cap.x <= box.cx ? Math.min(box.right - 20, Math.max(cap.x + 48, box.x + 36)) : Math.max(box.x + 20, Math.min(cap.x - 48, box.right - 36))
      }
      const angle = Math.atan2(aimY - cap.y, aimX - cap.x)
      const mouth = 0.22 + 0.72 * Math.abs(Math.sin(performance.now() * 0.011))
      drawPacManSvg(livePacGroup, cap.x, cap.y, rad, angle, mouth, 0.96)
    } else if (livePacGroup) {
      livePacGroup.innerHTML = ''
    }
    d.pacRaf = requestAnimationFrame(runDragPacManLoop)
  }

  function bindCapsuleEvents(cap) {
    cap.el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.stopPropagation()
      cancelGuidedDemoIfUserInteracts()
      closeContextMenu()
      beginCapsuleDrag(cap, e, false)
    })
  }

  function bindShellEvents(record) {
    const closeBtn = record.shellEl.querySelector('.purge-shell-x')
    closeBtn.addEventListener('pointerdown', (e) => e.stopPropagation())
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      cancelGuidedDemoIfUserInteracts()
      releaseShellToCapsule(record.targetId)
    })

    record.shellEl.querySelectorAll('[data-shell-hit="1"]').forEach((hit) => {
      hit.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target === closeBtn) return
        e.stopPropagation()
        cancelGuidedDemoIfUserInteracts()
        closeContextMenu()
        state.drag = {
          type: 'shell-peel',
          targetId: record.targetId,
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          peeled: false,
        }
      })
    })
  }

  function wireGlobalEvents() {
    window.addEventListener('pointermove', (e) => {
      const d = state.drag
      if (!d) return

      if (d.type === 'shell-peel') {
        const dist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY)
        const record = state.wrappedTargets.get(d.targetId)
        if (!record) return
        if (!d.peeled) {
          const pullX = clamp((e.clientX - d.startClientX) * 0.45, -10, 10)
          const pullY = clamp((e.clientY - d.startClientY) * 0.45, -10, 10)
          record.shellEl.style.transform = `translate(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px) scale(1.03)`
          if (dist > PEEL_THRESHOLD) {
            d.peeled = true
            record.shellEl.style.transform = ''
            const pt = clientToRt(e.clientX, e.clientY)
            peelShell(d.targetId, pt.x, pt.y, e)
          }
        }
        return
      }

      if (d.type !== 'capsule') return
      const cap = state.capsules.find((c) => c.id === d.capId)
      if (!cap) return

      const moveDist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY)
      if (!d.moved && moveDist > DRAG_THRESHOLD) {
        d.moved = true
        cap.el.classList.add('is-dragging')
        ensureDragOverlayHelpers()
        runDragPacManLoop()
      }
      if (!d.moved) return

      const pt = clientToRt(e.clientX, e.clientY)
      const nx = pt.x + d.offsetX
      const ny = pt.y + d.offsetY
      const vx = clamp((nx - d.lastX) * 0.7, -14, 14)
      d.lastX = nx
      setCapsulePos(cap, nx, ny, vx, 1, 1)

      const targetHit = findNearestTarget(cap.x, cap.y, true)
      for (const el of getValidSwallowTargetEls()) {
        el.classList.toggle('hungry-target', !!targetHit && el === targetHit.el)
      }

      if (targetHit) {
        d.hoverTarget = targetHit
        d.mergeTargetId = null
        cap.el.classList.add('is-hidden-for-pacman')
        if (liveBridgePath) liveBridgePath.setAttribute('d', '')
        for (const other of state.capsules) {
          if (other.id !== cap.id) {
            other.el.classList.remove('is-merge-magnet')
            const h = other.el.querySelector('.purge-cap-hint')
            if (h) h.remove()
          }
        }
        targetCueEl.style.display = 'block'
        targetCueEl.style.left = `${targetHit.box.cx.toFixed(1)}px`
        targetCueEl.style.top = `${(targetHit.box.y - 10).toFixed(1)}px`
        if (targetHit.kind === 'hub') {
          targetCueEl.textContent = '松手吞噬 Magpie 总路由'
        } else if (targetHit.kind === 'provider') {
          const prov = getProviderByTargetId(targetHit.targetId)
          targetCueEl.textContent = `松手吞噬注入模型 · ${prov ? prov.model : ''}`
        } else {
          targetCueEl.textContent = '松手吞噬注入 Agent'
        }
        return
      }

      d.hoverTarget = null
      cap.el.classList.remove('is-hidden-for-pacman')
      if (targetCueEl) targetCueEl.style.display = 'none'

      let bestOther = null
      let bestOtherDist = Infinity
      for (const other of state.capsules) {
        if (other.id === cap.id) continue
        const dist = Math.hypot(other.x - cap.x, other.y - cap.y)
        if (dist < bestOtherDist) {
          bestOtherDist = dist
          bestOther = other
        }
      }

      for (const other of state.capsules) {
        if (other.id === cap.id) continue
        const close = bestOther && other.id === bestOther.id && bestOtherDist <= MERGE_ATTRACT_DIST
        other.el.classList.toggle('is-merge-magnet', close)
        const existingHint = other.el.querySelector('.purge-cap-hint')
        if (bestOther && other.id === bestOther.id && bestOtherDist <= MERGE_LOCK_DIST) {
          if (!existingHint) {
            const h = document.createElement('span')
            h.className = 'purge-cap-hint'
            h.textContent = '松手合并'
            other.el.appendChild(h)
          }
        } else if (existingHint) {
          existingHint.remove()
        }
      }

      if (bestOther && bestOtherDist <= MERGE_LOCK_DIST) {
        d.mergeTargetId = bestOther.id
        const waist = Math.max(0.28, 0.85 * (1 - bestOtherDist / (MERGE_LOCK_DIST * 1.4)))
        liveBridgePath.setAttribute('d', buildMetaballBridgePath(cap.x, cap.y, bestOther.x, bestOther.y, 14, 14, waist))
      } else {
        d.mergeTargetId = null
        if (liveBridgePath) liveBridgePath.setAttribute('d', '')
      }
    })

    window.addEventListener('pointerup', (e) => {
      const d = state.drag
      if (!d) return

      if (d.type === 'shell-peel') {
        const record = state.wrappedTargets.get(d.targetId)
        if (record) record.shellEl.style.transform = ''
        if (!d.peeled) {
          const now = performance.now()
          if (state.lastShellTap.targetId === d.targetId && now - state.lastShellTap.time < 320) {
            state.lastShellTap = { targetId: null, time: 0 }
            const targetEl = getTargetEl(d.targetId)
            if (targetEl && state.capsules.length < MAX_CAPSULES) {
              const box = rectRel(targetEl, dom.rtPanel)
              const isProv = d.targetId.startsWith('prov-')
              const spawnX = isProv ? Math.max(64, box.x - 54) : box.cx
              const spawnY = isProv ? box.cy : Math.min(dom.rtPanel.getBoundingClientRect().height - 32, box.bottom + 34)
              const spawned = createCapsule(spawnX, spawnY, { scaleX: 1.2, scaleY: 0.85 })
              if (spawned) {
                setTimeout(() => setCapsulePos(spawned, spawned.x, spawned.y, 0, 1, 1), 60)
                spawnRipple(spawned.x, spawned.y, 44, getSkinPalette().ripple)
              }
            }
          } else {
            state.lastShellTap = { targetId: d.targetId, time: now }
          }
        }
        state.drag = null
        return
      }

      if (d.type !== 'capsule') return
      if (d.pacRaf) cancelAnimationFrame(d.pacRaf)

      const cap = state.capsules.find((c) => c.id === d.capId)
      const hoverTarget = d.hoverTarget
      const mergeTargetId = d.mergeTargetId
      const moved = d.moved
      state.drag = null
      clearDragOverlayHelpers()

      if (!cap) return
      cap.el.classList.remove('is-dragging')
      setCapsulePos(cap, cap.x, cap.y, 0, 1, 1)

      if (!moved) {
        const now = performance.now()
        const dt = now - state.lastCapTap.time
        const dist = Math.hypot(e.clientX - state.lastCapTap.x, e.clientY - state.lastCapTap.y)
        if (state.lastCapTap.id === cap.id && dt < 320 && dist < 10) {
          state.lastCapTap = { id: null, time: 0, x: 0, y: 0 }
          splitCapsule(cap.id)
        } else {
          state.lastCapTap = { id: cap.id, time: now, x: e.clientX, y: e.clientY }
        }
        return
      }

      if (hoverTarget) startPacManSwallow(cap.id, hoverTarget.targetId, cap.x, cap.y)
      else if (mergeTargetId) mergeCapsules(cap.id, mergeTargetId)
    })

    window.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('#rt-ctx-menu')) closeContextMenu()
    })
  }

  /* =========================================================
     RIGHT-CLICK CONTEXT MENU (Historical Agents & Right Models)
     ========================================================= */
  function surfaceHistoricalAgent(agentId, withSwallow = false, originPt = null) {
    const meta = getAgentMeta(agentId)
    if (!meta) return Promise.resolve()

    let createdNew = false
    state.hiddenAgents.delete(meta.id)
    if (!state.surfacedAgents.has(meta.id)) {
      state.surfacedAgents.set(meta.id, { status: 'standby', emerging: true })
      createdNew = true
      renderAgents()
      syncLayout()
      if (!withSwallow) persistRoutingState(`已预显示 ${meta.name}`)
    }

    const agentEl = getTargetEl(meta.id)
    if (!agentEl || !withSwallow || state.wrappedTargets.has(meta.id) || state.swallowingTargets.has(meta.id)) {
      return Promise.resolve()
    }

    const box = rectRel(agentEl, dom.rtPanel)
    let cap = state.capsules[0]
    if (!cap) {
      const sx = originPt ? originPt.x : Math.min(dom.rtPanel.getBoundingClientRect().width - 60, box.right + 76)
      const sy = originPt ? originPt.y : box.cy
      cap = createCapsule(sx, sy)
    }
    const startDelay = createdNew ? 110 : 20
    return new Promise((resolve) => {
      setTimeout(() => {
        startPacManSwallow(cap.id, meta.id, cap.x, cap.y).then(resolve)
      }, startDelay)
    })
  }

  function removeStandbyAgent(agentId) {
    if (state.wrappedTargets.has(agentId)) releaseShellToCapsule(agentId, null, null, { skipPersist: true })
    state.surfacedAgents.delete(agentId)
    state.hiddenAgents.add(agentId)
    renderAgents()
    syncLayout()
    persistRoutingState('已隐藏待命 Agent 块')
  }

  function openContextMenu(clientX, clientY, contextInfo = {}) {
    if (!dom.ctxMenu || !dom.rtPanel) return
    const rtPt = clientToRt(clientX, clientY)
    const recordsHtml = state.agents
      .map((meta) => {
        const surfaced = state.surfacedAgents.get(meta.id)
        const wrapped = state.wrappedTargets.has(meta.id)
        let statusTag = '离线未显示'
        if (wrapped) statusTag = '已吞噬注入'
        else if (surfaced && surfaced.status === 'active') statusTag = '活跃中'
        else if (surfaced && surfaced.status === 'standby') statusTag = '已待命'

        let actionsHtml = ''
        if (!surfaced) {
          actionsHtml = `
            <button type="button" class="ctx-btn primary" data-act="preinject" data-agent="${escapeHtml(meta.id)}">预注入并显示</button>
            <button type="button" class="ctx-btn" data-act="show-only" data-agent="${escapeHtml(meta.id)}">仅显示块</button>
          `
        } else if (!wrapped) {
          actionsHtml = `
            <button type="button" class="ctx-btn primary" data-act="preinject" data-agent="${escapeHtml(meta.id)}">立刻注入</button>
            ${state.surfacedAgents.size > 1 ? `<button type="button" class="ctx-btn" data-act="hide-agent" data-agent="${escapeHtml(meta.id)}">隐藏</button>` : ''}
          `
        } else {
          actionsHtml = `<button type="button" class="ctx-btn" data-act="release-target" data-target="${escapeHtml(meta.id)}">释放注入</button>`
        }

        return `
          <div class="ctx-rec">
            <div class="ctx-rec-info">
              <span class="ctx-rec-dot" style="background:${escapeHtml(meta.color)};box-shadow:0 0 6px ${escapeHtml(meta.color)}"></span>
              <div class="ctx-rec-meta">
                <div class="ctx-rec-name">${escapeHtml(meta.name)}</div>
                <div class="ctx-rec-sub">${escapeHtml(meta.route)} · ${escapeHtml(meta.lastSeen)} · ${statusTag}</div>
              </div>
            </div>
            <div class="ctx-rec-btns">${actionsHtml}</div>
          </div>
        `
      })
      .join('')

    const extraActions = []
    if (contextInfo.providerTargetId && !state.wrappedTargets.has(contextInfo.providerTargetId)) {
      const prov = getProviderByTargetId(contextInfo.providerTargetId)
      extraActions.push(
        `<button type="button" class="ctx-action-item" data-act="swallow-provider" data-target="${escapeHtml(contextInfo.providerTargetId)}"><span>吞噬注入指定模型 · ${escapeHtml(prov ? prov.model : '')}</span><span>●</span></button>`,
      )
    }
    if (contextInfo.wrappedTargetId) {
      extraActions.push(
        `<button type="button" class="ctx-action-item" data-act="bud-shell" data-target="${escapeHtml(contextInfo.wrappedTargetId)}"><span>从此注入外壳分裂出新胶囊</span><span>+1</span></button>`,
      )
      extraActions.push(
        `<button type="button" class="ctx-action-item" data-act="release-target" data-target="${escapeHtml(contextInfo.wrappedTargetId)}"><span>剥离此目标的 Purge 注入</span><span>×</span></button>`,
      )
    }
    if (contextInfo.standbyAgentId) {
      extraActions.push(
        `<button type="button" class="ctx-action-item" data-act="hide-agent" data-agent="${escapeHtml(contextInfo.standbyAgentId)}"><span>移除预注入待命块</span><span>⌫</span></button>`,
      )
    }
    extraActions.push(`<button type="button" class="ctx-action-item" data-act="spawn-capsule"><span>在当前位置生成新 Purge 胶囊</span><span>●</span></button>`)

    dom.ctxMenu.innerHTML = `
      <div class="ctx-title">
        <span>历史 Agent 会话记录</span>
        <small>可提前显示并预注入</small>
      </div>
      <div class="ctx-records">${recordsHtml}</div>
      <div class="ctx-divider"></div>
      <div class="ctx-actions">${extraActions.join('')}</div>
    `

    dom.ctxMenu.classList.add('is-open')
    const rect = dom.ctxMenu.getBoundingClientRect()
    const mw = rect.width || 404
    const mh = rect.height || 360
    dom.ctxMenu.style.left = `${clamp(clientX, 10, window.innerWidth - mw - 10)}px`
    dom.ctxMenu.style.top = `${clamp(clientY, 10, window.innerHeight - mh - 10)}px`

    dom.ctxMenu.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        cancelGuidedDemoIfUserInteracts()
        const act = btn.dataset.act
        const agentId = btn.dataset.agent
        const targetId = btn.dataset.target
        closeContextMenu()
        if (act === 'preinject') {
          surfaceHistoricalAgent(agentId, true, rtPt)
        } else if (act === 'show-only') {
          surfaceHistoricalAgent(agentId, false, rtPt)
        } else if (act === 'hide-agent') {
          removeStandbyAgent(agentId)
        } else if (act === 'release-target') {
          releaseShellToCapsule(targetId)
        } else if (act === 'swallow-provider') {
          const el = getTargetEl(targetId)
          if (el && !state.wrappedTargets.has(targetId) && !state.swallowingTargets.has(targetId)) {
            const cap = state.capsules[0] || createCapsule(rtPt.x, rtPt.y)
            if (cap) startPacManSwallow(cap.id, targetId, cap.x, cap.y)
          }
        } else if (act === 'bud-shell') {
          const el = getTargetEl(targetId)
          if (el && state.capsules.length < MAX_CAPSULES) {
            const box = rectRel(el, dom.rtPanel)
            const isProv = targetId.startsWith('prov-')
            createCapsule(isProv ? Math.max(64, box.x - 54) : box.cx, isProv ? box.cy : Math.min(dom.rtPanel.getBoundingClientRect().height - 32, box.bottom + 34))
          }
        } else if (act === 'spawn-capsule') {
          if (state.capsules.length < MAX_CAPSULES) {
            createCapsule(rtPt.x, rtPt.y)
            spawnRipple(rtPt.x, rtPt.y, 40, getSkinPalette().ripple)
          }
        }
      })
    })
  }

  function closeContextMenu() {
    if (dom.ctxMenu) dom.ctxMenu.classList.remove('is-open')
  }

  /* =========================================================
     NEXT-TURN FLIGHT SIMULATION & AUTO-DEMO
     ========================================================= */
  function spawnFloatingCallout(x, y, text) {
    if (!dom.purgeLayer) return
    const el = document.createElement('div')
    el.className = 'purge-callout'
    el.style.left = `${x.toFixed(1)}px`
    el.style.top = `${y.toFixed(1)}px`
    el.textContent = text
    dom.purgeLayer.appendChild(el)
    setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 1600)
  }

  function flashShellBite(targetId) {
    const rec = state.wrappedTargets.get(targetId)
    if (!rec) return
    rec.shellEl.classList.remove('is-bite-flash')
    void rec.shellEl.offsetWidth
    rec.shellEl.classList.add('is-bite-flash')
    setTimeout(() => rec.shellEl.classList.remove('is-bite-flash'), 420)
  }

  function sendNextTurn(agentIdInput) {
    const agentId = agentIdInput || dom.agentSelect?.value || state.agents[0]?.id
    const agentMeta = getAgentMeta(agentId)
    if (!agentMeta || !state.providers.length) return Promise.resolve()

    const prevEntry = state.surfacedAgents.get(agentMeta.id)
    if (!prevEntry) {
      state.surfacedAgents.set(agentMeta.id, { status: 'active', emerging: true })
      renderAgents()
      syncLayout()
    } else if (prevEntry.status === 'standby') {
      prevEntry.status = 'active'
      renderAgents()
      syncLayout()
    }

    const avail = state.providers.filter((p) => !p.exhausted)
    const list = avail.length ? avail : state.providers
    const curIdx = list.findIndex((p) => p.id === state.pickedProviderKey)
    const pickedProv = list[(curIdx + 1) % list.length]
    state.pickedProviderKey = pickedProv.id
    renderProviders()
    syncLayout()

    const provTargetId = targetIdForProvider(pickedProv)
    const agentWrapped = state.wrappedTargets.has(agentMeta.id)
    const hubWrapped = state.wrappedTargets.has('hub-magpie')
    const provWrapped = state.wrappedTargets.has(provTargetId)
    const isInjected = agentWrapped || hubWrapped || provWrapped

    const reasons = []
    if (agentWrapped) reasons.push(`${agentMeta.name} 外壳`)
    if (hubWrapped) reasons.push('Magpie 总路由')
    if (provWrapped) reasons.push(`指定模型 (${pickedProv.model})`)
    const reason = reasons.join(' + ')

    state.turnCount += 1
    if (isInjected) state.purgeCount += 1

    const actionText = isInjected
      ? `${agentMeta.name} 发往 ${pickedProv.traceId}（系统提示词已被 Purge 改写）`
      : `${agentMeta.name} 路由至 ${pickedProv.traceId}（未附加 Purge，原生直通）`
    state.logs.unshift({
      turn: state.turnCount,
      injected: isInjected,
      reason,
      text: `第 ${state.turnCount} 轮：${actionText}`,
    })
    renderTraceAndCounters()

    const leg1 = state.wiresGeo.srcHub.get(agentMeta.id)
    const leg2 = state.wiresGeo.hubProv.get(pickedProv.id)
    if (!leg1 || !leg2) return Promise.resolve()

    const pal = getSkinPalette()
    const leg1Injected = agentWrapped
    const leg2Injected = isInjected
    const leg1Color = leg1Injected ? pal.pktColor : '#67c5ff'
    const leg2Color = leg2Injected ? pal.pktColor : '#67c5ff'
    const leg1Glow = leg1Injected ? pal.pktGlow : 'rgba(103,197,255,0.75)'
    const leg2Glow = leg2Injected ? pal.pktGlow : 'rgba(103,197,255,0.75)'

    const pkt = svgEl('circle', {
      r: leg1Injected ? 5.5 : 4.6,
      fill: leg1Color,
      stroke: '#ffffff',
      'stroke-width': 1.4,
      filter: `drop-shadow(0 0 8px ${leg1Glow})`,
    })
    const bird = svgEl('g')
    const birdPath = svgEl('path', {
      d: 'M -8 2 L -2 -2 L 4 -1 L -1 3 Z',
      fill: leg1Injected ? pal.birdFill : '#e0f2fe',
      opacity: 0.92,
    })
    bird.appendChild(birdPath)
    dom.skySvg.appendChild(bird)
    dom.skySvg.appendChild(pkt)

    const agentEl = getTargetEl(agentMeta.id)
    if (agentEl) {
      agentEl.classList.add('tick-hit')
      setTimeout(() => agentEl.classList.remove('tick-hit'), 440)
    }
    if (agentWrapped) flashShellBite(agentMeta.id)

    const dur1 = 360
    const dur2 = 460
    const t0 = performance.now()
    let midTriggered = false

    return new Promise((resolve) => {
      function step(now) {
        const elapsed = now - t0
        let pt
        if (elapsed <= dur1) {
          pt = bezierPoint(leg1.p0, leg1.p1, leg1.p2, leg1.p3, elapsed / dur1)
        } else {
          if (!midTriggered) {
            midTriggered = true
            dom.hubEl.classList.add('tick-hit')
            setTimeout(() => dom.hubEl.classList.remove('tick-hit'), 440)
            if (hubWrapped) flashShellBite('hub-magpie')
            pkt.setAttribute('r', leg2Injected ? '5.5' : '4.6')
            pkt.setAttribute('fill', leg2Color)
            pkt.setAttribute('filter', `drop-shadow(0 0 8px ${leg2Glow})`)
            birdPath.setAttribute('fill', leg2Injected ? pal.birdFill : '#e0f2fe')
            const hubBox = rectRel(dom.hubEl, dom.rtPanel)
            if (agentWrapped || hubWrapped) {
              spawnFloatingCallout(hubBox.cx, hubBox.y - 14, `PURGE 已生效 · 第 ${state.turnCount} 轮已注入`)
              spawnRipple(hubBox.cx, hubBox.cy, 56, pal.ripple)
            } else {
              spawnRipple(hubBox.cx, hubBox.cy, 44, '#67c5ff')
            }
          }
          pt = bezierPoint(leg2.p0, leg2.p1, leg2.p2, leg2.p3, Math.min(1, (elapsed - dur1) / dur2))
        }

        pkt.setAttribute('cx', pt.x.toFixed(1))
        pkt.setAttribute('cy', pt.y.toFixed(1))
        bird.setAttribute('transform', `translate(${(pt.x - 10).toFixed(1)}, ${(pt.y - 7).toFixed(1)})`)

        if (elapsed < dur1 + dur2) {
          requestAnimationFrame(step)
        } else {
          if (pkt.parentNode) pkt.parentNode.removeChild(pkt)
          if (bird.parentNode) bird.parentNode.removeChild(bird)
          const provEl = getTargetEl(provTargetId)
          if (provEl) {
            provEl.classList.add('tick-hit')
            setTimeout(() => provEl.classList.remove('tick-hit'), 420)
          }
          if (provWrapped) {
            flashShellBite(provTargetId)
            if (provEl) {
              const pBox = rectRel(provEl, dom.rtPanel)
              if (!(agentWrapped || hubWrapped)) {
                spawnFloatingCallout(pBox.cx, pBox.y - 10, `PURGE 已命中指定模型 · ${pickedProv.model}`)
              }
              spawnRipple(pBox.x + 14, pBox.cy, 58, pal.ripple)
            }
          }
          spawnMicroParticles(leg2.p3.x, leg2.p3.y, leg2Color, leg2Injected ? 7 : 4)
          resolve()
        }
      }
      requestAnimationFrame(step)
    })
  }

  function setDemoCaption(text, visible = true) {
    if (!dom.demoCaptionEl) return
    dom.demoCaptionText.textContent = text
    dom.demoCaptionEl.classList.toggle('is-visible', visible)
  }

  function cancelGuidedDemoIfUserInteracts() {
    if (!state.demoRunning) return
    state.demoToken += 1
    state.demoRunning = false
    if (dom.demoBtnLabel) dom.demoBtnLabel.textContent = '一键演示动效'
    document.getElementById('rt-btn-auto-demo')?.classList.remove('is-active')
    setDemoCaption('', false)
    clearDragOverlayHelpers()
  }

  function waitDemo(ms, token) {
    return new Promise((resolve) => setTimeout(() => resolve(state.demoToken === token), ms))
  }

  function animateGhostPacDrag(cap, toX, toY, durMs, token, targetHoverId = null) {
    const startX = cap.x
    const startY = cap.y
    const t0 = performance.now()
    cap.el.classList.add('is-dragging')
    const pacG = svgEl('g')
    dom.fxSvg.appendChild(pacG)

    return new Promise((resolve) => {
      function step(now) {
        if (state.demoToken !== token) {
          if (pacG.parentNode) pacG.parentNode.removeChild(pacG)
          cap.el.classList.remove('is-dragging', 'is-hidden-for-pacman')
          resolve(false)
          return
        }
        const t = Math.min(1, (now - t0) / durMs)
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
        const cx = startX + (toX - startX) * ease
        const cy = startY + (toY - startY) * ease
        setCapsulePos(cap, cx, cy, 0, 1, 1)

        if (targetHoverId) {
          const el = getTargetEl(targetHoverId)
          if (el) {
            const box = rectRel(el, dom.rtPanel)
            if (distToBox(cx, cy, box) <= PACMAN_LOCK_GAP) {
              el.classList.add('hungry-target')
              cap.el.classList.add('is-hidden-for-pacman')
              const angle = Math.atan2(box.cy - cy, box.cx - cx)
              drawPacManSvg(pacG, cx, cy, 30, angle, 0.25 + 0.7 * Math.abs(Math.sin(now * 0.012)), 0.96)
            }
          }
        }

        if (t < 1) {
          requestAnimationFrame(step)
        } else {
          if (pacG.parentNode) pacG.parentNode.removeChild(pacG)
          cap.el.classList.remove('is-dragging', 'is-hidden-for-pacman')
          for (const el of getValidSwallowTargetEls()) el.classList.remove('hungry-target')
          resolve(true)
        }
      }
      requestAnimationFrame(step)
    })
  }

  async function runGuidedDemo() {
    if (state.demoRunning) {
      cancelGuidedDemoIfUserInteracts()
      return
    }
    resetWorkspace(false, true)
    const token = ++state.demoToken
    state.demoRunning = true
    if (dom.demoBtnLabel) dom.demoBtnLabel.textContent = '停止演示'
    document.getElementById('rt-btn-auto-demo')?.classList.add('is-active')

    const cap0 = state.capsules[0]
    if (!cap0) return

    setDemoCaption('1/7 双击 Purge 胶囊：液态细胞分裂成两个')
    if (!(await waitDemo(450, token))) return
    const cap1 = await splitCapsule(cap0.id)
    if (state.demoToken !== token || !cap1) return

    setDemoCaption('2/7 拖动胶囊靠近：液态桥接合并回一个')
    if (!(await waitDemo(650, token))) return
    if (!(await animateGhostPacDrag(cap1, cap0.x, cap0.y, 480, token))) return
    await mergeCapsules(cap1.id, cap0.id)
    if (state.demoToken !== token) return

    setDemoCaption('3/7 再次双击分裂：准备注入多个节点')
    if (!(await waitDemo(520, token))) return
    const capExtra = await splitCapsule(cap0.id)
    if (state.demoToken !== token || !capExtra) return

    const firstAgentId = [...state.surfacedAgents.keys()][0] || state.agents[0]?.id
    if (firstAgentId && getTargetEl(firstAgentId)) {
      setDemoCaption('4/7 拖动胶囊至 Agent：吃豆人大嘴吞噬并包裹')
      if (!(await waitDemo(480, token))) return
      const agentBox = rectRel(getTargetEl(firstAgentId), dom.rtPanel)
      if (!(await animateGhostPacDrag(cap0, agentBox.cx - 42, agentBox.cy, 620, token, firstAgentId))) return
      await startPacManSwallow(cap0.id, firstAgentId, cap0.x, cap0.y)
      if (state.demoToken !== token) return
    }

    const secondAgent = state.agents.find((a) => a.id !== firstAgentId)
    if (secondAgent) {
      setDemoCaption(`5/7 预注入历史 ${secondAgent.name} + 剥离首个外壳`)
      if (!(await waitDemo(620, token))) return
      await surfaceHistoricalAgent(secondAgent.id, true)
      if (state.demoToken !== token) return
    }

    if (!(await waitDemo(520, token))) return
    const peeled = firstAgentId && state.wrappedTargets.has(firstAgentId) ? peelShell(firstAgentId) : state.capsules[0]
    if (!peeled || state.demoToken !== token) return

    const targetProv = state.providers.find((p) => !p.exhausted && p.id !== state.pickedProviderKey) || state.providers[0]
    if (targetProv) {
      const provTid = targetIdForProvider(targetProv)
      const provEl = getTargetEl(provTid)
      if (provEl) {
        setDemoCaption(`6/7 拖动胶囊至右侧指定模型 (${targetProv.model})：横向长廊吞噬包裹`)
        const pBox = rectRel(provEl, dom.rtPanel)
        if (!(await animateGhostPacDrag(peeled, pBox.x - 16, pBox.cy, 680, token, provTid))) return
        await startPacManSwallow(peeled.id, provTid, peeled.x, peeled.y)
        if (state.demoToken !== token) return
      }
    }

    setDemoCaption('7/7 发送下次对话：验证指定节点与指定模型注入！')
    if (!(await waitDemo(450, token))) return
    await sendNextTurn(firstAgentId)

    if (state.demoToken === token) {
      setDemoCaption('演示完成：状态已真实同步到插件路由配置！')
      await waitDemo(2600, token)
      if (state.demoToken === token) cancelGuidedDemoIfUserInteracts()
    }
  }

  function placeInitialCapsule() {
    if (!dom.rtPanel || !dom.hubEl) return
    const firstAgentId = [...state.surfacedAgents.keys()][0]
    const srcEl = firstAgentId ? getTargetEl(firstAgentId) : null
    const rtRect = dom.rtPanel.getBoundingClientRect()
    const hubBox = rectRel(dom.hubEl, dom.rtPanel)
    let x = hubBox.cx - 86
    let y = hubBox.bottom + 54
    if (srcEl) {
      const srcBox = rectRel(srcEl, dom.rtPanel)
      x = (srcBox.cx + hubBox.cx) * 0.5
      y = Math.min(rtRect.height - 90, Math.max(srcBox.bottom, hubBox.bottom) + 46)
    }
    if (!Number.isFinite(x) || x < 40) x = 220
    if (!Number.isFinite(y) || y < 40) y = 260
    createCapsule(x, y)
  }

  function resetWorkspace(clearDemo = true, skipPersist = false) {
    if (clearDemo) cancelGuidedDemoIfUserInteracts()
    closeContextMenu()
    clearDragOverlayHelpers()

    if (dom.purgeLayer) dom.purgeLayer.innerHTML = ''
    if (dom.fxSvg) dom.fxSvg.innerHTML = ''
    if (dom.skySvg) dom.skySvg.innerHTML = ''

    state.capsules = []
    clearAllWrappedShellsOnly()
    state.swallowingTargets.clear()
    state.hiddenAgents.clear()
    state.surfacedAgents.clear()

    for (const meta of state.agents) {
      if (meta._liveActive || meta.defaultOnStage) state.surfacedAgents.set(meta.id, { status: 'active' })
    }
    if (!state.surfacedAgents.size && state.agents.length) {
      state.surfacedAgents.set(state.agents[0].id, { status: 'active' })
    }

    if (!skipPersist) persistRoutingState('已重置路由寄生节点（已关闭指定注入）')

    renderAll()
    if (!dom.viewRouting?.hidden) {
      requestAnimationFrame(() => {
        syncLayout()
        placeInitialCapsule()
      })
    }
  }

  function syncSkinButtons() {
    document.querySelectorAll('[data-skin-val]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.skinVal === state.skin)
    })
  }

  let previewSkinToken = 0
  function previewSkinChomp() {
    if (!dom.fxSvg || !dom.hubEl) return
    const token = ++previewSkinToken
    const cap = state.capsules[0]
    const hubBox = rectRel(dom.hubEl, dom.rtPanel)
    const px = cap ? cap.x : hubBox.cx
    const py = cap ? cap.y : hubBox.bottom + 46
    if (cap) cap.el.classList.add('is-hidden-for-pacman')

    const prevG = svgEl('g')
    dom.fxSvg.appendChild(prevG)
    const dur = 620
    const t0 = performance.now()

    function step(now) {
      if (previewSkinToken !== token) {
        if (prevG.parentNode) prevG.parentNode.removeChild(prevG)
        if (cap) cap.el.classList.remove('is-hidden-for-pacman')
        return
      }
      const p = Math.min(1, (now - t0) / dur)
      const mouth = 0.04 + 0.9 * Math.abs(Math.sin(p * Math.PI * 2))
      drawPacManSvg(prevG, px, py, 34, 0, mouth, 0.98)
      if (p < 1) {
        requestAnimationFrame(step)
      } else {
        if (prevG.parentNode) prevG.parentNode.removeChild(prevG)
        if (cap) cap.el.classList.remove('is-hidden-for-pacman')
      }
    }
    requestAnimationFrame(step)
  }

  function wireControls() {
    dom.rtPanel?.addEventListener('contextmenu', (e) => {
      e.preventDefault()
      cancelGuidedDemoIfUserInteracts()
      const hitSrc = e.target.closest('.rt-src')
      const hitShell = e.target.closest('.purge-shell')
      const hitHub = e.target.closest('.rt-hub')
      const hitAcct = e.target.closest('.rt-acct')

      const ctxInfo = {}
      if (hitShell) ctxInfo.wrappedTargetId = hitShell.dataset.targetId
      else if (hitSrc && state.wrappedTargets.has(hitSrc.dataset.targetId)) ctxInfo.wrappedTargetId = hitSrc.dataset.targetId
      else if (hitHub && state.wrappedTargets.has('hub-magpie')) ctxInfo.wrappedTargetId = 'hub-magpie'
      else if (hitAcct && state.wrappedTargets.has(hitAcct.dataset.targetId)) ctxInfo.wrappedTargetId = hitAcct.dataset.targetId

      if (hitAcct) ctxInfo.providerTargetId = hitAcct.dataset.targetId
      if (hitSrc && hitSrc.classList.contains('standby')) ctxInfo.standbyAgentId = hitSrc.dataset.targetId
      openContextMenu(e.clientX, e.clientY, ctxInfo)
    })

    document.getElementById('rt-btn-mask')?.addEventListener('click', () => {
      state.accountsMasked = !state.accountsMasked
      document.body.classList.toggle('accounts-masked', state.accountsMasked)
      const label = document.getElementById('rt-mask-label')
      if (label) label.textContent = state.accountsMasked ? '账号已打码' : '显示完整账号'
      document.getElementById('rt-btn-mask')?.classList.toggle('is-on', state.accountsMasked)
    })

    document.getElementById('rt-btn-expand')?.addEventListener('click', () => {
      state.detailsExpanded = !state.detailsExpanded
      const label = document.getElementById('rt-expand-label')
      if (label) label.textContent = state.detailsExpanded ? '收起' : '展开'
      renderProviders()
      requestAnimationFrame(syncLayout)
    })

    document.getElementById('rt-btn-refresh')?.addEventListener('click', async () => {
      await hostApi?.reloadSnapshot?.()
      await hydrateFromHost()
      const hubBox = rectRel(dom.hubEl, dom.rtPanel)
      spawnRipple(hubBox.cx, hubBox.cy, 44, '#67c5ff')
    })

    document.getElementById('rt-btn-settings')?.addEventListener('click', () => {
      hostApi?.onOpenSettings?.('appearance')
    })

    document.getElementById('rt-active-persona-hint')?.addEventListener('click', () => {
      hostApi?.onOpenSettings?.('catalog')
    })

    dom.groupSelect?.addEventListener('change', () => {
      state.activeGroupId = dom.groupSelect.value
      hydrateFromHost()
    })

    document.getElementById('rt-btn-agents')?.addEventListener('click', () => {
      if (dom.viewRouting?.hidden) {
        hostApi?.onShowRouting?.()
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const r = dom.rtPanel.getBoundingClientRect()
            openContextMenu(r.left + 180, r.top + 140)
          })
        })
        return
      }
      const r = dom.rtPanel.getBoundingClientRect()
      openContextMenu(r.left + 180, r.top + 140)
    })

    document.getElementById('rt-btn-send-turn')?.addEventListener('click', () => {
      cancelGuidedDemoIfUserInteracts()
      if (dom.viewRouting?.hidden) {
        hostApi?.onShowRouting?.()
        requestAnimationFrame(() => {
          requestAnimationFrame(() => sendNextTurn(dom.agentSelect?.value))
        })
        return
      }
      sendNextTurn(dom.agentSelect?.value)
    })

    document.getElementById('rt-btn-auto-demo')?.addEventListener('click', () => {
      if (dom.viewRouting?.hidden) {
        hostApi?.onShowRouting?.()
        requestAnimationFrame(() => {
          requestAnimationFrame(() => runGuidedDemo())
        })
        return
      }
      runGuidedDemo()
    })

    document.getElementById('rt-btn-reset')?.addEventListener('click', () => {
      resetWorkspace(true, false)
    })

    document.querySelectorAll('[data-skin-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cancelGuidedDemoIfUserInteracts()
        const val = btn.dataset.skinVal
        state.skin = val
        document.documentElement.setAttribute('data-skin', val)
        syncSkinButtons()
        refreshCapsuleSkinIcons()
        renderProviders()
        syncLayout()
        if (!dom.viewRouting?.hidden) previewSkinChomp()
        persistRoutingState(`已切换皮肤为 ${getSkinPalette().name}`)
      })
    })

    document.querySelectorAll('[data-theme-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.themeManual = true
        const val = btn.dataset.themeVal
        document.documentElement.setAttribute('data-rt-theme', val)
        document.querySelectorAll('[data-theme-val]').forEach((b) => b.classList.toggle('is-active', b === btn))
        requestAnimationFrame(syncLayout)
      })
    })

    window.addEventListener('keydown', (e) => {
      if (dom.viewRouting?.hidden) return
      if (e.code === 'Space' && !e.target.closest('select, input, textarea, button')) {
        e.preventDefault()
        cancelGuidedDemoIfUserInteracts()
        sendNextTurn(dom.agentSelect?.value)
      } else if (e.key === 'Escape') {
        closeContextMenu()
        cancelGuidedDemoIfUserInteracts()
      }
    })

    if (typeof ResizeObserver !== 'undefined' && dom.rtStage) {
      const ro = new ResizeObserver(() => syncLayout())
      ro.observe(dom.rtStage)
    }
    window.addEventListener('resize', () => syncLayout())
  }

  function syncThemeFromHost() {
    if (state.themeManual) return
    const hostTheme = document.documentElement.dataset.theme
    const rtTheme = hostTheme === 'light' ? 'light' : 'twilight'
    document.documentElement.setAttribute('data-rt-theme', rtTheme)
    document.querySelectorAll('[data-theme-val]').forEach((b) => b.classList.toggle('is-active', b.dataset.themeVal === rtTheme))
  }

  function init(api) {
    hostApi = api
    if (initialized) {
      refresh()
      return
    }
    initialized = true
    bindDom()
    document.body.classList.add('accounts-masked')
    syncThemeFromHost()
    wireGlobalEvents()
    wireControls()
    hydrateFromHost().then(() => {
      requestAnimationFrame(() => {
        syncLayout()
        if (!state.capsules.length) placeInitialCapsule()
      })
    })
  }

  function refresh() {
    if (!initialized) return
    syncThemeFromHost()
    const opts = hostApi?.getOptions?.() || {}
    syncWrappedClassStates()
    renderTraceAndCounters()
    const sig = opts.routing ? JSON.stringify(opts.routing) : ''
    if (state.selfSaving || state.demoRunning || state.drag || state.swallowingTargets.size > 0 || sig === state.lastRoutingSig) {
      return
    }
    state.lastRoutingSig = sig
    applySavedRoutingState(opts)
    renderAll()
    if (!state.capsules.length) {
      requestAnimationFrame(placeInitialCapsule)
    }
  }

  function onViewShown() {
    if (!initialized) return
    requestAnimationFrame(() => {
      syncLayout()
      if (!state.capsules.length) placeInitialCapsule()
    })
  }

  globalThis.PurgeRouting = {
    init,
    refresh,
    onViewShown,
    hydrate: hydrateFromHost,
  }
})()
