// Página estática da tela do ticket do PACE, só com os tokens do produto.
// Serve para ver um tema antes de o publicar (scripts/preview.mjs). A geometria
// (raios, bordas, fontes) é a do produto e não muda com o tema.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets')

/**
 * Cores dos balões da conversa no PACE (globals.css). Não são tokens de tema:
 * ficam iguais em todos os temas da mesma base.
 */
export const FIXED_TOKENS = {
  light: { '--bubbleCli': '#E3EAFD', '--bubbleCliBd': '#B9CBF6', '--bubbleInt': '#E9EBEF', '--bubbleIntBd': '#D1D5DB' },
  dark: { '--bubbleCli': '#152C52', '--bubbleCliBd': '#2B4A80', '--bubbleInt': '#27272D', '--bubbleIntBd': '#3F3F46' },
}

/** @param {'light' | 'dark'} sidebarBase */
function logo(sidebarBase) {
  const file = sidebarBase === 'dark' ? 'trh-logo-short-dark-bg.svg' : 'trh-logo-short-light-bg.svg'
  return `data:image/svg+xml;base64,${readFileSync(join(ASSETS, file)).toString('base64')}`
}

/** @param {string} s */
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const ICONS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></symbol>
<symbol id="folder" viewBox="0 0 24 24"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></symbol>
<symbol id="list" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></symbol>
<symbol id="alert" viewBox="0 0 24 24"><path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/></symbol>
<symbol id="file" viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8"/></symbol>
<symbol id="bot" viewBox="0 0 24 24"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/></symbol>
<symbol id="code" viewBox="0 0 24 24"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></symbol>
<symbol id="device" viewBox="0 0 24 24"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></symbol>
<symbol id="lock" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></symbol>
<symbol id="shield" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></symbol>
<symbol id="moon" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></symbol>
<symbol id="pleft" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></symbol>
<symbol id="pright" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></symbol>
<symbol id="play" viewBox="0 0 24 24"><path d="m6 3 14 9-14 9V3z"/></symbol>
<symbol id="clip" viewBox="0 0 24 24"><path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6A4 4 0 1 1 18 8.8l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5"/></symbol>
<symbol id="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></symbol>
<symbol id="pr" viewBox="0 0 24 24"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/></symbol>
<symbol id="chevd" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="chevr" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol>
<symbol id="spark" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></symbol>
<symbol id="edit" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></symbol>
<symbol id="term" viewBox="0 0 24 24"><path d="m4 17 6-6-6-6M12 19h8"/></symbol>
<symbol id="check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></symbol>
<symbol id="retry" viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></symbol>
</defs></svg>`

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background-color:var(--bg);background-image:radial-gradient(var(--bg-dot) 1px,transparent 1px);background-size:22px 22px;color:var(--ink);font-size:14px;line-height:1.45;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;background:none;border:0}
.mono,code,.steps .num,.steps .nm{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace}
.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.i.sm{width:15px;height:15px}.i.xs{width:13px;height:13px}
.app{display:grid;grid-template-columns:256px minmax(0,1fr);height:100vh;overflow:hidden}

.side{display:flex;flex-direction:column;gap:16px;padding:22px 14px 16px;background:var(--side-bg);color:var(--side-ink);border-right:1px solid var(--side-bd);min-height:0;overflow:hidden}
.brand{padding:0 8px}.brand img{height:44px;display:block}
.prod{margin-top:8px;font-weight:800;font-size:11px;letter-spacing:.24em}
.tag{font-size:11.5px;color:var(--side-ink2);margin-top:1px}
.clientsel{display:flex;align-items:center;gap:10px;width:100%;padding:6px 10px 6px 6px;border:1px solid var(--side-bd);border-radius:999px;background:var(--side-hover);color:var(--side-ink);text-align:left}
.clientsel .mono-av{width:32px;height:32px;border-radius:999px;display:grid;place-items:center;font-weight:700;font-size:12px;background:var(--btn);color:var(--btnInk);flex:none}
.clientsel small{display:block;font-size:11px;color:var(--side-ink2);line-height:1.2}
.clientsel b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.clientsel .i{margin-left:auto;color:var(--side-ink2)}
.collapse{display:flex;align-items:center;gap:12px;min-height:38px;padding:0 12px;color:var(--side-ink2);font-weight:500;font-size:13.5px}
.nav{display:flex;flex-direction:column;gap:3px}
.nav a{display:flex;align-items:center;gap:12px;min-height:40px;padding:0 12px;border-radius:999px;color:var(--side-ink2);font-weight:500;font-size:14px}
.nav a.on{background:var(--nav-on);color:var(--nav-onInk);font-weight:700;box-shadow:0 0 0 1px var(--glow),0 0 22px var(--glow)}
.nav .count{margin-left:auto;min-width:26px;height:20px;padding:0 7px;border-radius:999px;display:grid;place-items:center;font-size:11.5px;font-weight:700;background:var(--red);color:var(--sf)}
.side-foot{margin-top:auto;display:flex;flex-direction:column;gap:10px}
.themebtn{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 14px;border:1px solid var(--side-bd);border-radius:999px;color:var(--side-ink2);font-weight:500;font-size:13.5px}
.user{display:flex;align-items:center;gap:10px;padding:4px}
.user .av{width:34px;height:34px;border-radius:999px;background:var(--side-hover);color:var(--side-ink);display:grid;place-items:center;font-weight:700;font-size:12px;border:1px solid var(--side-bd);flex:none}
.user b{display:block;font-size:13px}.user small{font-size:12px;color:var(--side-ink2)}

.main{display:flex;flex-direction:column;min-width:0;min-height:0}
.top{padding:18px 28px 0;border-bottom:1px solid var(--bd)}
.crumbs{font-size:12.5px;color:var(--ink3);display:flex;gap:6px;align-items:center}
.crumbs b{color:var(--ink);font-weight:600}
.titlebar{display:flex;align-items:flex-end;gap:16px;margin-top:12px}
.tleft{min-width:0}
.path{display:flex;align-items:center;gap:8px;color:var(--ink2);font-size:13px;font-weight:500;margin-bottom:8px;flex-wrap:wrap}
.key{font-size:12.5px;font-weight:700;padding:2px 8px;border-radius:10px;background:var(--hl);color:var(--hlInk);border:1px solid var(--hlBd)}
h1{font-size:30px;font-weight:700;letter-spacing:-.025em;line-height:1.05}
.actions{margin-left:auto;display:flex;gap:8px;flex:none}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--bd);background:var(--sf);color:var(--ink);font-weight:600;font-size:13px;white-space:nowrap}
.btn.sm{min-height:32px;padding:0 12px;font-size:12.5px}
.btn.ai{background:var(--ai-btn);color:var(--ai-btnInk);border-color:var(--ai-btnBd)}
.btn.primary{background:var(--btn);color:var(--btnInk);border-color:var(--btn);box-shadow:0 0 0 3px var(--glow),0 0 22px var(--glow)}
.btn.icon{padding:0;width:38px;justify-content:center}
.tabs{display:flex;gap:6px;margin-top:16px}
.tabs a{padding:10px 14px 11px;font-weight:600;color:var(--ink2);position:relative;font-size:13.5px;display:flex;align-items:center;gap:8px}
.tabs a.on{color:var(--ink)}
.tabs a.on::after{content:"";position:absolute;left:6px;right:6px;bottom:-1px;height:3px;background:var(--tab-bar);border-radius:3px 3px 0 0;box-shadow:0 0 12px var(--glow)}
.tcount{font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:var(--hl);color:var(--hlInk)}

.body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:22px;padding:18px 28px 20px}
.convo{display:flex;flex-direction:column;min-height:0;min-width:0}
.convo-bar{display:flex;align-items:center;gap:12px;padding-bottom:14px}
.seg{display:inline-flex;border:1px solid var(--bd);border-radius:999px;padding:3px;gap:2px;background:var(--sf)}
.seg button{padding:5px 12px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--ink2)}
.seg button.on{background:var(--hl);color:var(--hlInk)}
.seg .n{opacity:.65;margin-left:4px;font-weight:500}
.seg-lbl{font-size:12px;color:var(--ink3);font-weight:600}
.toggle{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink2);font-weight:500}
.sw{width:40px;height:24px;border-radius:999px;background:var(--btn);position:relative;flex:none}
.sw::after{content:"";position:absolute;right:4px;top:50%;transform:translateY(-50%);width:16px;height:16px;border-radius:50%;background:var(--btnInk)}
.thread{flex:1;min-height:0;overflow:hidden;padding:4px 10px 18px 2px;display:flex;flex-direction:column;gap:16px}
.msg,.agent{display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px}
.msg .av{width:34px;height:34px;border-radius:999px;display:grid;place-items:center;font-weight:700;font-size:12.5px;background:var(--sf3);color:var(--ink);border:1px solid var(--bd2)}
.mhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;margin-bottom:7px;min-height:24px}
.mhead b{font-weight:700}.mhead time{font-size:12px;color:var(--ink3)}
.bubble{padding:12px 15px;border-radius:16px;background:var(--bubbleInt);border:1px solid var(--bubbleIntBd);box-shadow:inset var(--bubble-rule-w) 0 0 var(--bubble-rule);font-size:13.5px;max-width:760px;color:var(--ink)}
.msg.client .av{background:var(--blueFill);color:#FFFFFF;border-color:var(--blueFill)}
.msg.client .bubble{background:var(--bubbleCli);border-color:var(--bubbleCliBd);box-shadow:inset var(--bubble-rule-w) 0 0 var(--blue)}
.events{list-style:none;margin-left:16px;padding:2px 0 2px 28px;border-left:1px solid var(--bd);display:flex;flex-direction:column;gap:9px;font-size:12.5px;color:var(--ink2)}
.events li{position:relative;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.events li::before{content:"";position:absolute;left:-33px;top:50%;transform:translateY(-50%);width:9px;height:9px;border-radius:50%;background:var(--btn);box-shadow:0 0 8px var(--glow)}
.events b{color:var(--ink);font-weight:700}.events time{color:var(--ink3);font-size:12px}
.events li.grp{color:var(--ink3)}
.st{font-weight:700;color:var(--ink);padding:0 6px;border-radius:6px;background:var(--sf2);border:1px solid var(--bd)}
.orb{position:relative;overflow:hidden;width:34px;height:34px;flex:none;border-radius:50%;background:radial-gradient(circle at 50% 115%,var(--orb-from),transparent 62%),var(--orb-to)}
.orb::before{content:"";position:absolute;inset:-25%;opacity:.45;background:conic-gradient(from 210deg,var(--orb-to),var(--orb-from),#FFFFFF,var(--orb-to))}
.orb::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.95) 0,rgba(255,255,255,.35) 10%,transparent 30%),radial-gradient(circle at 50% 50%,transparent 46%,rgba(0,0,0,.45) 78%)}
.orb.sm{width:20px;height:20px}
.steps-toggle{font-size:12.5px;color:var(--ink2);display:inline-flex;align-items:center;gap:4px;font-weight:600;padding:2px 0}
.proposal{margin-top:10px;border:1px solid var(--bd);border-radius:16px;background:var(--sf);overflow:hidden;max-width:760px}
.proposal .ph{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--bd);background:var(--sf2);font-size:13.5px}
.proposal .ph .chip{margin-left:auto}
.proposal .pb{padding:10px 14px 12px;display:flex;flex-direction:column;gap:7px}
.who{font-size:12px;color:var(--ink3);font-weight:600}
.file{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ink2)}
.diff{margin-left:auto;display:flex;gap:8px;font-weight:700}
.diff .a{color:var(--tealInk)}.diff .d{color:var(--redInk)}
.composer{margin-top:12px;background:var(--sf);border:1px solid var(--bd2);border-radius:16px;box-shadow:var(--shadow);padding:12px 12px 10px}
.composer .ph-text{min-height:50px;font-size:13.5px;color:var(--ink3)}
.cfoot{display:flex;align-items:center;gap:10px}
.hint{font-size:12px;color:var(--ink3);display:flex;align-items:center;gap:6px}
.hint code{font-size:11.5px;color:var(--ink2)}
.cfoot .btn.primary{margin-left:auto}

.chip{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;border:1px solid transparent;line-height:1}
.chip .dot{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 8px var(--glow)}
.c-fail{background:var(--redS);color:var(--redInk);border-color:var(--red)}
.c-ok{background:var(--tealS);color:var(--tealInk);border-color:var(--teal)}
.c-wait{background:transparent;color:var(--ink2);border-color:var(--bd2)}
.c-qa{background:var(--p-lilac);color:var(--ink);border-color:var(--bd2)}
.c-med{background:var(--p-peach);color:var(--warn);border-color:var(--bd2)}
.c-int{background:var(--intBg);color:var(--ink2);border-color:var(--bd2)}
.c-cl{background:var(--blueS);color:var(--blue);border-color:var(--blueFill)}

.panel{min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:16px;padding:2px 8px 20px 2px}
.ptabs{display:flex;gap:8px}
.ptabs button{position:relative;width:40px;height:40px;display:grid;place-items:center;border-radius:10px;border:1px solid var(--bd);background:var(--sf);color:var(--ink2)}
.ptabs button.on{background:var(--hl);color:var(--hlInk);border-color:var(--hlBd)}
.badge{position:absolute;top:-8px;right:-8px;min-width:19px;height:19px;padding:0 4px;border-radius:999px;background:var(--red);color:var(--sf);font-size:10.5px;font-weight:800;display:grid;place-items:center;border:1px solid var(--sf)}
.card{background:var(--sf);border:1px solid var(--bd);border-radius:16px;box-shadow:var(--shadow);padding:calc(16px + var(--card-stripe-h)) 18px 16px;position:relative;overflow:hidden}
.card::before{content:"";position:absolute;left:0;right:0;top:0;height:var(--card-stripe-h);background:var(--card-stripe)}
.card.fail{border-color:var(--red)}
.card.fail::before{background:var(--red)}
.chead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.chead h2{font-size:16px;font-weight:700}
.chead time{font-size:12px;color:var(--ink3);margin-left:auto}
.row{display:flex;align-items:center;gap:8px;font-size:13.5px}
.alias{font-size:12px;padding:1px 6px;border-radius:6px;background:var(--sf2);border:1px solid var(--bd);color:var(--ink2)}
.err{color:var(--redInk);font-size:13px;margin-top:8px;font-weight:500}
.cactions{display:flex;gap:8px;margin-top:14px}
.card.prev{padding:12px 18px}
.prev .sum{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13.5px}
.prev .n{margin-left:auto;font-size:12px;color:var(--ink3);font-weight:600}
.ctabs{display:flex;gap:14px;border-bottom:1px solid var(--bd);margin-bottom:12px}
.ctabs a{padding:6px 2px 8px;font-weight:700;font-size:13px;position:relative}
.ctabs a.on::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:var(--tab-bar);border-radius:3px 3px 0 0}
.meta{font-size:12.5px;color:var(--ink2);display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.card h3{font-size:12.5px;font-weight:700;margin:16px 0 8px;color:var(--ink)}
.steps{list-style:none;display:flex;flex-direction:column;gap:6px}
.steps li{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid var(--bd);border-radius:10px;background:var(--sf)}
.steps .num{width:24px;height:24px;border-radius:999px;display:grid;place-items:center;font-size:10.5px;font-weight:700;border:1px solid var(--bd2);color:var(--ink2);flex:none}
.steps .nm{font-size:12.5px;font-weight:500}
.steps .chip{margin-left:auto}
.steps li.fail{border-color:var(--red);background:var(--redS)}
.steps li.fail .num{background:var(--red);color:var(--sf);border-color:var(--red)}
.empty{font-size:12.5px;color:var(--ink3);padding:10px 12px;border:1px dashed var(--bd2);border-radius:10px}
`

/**
 * Monta a página.
 * @param {{ title: string, base: 'light' | 'dark', sidebarBase: 'light' | 'dark', tokens: Record<string, string> }} input
 *   tokens: já com os padrões da base e o tema por cima (valores validados pela gramática)
 */
export function renderPreview({ title, base, sidebarBase, tokens }) {
  const vars = Object.entries({ ...FIXED_TOKENS[base], ...tokens })
    .map(([k, v]) => `${k}:${v}`)
    .join(';')
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(title)}: prévia do tema</title>
<style>
:root{color-scheme:${base};${vars}}
${CSS}
</style>
</head>
<body>
${ICONS}
<div class="app">
  <aside class="side">
    <div class="brand">
      <img src="${logo(sidebarBase)}" alt="TRH">
      <div class="prod">PACE</div>
      <div class="tag">Plan, Assign, Check, Execute</div>
    </div>
    <div class="clientsel"><span class="mono-av">T-</span><span style="min-width:0"><small>Cliente</small><b>TRH - Agentic Fabric</b></span><svg class="i sm"><use href="#chevd"/></svg></div>
    <div class="collapse"><svg class="i"><use href="#pleft"/></svg>Recolher menu</div>
    <nav class="nav">
      <a><svg class="i"><use href="#globe"/></svg>Clientes</a>
      <a><svg class="i"><use href="#folder"/></svg>Projetos</a>
      <a class="on"><svg class="i"><use href="#list"/></svg>Tickets</a>
      <a><svg class="i"><use href="#alert"/></svg>Atenção<span class="count">37</span></a>
      <a><svg class="i"><use href="#file"/></svg>Conhecimento</a>
      <a><svg class="i"><use href="#bot"/></svg>IA</a>
      <a><svg class="i"><use href="#code"/></svg>Agentes de código</a>
      <a><svg class="i"><use href="#device"/></svg>Dispositivos</a>
      <a><svg class="i"><use href="#shield"/></svg>Hosts autorizados</a>
    </nav>
    <div class="side-foot">
      <div class="themebtn"><svg class="i"><use href="#moon"/></svg>Tema: ${esc(title)}</div>
      <div class="user"><span class="av">DB</span><span><b>Daniel Belini</b><small>daniel.belini@techremoteh…</small></span></div>
    </div>
  </aside>

  <main class="main">
    <header class="top">
      <div class="crumbs">PACE <span>/</span> <b>Tickets</b></div>
      <div class="titlebar">
        <div class="tleft">
          <div class="path">
            <span>PoC - Agentic Fabric</span><svg class="i xs"><use href="#chevr"/></svg>
            <span class="key mono">POC-2</span>
            <span class="chip c-qa">Ready for QA</span>
            <span class="chip c-med"><i class="dot"></i>Média</span>
          </div>
          <h1>Trigger na Account</h1>
        </div>
        <div class="actions">
          <span class="btn ai"><svg class="i sm"><use href="#spark"/></svg>Pedir ao agente</span>
          <span class="btn"><svg class="i sm"><use href="#term"/></svg>Abrir no terminal</span>
          <span class="btn"><svg class="i sm"><use href="#edit"/></svg>Editar</span>
          <span class="btn icon"><svg class="i sm"><use href="#pright"/></svg></span>
        </div>
      </div>
      <nav class="tabs">
        <a>Detalhes</a>
        <a class="on">Conversa <span class="tcount">14</span></a>
      </nav>
    </header>

    <div class="body">
      <section class="convo">
        <div class="convo-bar">
          <span class="seg-lbl">Mostrar</span>
          <div class="seg"><button class="on">Tudo<span class="n">14</span></button><button>Cliente<span class="n">1</span></button><button>Interno<span class="n">3</span></button></div>
          <span class="toggle">Mostrar eventos <span class="sw"></span></span>
        </div>

        <div class="thread">
          <article class="msg">
            <span class="av">R</span>
            <div>
              <header class="mhead"><b>Rogers</b><span class="chip c-int">Interno</span><time>01/12/2026, 18:57</time></header>
              <div class="bubble">Criar ou alterar a trigger existente para escrever um log de “Hello Folks”.</div>
            </div>
          </article>

          <ul class="events">
            <li><b>Rogers</b> mudou o status de <span class="st">Novo</span> para <span class="st">Triagem</span><time>· 18:57</time></li>
            <li>Disparado pela regra <b>«Fluxo Technical design»</b> ao entrar na etapa<time>· 18:57</time></li>
          </ul>

          <article class="agent">
            <span class="orb"></span>
            <div>
              <header class="mhead"><b>Análise técnica, Análise funcional, Aprovador da análise</b><span class="chip c-int">Interno</span><span class="chip c-ok"><svg class="i xs"><use href="#check"/></svg>Concluído</span><time>01/12/2026, 18:58</time></header>
              <span class="steps-toggle">3 passos <svg class="i xs"><use href="#chevr"/></svg></span>
            </div>
          </article>

          <ul class="events">
            <li class="grp">4 atualizações no ticket<time>· 18:58 – 19:00</time></li>
            <li><b>Rogers</b> mudou o status de <span class="st">Triagem</span> para <span class="st">Em andamento</span><time>· 19:01</time></li>
          </ul>

          <article class="msg client">
            <span class="av">MS</span>
            <div>
              <header class="mhead"><b>Marta Silva</b><span class="chip c-cl">Cliente · Jira</span><time>01/12/2026, 19:03</time></header>
              <div class="bubble">Consegue confirmar se o log também aparece na sandbox de QA antes de passarmos para UAT?</div>
            </div>
          </article>

          <article class="agent">
            <span class="orb"></span>
            <div>
              <header class="mhead"><b>Implementador Salesforce, Revisor de código</b><span class="chip c-int">Interno</span><span class="chip c-ok"><svg class="i xs"><use href="#check"/></svg>Concluído</span><time>01/12/2026, 19:01</time></header>
              <span class="steps-toggle">3 passos <svg class="i xs"><use href="#chevr"/></svg></span>
              <div class="proposal">
                <div class="ph"><span class="orb sm"></span><b>Abrir 1 PR com as alterações do plano.</b><span class="chip c-ok">Aprovada</span></div>
                <div class="pb">
                  <div class="who">Revisor de código propõe</div>
                  <div class="file mono"><svg class="i xs"><use href="#code"/></svg>force-app/main/default/triggers/AccountTrigger.trigger<span class="diff"><span class="a">+12</span><span class="d">−0</span></span></div>
                  <div class="file mono"><svg class="i xs"><use href="#code"/></svg>force-app/main/default/classes/AccountTriggerHandler.cls<span class="diff"><span class="a">+8</span><span class="d">−1</span></span></div>
                </div>
              </div>
            </div>
          </article>
        </div>

        <div class="composer">
          <div class="ph-text">Escrever nota interna…</div>
          <div class="cfoot">
            <span class="btn icon sm" style="width:32px"><svg class="i sm"><use href="#clip"/></svg></span>
            <span class="hint"><svg class="i xs"><use href="#lock"/></svg>Só o time vê · <code>@alias</code> chama um agente</span>
            <span class="btn primary">Salvar nota interna</span>
          </div>
        </div>
      </section>

      <aside class="panel">
        <div class="ptabs">
          <button class="on"><svg class="i"><use href="#list"/></svg></button>
          <button><svg class="i"><use href="#pr"/></svg><span class="badge">8</span></button>
          <button><svg class="i"><use href="#play"/></svg></button>
          <button><svg class="i"><use href="#clip"/></svg></button>
          <button><svg class="i"><use href="#clock"/></svg></button>
        </div>

        <section class="card fail">
          <div class="chead"><h2>Plano da equipe</h2><span class="chip c-fail"><i class="dot"></i>Falhou</span><time>Criado em 03/12/2026</time></div>
          <div class="row"><b>Planejador</b><code class="alias">planner</code><span class="chip c-fail">Falhou</span></div>
          <p class="err">O ambiente do agente falhou várias vezes seguidas e o pedido foi parado. Peça de novo ou fale com um administrador.</p>
          <div class="cactions"><span class="btn primary sm"><svg class="i xs"><use href="#retry"/></svg>Pedir de novo</span><span class="btn sm">Ver registro</span></div>
        </section>

        <section class="card prev"><div class="sum"><svg class="i sm"><use href="#chevr"/></svg>Planos e propostas anteriores<span class="n">2</span></div></section>

        <section class="card">
          <div class="chead"><h2>Quadro</h2></div>
          <div class="ctabs"><a class="on">Etapa sem nome</a></div>
          <div class="meta">Estado da etapa: <span class="chip c-fail">com erro</span> · Voltas: 0</div>
          <h3>Passos</h3>
          <ol class="steps">
            <li class="fail"><span class="num">01</span><span class="nm">planner</span><span class="chip c-fail">Falhou</span></li>
            <li><span class="num">02</span><span class="nm">approve_plan</span><span class="chip c-wait">Por começar</span></li>
            <li><span class="num">03</span><span class="nm">steps</span><span class="chip c-wait">Por começar</span></li>
            <li><span class="num">04</span><span class="nm">qa</span><span class="chip c-wait">Por começar</span></li>
            <li><span class="num">05</span><span class="nm">deliver</span><span class="chip c-wait">Por começar</span></li>
          </ol>
          <h3>Artefatos</h3>
          <p class="empty">Ainda não há artefatos nesta etapa.</p>
        </section>
      </aside>
    </div>
  </main>
</div>
</body>
</html>
`
}
