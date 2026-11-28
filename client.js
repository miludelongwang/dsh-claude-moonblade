/**
 * Browser half of dsh-claude-moonblade.
 *
 * Registers a full-frame splash into the root `shell.overlay` slot: the
 * bundled Claude-desktop "moonlit sword maiden" intro, its two subtitles, a
 * skip control, an autoplay-safe sound control, a translucent looping
 * background, and a small crescent button that opens the plugin's settings.
 *
 * The videos come from the Host half over /dsh-claude-moonblade/media/. When
 * they cannot play (HEVC unsupported, 404, no origin, decode error) an
 * original vector scene takes over instead of leaving the user on a black
 * screen.
 */
window.__ModuleLoader__.load({
  id: 'dsh-claude-moonblade',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'claude.moonblade'
    const SETTINGS_KEY = 'dsh-claude-moonblade:v2'
    const MEDIA_BASE = '/dsh-claude-moonblade/media/'
    const FADE_START = 10.767
    const FADE_SECONDS = 1.2
    const SKIP_SECONDS = 0.9
    const DEFAULT_RESIDUAL_ALPHA = 0.1
    const DEFAULT_SETTINGS = {
      playIntro: true,
      loopBackground: true,
      residualAlpha: DEFAULT_RESIDUAL_ALPHA,
      introVolume: 1,
      muted: false,
    }
    const SUBTITLES = [
      { start: 4.087, end: 7.189, text: 'Under the moonlight... the blade awakens.' },
      { start: 8.281, end: 11.3, text: 'I am Claude. Ask me anything.' },
    ]

    const DICT = {
      en: {
        skip: 'Skip',
        sound: 'Enable sound',
        mute: 'Mute',
        settings: 'Settings',
        settingsTitle: 'Moonlit Sword Maiden',
        intro: 'Intro animation',
        loop: 'Looping background',
        opacity: 'Background opacity',
        volume: 'Intro volume',
        replay: 'Play again',
        turnOff: 'Turn off animation',
        close: 'Close settings',
        fallbackTitle: 'Under the moonlight',
        fallbackSub: 'the blade awakens',
      },
      zh: {
        skip: '跳过',
        sound: '开启声音',
        mute: '静音',
        settings: '设置',
        settingsTitle: '月下持剑少女',
        intro: '开屏动画',
        loop: '循环背景',
        opacity: '背景不透明度',
        volume: '开屏音量',
        replay: '重新播放',
        turnOff: '关闭动画',
        close: '关闭设置',
        fallbackTitle: '月下持剑',
        fallbackSub: '剑光初醒',
      },
    }

    function clamp(value, min, max, fallback) {
      const n = Number(value)
      if (!Number.isFinite(n)) return fallback
      return Math.min(max, Math.max(min, n))
    }

    function readSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY)
        if (!raw) return { ...DEFAULT_SETTINGS }
        const saved = JSON.parse(raw)
        return {
          playIntro: saved.playIntro !== false,
          loopBackground: saved.loopBackground !== false,
          residualAlpha: clamp(saved.residualAlpha, 0, 0.8, DEFAULT_SETTINGS.residualAlpha),
          introVolume: clamp(saved.introVolume, 0, 1, DEFAULT_SETTINGS.introVolume),
          muted: saved.muted === true,
        }
      } catch {
        return { ...DEFAULT_SETTINGS }
      }
    }

    function writeSettings(settings) {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      } catch {
        /* private mode or a full quota: keep the in-memory value only */
      }
    }

    function mediaUrl(name) {
      try {
        if (typeof window === 'undefined' || window.location.protocol === 'file:') return null
        const origin = window.location.origin
        if (!origin || origin === 'null') return null
        return origin + MEDIA_BASE + name
      } catch {
        return null
      }
    }

    const CSS = `
.cmb-root{position:absolute;inset:0;z-index:1;pointer-events:none;color:#fff}
.cmb-stage{position:absolute;inset:0;overflow:hidden;background:#04050a;isolation:isolate}
.cmb-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#04050a;opacity:1;transition:opacity .6s ease;z-index:1}
.cmb-video.is-hidden{opacity:0}
.cmb-video.is-loop{opacity:0;z-index:2}
.cmb-video.is-loop.is-visible{opacity:1}
.cmb-vignette{position:absolute;inset:0;z-index:3;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 42%,rgba(0,0,0,.34) 100%)}
.cmb-top{position:absolute;top:0;right:0;left:0;z-index:8;display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:16px 18px;pointer-events:none}
.cmb-chip{pointer-events:auto;appearance:none;border:1px solid rgba(255,255,255,.28);background:rgba(8,10,16,.52);color:rgba(255,255,255,.92);font:500 13px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;padding:9px 14px;border-radius:999px;cursor:pointer;backdrop-filter:blur(8px);transition:background .18s ease,border-color .18s ease,transform .18s ease}
.cmb-chip:hover{background:rgba(20,24,34,.78);border-color:rgba(255,255,255,.5);transform:translateY(-1px)}
.cmb-chip:focus-visible{outline:2px solid #d9bf8a;outline-offset:2px}
.cmb-subtitle{position:absolute;left:6%;right:6%;bottom:11%;z-index:7;pointer-events:none;text-align:center;color:#fff;font-family:Georgia,"Times New Roman","Songti SC",serif;font-style:italic;font-weight:400;letter-spacing:.01em;line-height:1.25;font-size:clamp(20px,2.7vw,44px);text-shadow:0 0 1px #000,0 0 2px #000,0 0 5px rgba(0,0,0,.9),0 8px 26px rgba(0,0,0,.75);opacity:1;transition:opacity .5s ease}
.cmb-subtitle.is-out{opacity:0}
.cmb-moon{position:absolute;right:16px;bottom:14px;z-index:9;width:32px;height:32px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.24);background:rgba(10,12,20,.6);color:#e8d7b0;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;opacity:.34;transition:opacity .18s ease,transform .18s ease,background .18s ease;backdrop-filter:blur(6px)}
.cmb-moon:hover,.cmb-moon:focus-visible{opacity:1;transform:translateY(-1px);background:rgba(22,24,34,.86)}
.cmb-moon:focus-visible{outline:2px solid #d9bf8a;outline-offset:2px}
.cmb-panel{position:absolute;right:16px;bottom:56px;z-index:10;width:302px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:14px 15px 13px;border-radius:14px;background:var(--dsw-alias-bg-base,#15161c);color:var(--dsw-alias-label-primary,#f3f3f4);border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.16));box-shadow:0 18px 48px rgba(0,0,0,.42);font:13px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;pointer-events:auto}
.cmb-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.cmb-panel-title{font-weight:600;font-size:13.5px;letter-spacing:.01em}
.cmb-iconbtn{appearance:none;border:0;background:transparent;color:inherit;opacity:.7;font-size:15px;line-height:1;padding:3px 5px;border-radius:6px;cursor:pointer}
.cmb-iconbtn:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.18))}
.cmb-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0}
.cmb-row-label{opacity:.92}
.cmb-switch{position:relative;width:34px;height:20px;flex:0 0 auto}
.cmb-switch input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
.cmb-track{position:absolute;inset:0;border-radius:999px;background:var(--dsw-alias-border-l2,rgba(127,127,127,.38));transition:background .18s ease;pointer-events:none}
.cmb-track::after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-label-primary,#fff);transition:transform .18s ease}
.cmb-switch input:checked+.cmb-track{background:#a8844e}
.cmb-switch input:checked+.cmb-track::after{transform:translateX(14px)}
.cmb-switch input:focus-visible+.cmb-track{outline:2px solid #d9bf8a;outline-offset:2px}
.cmb-slider{padding:7px 0 9px}
.cmb-slider-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px;font-size:12.5px;opacity:.9}
.cmb-slider-head b{font-weight:600;font-variant-numeric:tabular-nums;opacity:.95}
.cmb-range{width:100%;height:18px;margin:0;appearance:none;background:transparent;cursor:pointer}
.cmb-range::-webkit-slider-runnable-track{height:4px;border-radius:999px;background:var(--dsw-alias-border-l2,rgba(127,127,127,.38))}
.cmb-range::-webkit-slider-thumb{appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;background:#d9bf8a;border:2px solid var(--dsw-alias-bg-base,#15161c);box-shadow:0 0 0 1px rgba(217,191,138,.7)}
.cmb-range::-moz-range-track{height:4px;border-radius:999px;background:var(--dsw-alias-border-l2,rgba(127,127,127,.38))}
.cmb-range::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#d9bf8a;border:2px solid var(--dsw-alias-bg-base,#15161c)}
.cmb-actions{display:flex;gap:8px;margin-top:11px}
.cmb-btn{flex:1;appearance:none;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.32));background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12));color:inherit;font:inherit;padding:7px 8px;border-radius:8px;cursor:pointer;transition:background .18s ease}
.cmb-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.2))}
.cmb-btn:focus-visible,.cmb-iconbtn:focus-visible{outline:2px solid #d9bf8a;outline-offset:2px}
.cmb-btn.primary{border-color:rgba(217,191,138,.55);background:rgba(217,191,138,.16)}
.cmb-btn.primary:hover{background:rgba(217,191,138,.25)}
.cmb-fallback{position:absolute;inset:0;z-index:2;background:#05070e}
.cmb-fallback svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.cmb-fallback-copy{position:absolute;left:0;right:0;top:14%;z-index:3;text-align:center;pointer-events:none}
.cmb-fallback-title{margin:0;font-family:"Songti SC","Noto Serif SC",Georgia,serif;font-weight:500;letter-spacing:.22em;font-size:clamp(26px,4vw,60px);color:#f3e6c8;text-shadow:0 0 24px rgba(217,191,138,.35),0 8px 30px rgba(0,0,0,.8);animation:cmb-copy-in 2.2s ease both}
.cmb-fallback-sub{margin:10px 0 0;font-family:Georgia,serif;font-style:italic;font-size:clamp(13px,1.4vw,20px);color:rgba(243,230,200,.72);letter-spacing:.14em;animation:cmb-copy-in 2.2s .55s ease both}
.cmb-moon-halo{animation:cmb-halo 6.5s ease-in-out infinite;transform-origin:50% 50%}
.cmb-cloud-a{animation:cmb-drift 26s ease-in-out infinite alternate}
.cmb-cloud-b{animation:cmb-drift 34s ease-in-out infinite alternate-reverse}
.cmb-blade{stroke-dasharray:420;stroke-dashoffset:420;animation:cmb-blade 3.4s 1.1s ease forwards}
.cmb-ember{animation:cmb-ember 4.6s ease-in-out infinite}
.cmb-ember.b{animation-delay:1.1s}
.cmb-ember.c{animation-delay:2.2s}
.cmb-ember.d{animation-delay:3.1s}
@keyframes cmb-copy-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes cmb-halo{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.035)}}
@keyframes cmb-drift{from{transform:translateX(-18px)}to{transform:translateX(22px)}}
@keyframes cmb-blade{to{stroke-dashoffset:0}}
@keyframes cmb-ember{0%{opacity:0;transform:translateY(10px)}35%{opacity:.85}100%{opacity:0;transform:translateY(-58px)}}
@media (prefers-reduced-motion:reduce){.cmb-moon-halo,.cmb-cloud-a,.cmb-cloud-b,.cmb-blade,.cmb-ember,.cmb-fallback-title,.cmb-fallback-sub{animation:none}.cmb-blade{stroke-dashoffset:0}}
`

    function FallbackScene({ tr }) {
      return h(
        'div',
        { className: 'cmb-fallback', 'aria-hidden': 'true' },
        h(
          'svg',
          { viewBox: '0 0 1920 1080', preserveAspectRatio: 'xMidYMid slice' },
          h(
            'defs',
            null,
            h(
              'linearGradient',
              { id: 'cmbSky', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '0%', stopColor: '#070b1c' }),
              h('stop', { offset: '58%', stopColor: '#0b1230' }),
              h('stop', { offset: '100%', stopColor: '#05060d' }),
            ),
            h(
              'radialGradient',
              { id: 'cmbMoonGlow', cx: '50%', cy: '50%', r: '50%' },
              h('stop', { offset: '0%', stopColor: '#fff6d8', stopOpacity: '.95' }),
              h('stop', { offset: '35%', stopColor: '#f4dcae', stopOpacity: '.5' }),
              h('stop', { offset: '100%', stopColor: '#f4dcae', stopOpacity: '0' }),
            ),
            h(
              'linearGradient',
              { id: 'cmbHill', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '0%', stopColor: '#141a33' }),
              h('stop', { offset: '100%', stopColor: '#06070f' }),
            ),
          ),
          h('rect', { width: '1920', height: '1080', fill: 'url(#cmbSky)' }),
          h('circle', { className: 'cmb-moon-halo', cx: '1320', cy: '360', r: '260', fill: 'url(#cmbMoonGlow)' }),
          h('circle', { cx: '1320', cy: '360', r: '96', fill: '#f7eccf' }),
          h('circle', { cx: '1290', cy: '338', r: '18', fill: '#e9dcb9', opacity: '.5' }),
          h('circle', { cx: '1344', cy: '392', r: '12', fill: '#e9dcb9', opacity: '.38' }),
          h('g', { className: 'cmb-cloud-a', opacity: '.5' },
            h('ellipse', { cx: '420', cy: '690', rx: '360', ry: '34', fill: '#111933' }),
            h('ellipse', { cx: '620', cy: '724', rx: '260', ry: '22', fill: '#0d142a' }),
          ),
          h('g', { className: 'cmb-cloud-b', opacity: '.42' },
            h('ellipse', { cx: '1500', cy: '640', rx: '330', ry: '28', fill: '#111a36' }),
            h('ellipse', { cx: '1280', cy: '672', rx: '230', ry: '18', fill: '#0b1228' }),
          ),
          h('path', { d: 'M0 840 Q 260 742 520 818 T 1060 800 T 1580 826 T 1920 786 L 1920 1080 L 0 1080 Z', fill: 'url(#cmbHill)' }),
          h('path', { d: 'M0 938 Q 340 872 700 928 T 1260 918 T 1920 900 L 1920 1080 L 0 1080 Z', fill: '#080a14' }),
          h('g', { opacity: '.9' },
            h('ellipse', { cx: '934', cy: '1044', rx: '190', ry: '20', fill: '#070910' }),
            h('path', { d: 'M934 566 q 34 0 44 34 q 8 30 -4 58 l 46 156 l -52 26 l -18 -96 l -18 104 l -56 -14 l 34 -176 q -20 -34 -4 -66 q 12 -26 28 -26 Z', fill: '#0a0c16' }),
            h('path', { d: 'M902 640 q -70 78 -58 178 l 34 6 q 2 -92 54 -150 Z', fill: '#0b0e1a' }),
            h('circle', { cx: '936', cy: '548', r: '34', fill: '#0a0c16' }),
            h('path', { d: 'M912 556 q 18 -44 52 -18 q 10 10 4 24 q -16 -18 -34 -8 q -14 8 -22 2 Z', fill: '#141a2c' }),
            h('path', { className: 'cmb-blade', d: 'M868 742 L 736 512', stroke: '#f7e7bd', strokeWidth: '5', strokeLinecap: 'round', fill: 'none', opacity: '.95' }),
            h('path', { d: 'M862 752 L 848 716', stroke: '#c9a96a', strokeWidth: '10', strokeLinecap: 'round' }),
          ),
          h('circle', { className: 'cmb-ember', cx: '700', cy: '860', r: '4', fill: '#f4dcae', opacity: '.8' }),
          h('circle', { className: 'cmb-ember b', cx: '748', cy: '900', r: '3', fill: '#f4dcae', opacity: '.7' }),
          h('circle', { className: 'cmb-ember c', cx: '806', cy: '846', r: '3.5', fill: '#f4dcae', opacity: '.75' }),
          h('circle', { className: 'cmb-ember d', cx: '1018', cy: '884', r: '2.5', fill: '#f4dcae', opacity: '.6' }),
        ),
        h(
          'div',
          { className: 'cmb-fallback-copy' },
          h('p', { className: 'cmb-fallback-title' }, tr('fallbackTitle', 'Under the moonlight')),
          h('p', { className: 'cmb-fallback-sub' }, tr('fallbackSub', 'the blade awakens')),
        ),
      )
    }

    function Moonblade(props) {
      const t = typeof props.t === 'function' ? props.t : null
      const tr = useCallback(
        (key, fallback) => {
          if (t === null) return fallback
          try {
            const value = t(key)
            return value === undefined || value === null || value === key ? fallback : value
          } catch {
            return fallback
          }
        },
        [t],
      )

      const introUrl = useMemo(() => mediaUrl('intro.mp4'), [])
      const loopUrl = useMemo(() => mediaUrl('loop.mp4'), [])

      const [settings, setSettings] = useState(DEFAULT_SETTINGS)
      const [initialized, setInitialized] = useState(false)
      const [phase, setPhase] = useState('off')
      const [stageAlpha, setStageAlpha] = useState(1)
      const [fadeMs, setFadeMs] = useState(0)
      const [audioBlocked, setAudioBlocked] = useState(false)
      const [subIndex, setSubIndex] = useState(-1)
      const [panelOpen, setPanelOpen] = useState(false)

      const phaseRef = useRef(phase)
      const settingsRef = useRef(settings)
      const introRef = useRef(null)
      const loopRef = useRef(null)
      const skipRef = useRef(null)
      const moonRef = useRef(null)
      const panelCloseRef = useRef(null)
      const previousFocusRef = useRef(null)
      const loopFailedRef = useRef(false)
      const reducedMotionRef = useRef(false)
      const subRef = useRef(-1)
      const offTimerRef = useRef(0)
      const fallbackTimerRef = useRef(0)
      phaseRef.current = phase
      settingsRef.current = settings

      useEffect(() => {
        const saved = readSettings()
        setSettings(saved)
        const reduce =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        reducedMotionRef.current = reduce
        if (reduce) {
          setPhase('off')
          setInitialized(true)
          return
        }
        if (!saved.playIntro && !saved.loopBackground) {
          setPhase('off')
          setInitialized(true)
          return
        }
        if (saved.playIntro && introUrl !== null) {
          setStageAlpha(1)
          setFadeMs(0)
          setPhase('intro')
          setInitialized(true)
          return
        }
        if (saved.loopBackground && loopUrl !== null) {
          setStageAlpha(saved.residualAlpha)
          setPhase('loop')
          setInitialized(true)
          return
        }
        if (saved.playIntro) {
          setStageAlpha(1)
          setPhase('fallback')
          setInitialized(true)
          return
        }
        setPhase('off')
        setInitialized(true)
      }, [introUrl, loopUrl])

      const enterLoop = useCallback(
        (fade) => {
          if (loopUrl === null || loopFailedRef.current) {
            finishOff(typeof fade === 'number' ? fade : SKIP_SECONDS * 1000)
            return
          }
          if (introRef.current) introRef.current.pause()
          phaseRef.current = 'loop'
          setPhase('loop')
          setStageAlpha(clamp(settingsRef.current.residualAlpha, 0, 0.8, DEFAULT_RESIDUAL_ALPHA))
          setFadeMs(typeof fade === 'number' ? fade : FADE_SECONDS * 1000)
          setSubIndex(-1)
          subRef.current = -1
          setAudioBlocked(false)
        },
        [loopUrl],
      )

      const finishOff = useCallback((fade) => {
        const duration = typeof fade === 'number' ? fade : SKIP_SECONDS * 1000
        if (offTimerRef.current) window.clearTimeout(offTimerRef.current)
        if (introRef.current) introRef.current.pause()
        if (loopRef.current) loopRef.current.pause()
        setAudioBlocked(false)
        setSubIndex(-1)
        subRef.current = -1
        setStageAlpha(0)
        setFadeMs(duration)
        setPanelOpen(false)
        phaseRef.current = 'leaving'
        setPhase('leaving')
        offTimerRef.current = window.setTimeout(() => {
          offTimerRef.current = 0
          phaseRef.current = 'off'
          setPhase('off')
        }, duration + 60)
      }, [])

      const reveal = useCallback(() => {
        if (phaseRef.current !== 'intro') return
        phaseRef.current = 'residual'
        setPhase('residual')
        setStageAlpha(clamp(settingsRef.current.residualAlpha, 0, 0.8, DEFAULT_RESIDUAL_ALPHA))
        setFadeMs(FADE_SECONDS * 1000)
      }, [])

      const skip = useCallback(() => {
        if (fallbackTimerRef.current) {
          window.clearTimeout(fallbackTimerRef.current)
          fallbackTimerRef.current = 0
        }
        if (phaseRef.current === 'fallback') {
          if (settingsRef.current.loopBackground && loopUrl !== null) enterLoop(SKIP_SECONDS * 1000)
          else finishOff(SKIP_SECONDS * 1000)
          return
        }
        if (phaseRef.current !== 'intro' && phaseRef.current !== 'residual') return
        if (settingsRef.current.loopBackground && loopUrl !== null) enterLoop(SKIP_SECONDS * 1000)
        else finishOff(SKIP_SECONDS * 1000)
      }, [enterLoop, finishOff, loopUrl])

      const replay = useCallback(() => {
        if (offTimerRef.current) {
          window.clearTimeout(offTimerRef.current)
          offTimerRef.current = 0
        }
        if (fallbackTimerRef.current) {
          window.clearTimeout(fallbackTimerRef.current)
          fallbackTimerRef.current = 0
        }
        if (loopRef.current) loopRef.current.pause()
        if (introRef.current) {
          try {
            introRef.current.currentTime = 0
          } catch {
            /* not seekable yet; play() will start it from the beginning */
          }
        }
        setPanelOpen(false)
        setAudioBlocked(false)
        loopFailedRef.current = false
        setSettings((current) => {
          const next = { ...current, playIntro: true }
          settingsRef.current = next
          return next
        })
        setSubIndex(-1)
        subRef.current = -1
        setStageAlpha(1)
        setFadeMs(0)
        phaseRef.current = 'intro'
        if (introUrl === null) {
          phaseRef.current = 'fallback'
          setPhase('fallback')
          return
        }
        setPhase('intro')
      }, [introUrl])

      const turnOff = useCallback(() => {
        setPanelOpen(false)
        setSettings((current) => {
          const next = { ...current, playIntro: false, loopBackground: false }
          settingsRef.current = next
          return next
        })
        finishOff(700)
      }, [finishOff])

      const onIntroTime = useCallback(() => {
        const video = introRef.current
        if (video === null) return
        const time = video.currentTime
        let next = -1
        for (let i = 0; i < SUBTITLES.length; i += 1) {
          if (time >= SUBTITLES[i].start && time <= SUBTITLES[i].end) {
            next = i
            break
          }
        }
        if (subRef.current !== next) {
          subRef.current = next
          setSubIndex(next)
        }
        if (phaseRef.current === 'intro' && time >= FADE_START) reveal()
        if (Number.isFinite(video.duration) && video.duration > 0) {
          const remaining = video.duration - time
          if (remaining > 0 && remaining < 1.6) {
            const base = clamp(settingsRef.current.introVolume, 0, 1, 1)
            video.volume = Math.max(0, Math.min(1, base * (remaining / 1.6)))
          }
        }
      }, [reveal])

      const onIntroEnded = useCallback(() => {
        if (phaseRef.current !== 'intro' && phaseRef.current !== 'residual') return
        if (settingsRef.current.loopBackground && loopUrl !== null) enterLoop(FADE_SECONDS * 1000)
        else finishOff(FADE_SECONDS * 1000)
      }, [enterLoop, finishOff, loopUrl])

      const onIntroError = useCallback(() => {
        if (phaseRef.current === 'intro') {
          phaseRef.current = 'fallback'
          setPhase('fallback')
          setSubIndex(-1)
          subRef.current = -1
          return
        }
        if (phaseRef.current === 'residual') finishOff(600)
      }, [finishOff])

      const onLoopError = useCallback(() => {
        loopFailedRef.current = true
        setSettings((current) => ({ ...current, loopBackground: false }))
        if (phaseRef.current === 'loop') finishOff(700)
      }, [finishOff])

      useEffect(() => {
        if (!initialized) return undefined
        const video = introRef.current
        if (phase === 'intro' && video !== null) {
          const saved = settingsRef.current
          video.volume = clamp(saved.introVolume, 0, 1, 1)
          video.muted = saved.muted || audioBlocked
          const playing = video.play()
          if (playing && typeof playing.catch === 'function') {
            playing.catch(() => {
              if (phaseRef.current !== 'intro') return
              setAudioBlocked(true)
              video.muted = true
              const retry = video.play()
              if (retry && typeof retry.catch === 'function') {
                retry.catch(() => {
                  if (phaseRef.current === 'intro') {
                    phaseRef.current = 'fallback'
                    setPhase('fallback')
                  }
                })
              }
            })
          }
        }
        if (phase === 'loop') {
          const loop = loopRef.current
          if (loop !== null) {
            loop.currentTime = 0
            loop.muted = true
            loop.play().catch(() => finishOff(600))
          }
        }
        return undefined
      }, [phase, initialized, finishOff])

      useEffect(() => {
        const video = introRef.current
        if (video === null) return
        video.volume = clamp(settings.introVolume, 0, 1, 1)
        video.muted = settings.muted || audioBlocked
      }, [settings.introVolume, settings.muted, audioBlocked])

      useEffect(() => {
        if (!initialized) return
        writeSettings(settings)
      }, [settings, initialized])

      useEffect(() => {
        if (phase !== 'intro' && phase !== 'residual' && phase !== 'fallback') return undefined
        const onKey = (event) => {
          if (panelOpen) return
          if (event.defaultPrevented) return
          if (event.key !== 'Escape' && event.key !== ' ' && event.code !== 'Space') return
          const target = event.target
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
          event.preventDefault()
          skip()
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [phase, skip, panelOpen])

      useEffect(() => {
        if (!panelOpen) return undefined
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setPanelOpen(false)
          }
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [panelOpen])

      useEffect(() => {
        if (phase === 'intro') {
          previousFocusRef.current = document.activeElement
          const timer = window.setTimeout(() => {
            if (skipRef.current !== null) skipRef.current.focus({ preventScroll: true })
          }, 60)
          return () => window.clearTimeout(timer)
        }
        if (phase === 'residual' && document.activeElement === skipRef.current) {
          skipRef.current.blur()
        }
        return undefined
      }, [phase])

      useEffect(() => {
        if (panelOpen) {
          previousFocusRef.current = document.activeElement
          const timer = window.setTimeout(() => {
            if (panelCloseRef.current !== null) panelCloseRef.current.focus({ preventScroll: true })
          }, 0)
          return () => window.clearTimeout(timer)
        }
        const previous = previousFocusRef.current
        if (previous !== null && previous !== document.body && typeof previous.focus === 'function') {
          try {
            previous.focus({ preventScroll: true })
          } catch {
            /* the original target may be gone */
          }
        }
        return undefined
      }, [panelOpen])

      useEffect(() => {
        if (phase !== 'intro') return undefined
        const timer = window.setTimeout(() => {
          const video = introRef.current
          if (phaseRef.current !== 'intro' || video === null) return
          if (video.currentTime < 0.05 && video.readyState < 3) {
            phaseRef.current = 'fallback'
            setPhase('fallback')
          }
        }, 6000)
        return () => window.clearTimeout(timer)
      }, [phase])

      useEffect(() => {
        if (phase !== 'fallback') return undefined
        if (introRef.current) introRef.current.pause()
        const timer = window.setTimeout(() => {
          fallbackTimerRef.current = 0
          if (settingsRef.current.loopBackground && loopUrl !== null) enterLoop(FADE_SECONDS * 1000)
          else finishOff(FADE_SECONDS * 1000)
        }, 8000)
        fallbackTimerRef.current = timer
        return () => {
          window.clearTimeout(timer)
          fallbackTimerRef.current = 0
        }
      }, [phase, enterLoop, finishOff, loopUrl])

      useEffect(() => {
        const onVisibility = () => {
          if (document.visibilityState !== 'hidden') return
          if (phaseRef.current === 'intro' || phaseRef.current === 'residual' || phaseRef.current === 'fallback') {
            skip()
          }
        }
        document.addEventListener('visibilitychange', onVisibility)
        return () => document.removeEventListener('visibilitychange', onVisibility)
      }, [skip])

      useEffect(() => {
        return () => {
          if (offTimerRef.current) window.clearTimeout(offTimerRef.current)
          if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current)
          if (introRef.current) introRef.current.pause()
          if (loopRef.current) loopRef.current.pause()
        }
      }, [])

      const setResidual = (value) => {
        const alpha = clamp(value, 0, 0.8, DEFAULT_RESIDUAL_ALPHA)
        setSettings((current) => ({ ...current, residualAlpha: alpha }))
        if (phaseRef.current === 'loop' || phaseRef.current === 'residual') setStageAlpha(alpha)
      }

      const setVolume = (value) => {
        const volume = clamp(value, 0, 1, 1)
        if (volume > 0) {
          setAudioBlocked(false)
          setSettings((current) => ({ ...current, introVolume: volume, muted: false }))
        } else {
          setSettings((current) => ({ ...current, introVolume: 0, muted: true }))
        }
      }

      const toggleSound = () => {
        const video = introRef.current
        const on = !(settingsRef.current.muted || audioBlocked)
        if (on) {
          setSettings((current) => ({ ...current, muted: true }))
          if (video !== null) video.muted = true
          return
        }
        setAudioBlocked(false)
        setSettings((current) => ({ ...current, muted: false }))
        if (video !== null) {
          video.muted = false
          video.volume = clamp(settingsRef.current.introVolume, 0, 1, 1)
          video.play().catch(() => setAudioBlocked(true))
        }
      }

      const setLoopBackground = (enabled) => {
        setSettings((current) => ({ ...current, loopBackground: enabled }))
        if (!enabled) {
          // Turning the residual background off must not cut the still-playing intro.
          if (phaseRef.current === 'loop') finishOff(SKIP_SECONDS * 1000)
          return
        }
        if (phaseRef.current === 'off' && !reducedMotionRef.current && loopUrl !== null) {
          enterLoop(600)
        }
      }

      const hasStage = phase !== 'off'
      const interactive = phase === 'intro' || phase === 'fallback'
      const showSkip = phase === 'intro' || phase === 'residual' || phase === 'fallback'
      const showMoon = initialized && phase !== 'leaving'
      const showSubtitle = (phase === 'intro' || phase === 'residual') && subIndex >= 0 && subIndex < SUBTITLES.length

      return h(
        'div',
        { className: 'cmb-root', style: { pointerEvents: 'none' } },
        h('style', null, CSS),
        hasStage
          ? h(
              'div',
              {
                className: 'cmb-stage',
                style: {
                  opacity: stageAlpha,
                  transition: fadeMs > 0 ? `opacity ${fadeMs}ms ease` : 'none',
                  pointerEvents: interactive ? 'auto' : 'none',
                },
              },
              phase === 'intro' || phase === 'residual' || phase === 'fallback'
                ? h('video', {
                    ref: introRef,
                    className: 'cmb-video' + (phase === 'fallback' ? ' is-hidden' : ''),
                    src: introUrl || undefined,
                    preload: 'auto',
                    playsInline: true,
                    'aria-hidden': 'true',
                    tabIndex: -1,
                    onTimeUpdate: onIntroTime,
                    onEnded: onIntroEnded,
                    onError: onIntroError,
                  })
                : null,
              (phase === 'residual' || phase === 'loop') && loopUrl !== null
                ? h('video', {
                    ref: loopRef,
                    className: 'cmb-video is-loop' + (phase === 'loop' ? ' is-visible' : ''),
                    src: loopUrl,
                    preload: 'auto',
                    playsInline: true,
                    muted: true,
                    loop: true,
                    'aria-hidden': 'true',
                    tabIndex: -1,
                    onError: onLoopError,
                  })
                : null,
              h('div', { className: 'cmb-vignette' }),
              phase === 'fallback' ? h(FallbackScene, { tr }) : null,
            )
          : null,
        showSkip
          ? h(
              'div',
              { className: 'cmb-top' },
              phase === 'intro' || phase === 'residual'
                ? h(
                    'button',
                    { type: 'button', className: 'cmb-chip', onClick: toggleSound },
                    settings.muted || audioBlocked ? tr('sound', 'Enable sound') : tr('mute', 'Mute'),
                  )
                : null,
              h(
                'button',
                { ref: skipRef, type: 'button', className: 'cmb-chip', onClick: skip },
                tr('skip', 'Skip'),
              ),
            )
          : null,
        showSubtitle
          ? h(
              'div',
              { className: 'cmb-subtitle' + (subIndex < 0 ? ' is-out' : '') },
              SUBTITLES[subIndex].text,
            )
          : null,
        showMoon
          ? h(
              'button',
              {
                type: 'button',
                ref: moonRef,
                className: 'cmb-moon',
                'aria-label': tr('settings', 'Settings'),
                title: tr('settings', 'Settings'),
                'aria-haspopup': 'dialog',
                'aria-expanded': panelOpen ? 'true' : 'false',
                onClick: () => setPanelOpen((open) => !open),
              },
              h(
                'svg',
                { viewBox: '0 0 24 24', width: '17', height: '17', 'aria-hidden': 'true' },
                h('path', {
                  d: 'M16.4 3.1a9 9 0 1 0 4.5 15.5A9 9 0 0 1 16.4 3.1Z',
                  fill: 'currentColor',
                }),
                h('path', { d: 'M19.6 2.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z', fill: 'currentColor', opacity: '.8' }),
              ),
            )
          : null,
        panelOpen && showMoon
          ? h(
              'div',
              { className: 'cmb-panel', role: 'dialog', 'aria-label': tr('settingsTitle', 'Moonlit Sword Maiden') },
              h(
                'div',
                { className: 'cmb-panel-head' },
                h('div', { className: 'cmb-panel-title' }, tr('settingsTitle', 'Moonlit Sword Maiden')),
                h(
                  'button',
                  {
                    type: 'button',
                    ref: panelCloseRef,
                    className: 'cmb-iconbtn',
                    'aria-label': tr('close', 'Close settings'),
                    onClick: () => setPanelOpen(false),
                  },
                  '\u00d7',
                ),
              ),
              h(
                'div',
                { className: 'cmb-row' },
                h('span', { className: 'cmb-row-label' }, tr('intro', 'Intro animation')),
                h(
                  'span',
                  { className: 'cmb-switch' },
                  h('input', {
                    type: 'checkbox',
                    checked: settings.playIntro,
                    onChange: (event) => setSettings((current) => ({ ...current, playIntro: event.target.checked })),
                    'aria-label': tr('intro', 'Intro animation'),
                  }),
                  h('span', { className: 'cmb-track' }),
                ),
              ),
              h(
                'div',
                { className: 'cmb-row' },
                h('span', { className: 'cmb-row-label' }, tr('loop', 'Looping background')),
                h(
                  'span',
                  { className: 'cmb-switch' },
                  h('input', {
                    type: 'checkbox',
                    checked: settings.loopBackground,
                    onChange: (event) => setLoopBackground(event.target.checked),
                    'aria-label': tr('loop', 'Looping background'),
                  }),
                  h('span', { className: 'cmb-track' }),
                ),
              ),
              h(
                'div',
                { className: 'cmb-slider' },
                h(
                  'div',
                  { className: 'cmb-slider-head' },
                  h('span', null, tr('opacity', 'Background opacity')),
                  h('b', null, Math.round(settings.residualAlpha * 100) + '%'),
                ),
                h('input', {
                  className: 'cmb-range',
                  type: 'range',
                  min: '0',
                  max: '0.8',
                  step: '0.01',
                  value: settings.residualAlpha,
                  'aria-label': tr('opacity', 'Background opacity'),
                  onChange: (event) => setResidual(event.target.value),
                }),
              ),
              h(
                'div',
                { className: 'cmb-slider' },
                h(
                  'div',
                  { className: 'cmb-slider-head' },
                  h('span', null, tr('volume', 'Intro volume')),
                  h('b', null, Math.round(settings.introVolume * 100) + '%'),
                ),
                h('input', {
                  className: 'cmb-range',
                  type: 'range',
                  min: '0',
                  max: '1',
                  step: '0.01',
                  value: settings.introVolume,
                  'aria-label': tr('volume', 'Intro volume'),
                  onChange: (event) => setVolume(event.target.value),
                }),
              ),
              h(
                'div',
                { className: 'cmb-actions' },
                h('button', { type: 'button', className: 'cmb-btn primary', onClick: replay }, tr('replay', 'Play again')),
                h('button', { type: 'button', className: 'cmb-btn', onClick: turnOff }, tr('turnOff', 'Turn off animation')),
              ),
            )
          : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'claude-moonblade: dictionaries')
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'claude-moonblade', order: -100, locale: NS },
            Moonblade,
          ),
        )
      },
    }
  },
})
