/* Nature Positive - the look of the game screen. */
export const CSS = `
.np{position:fixed;inset:0;z-index:250;background:#8fc4dc;color:#22301f;overflow:hidden;font-family:inherit;--paper:#fbf4e2;--edge:#8a6a3f;--ink:#22301f;--mute:#5d6b55;--go:#1f7a4d;--bad:#a93a24;--gold:#e8b23a}
.np *{box-sizing:border-box}
.np [hidden]{display:none!important}
.np-map{position:absolute;inset:0;outline:none}
.np-map:focus-visible{box-shadow:inset 0 0 0 4px #fff}
.np button{font:inherit;cursor:pointer}
.np button:disabled{cursor:not-allowed;opacity:.5}
.np button:focus-visible,.np textarea:focus-visible,.np summary:focus-visible{outline:3px solid #ffcc33;outline-offset:2px}
.np-top{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;pointer-events:none}
.np-top>*{pointer-events:auto}
.np-iconbtn,.np-view button{min-width:44px;min-height:44px;display:inline-flex;gap:6px;align-items:center;justify-content:center;border:2px solid var(--edge);border-radius:12px;background:var(--paper);color:var(--ink);padding:0 10px;box-shadow:0 3px 0 rgba(60,40,15,.35)}
.np-iconbtn.on{background:var(--go);color:#fff;border-color:#0f4a2d}
.np-iconbtn.year{font-weight:800;background:linear-gradient(#ffd96b,#f0b429)}
.np-view .gk-mute{background:var(--paper)!important;color:var(--ink)!important;border-color:var(--edge)!important}
.np-year,.np-stat{background:var(--paper);border:2px solid var(--edge);border-radius:12px;padding:4px 10px;min-height:44px;box-shadow:0 3px 0 rgba(60,40,15,.35);line-height:1.15}
.np-year{--p:0%;background:linear-gradient(90deg,#cfe8b0 var(--p),var(--paper) var(--p));min-width:104px}
.np b{font-weight:800}
.np small{display:block;font-size:.72rem;color:var(--mute)}
.np-stat{display:flex;gap:8px;align-items:center}
.np-stat b{display:block;font-size:1.02rem;font-variant-numeric:tabular-nums}
.np-stat__ic{color:var(--go);display:flex}
.np-time{display:flex;gap:4px;margin-left:auto}
.np-i{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--edge);background:#fff;color:var(--edge);font:italic 800 13px Georgia,serif!important;display:inline-flex;align-items:center;justify-content:center;padding:0;position:relative}
.np-i::after{content:"";position:absolute;inset:-9px}
.np-meters{position:absolute;top:62px;left:8px;display:flex;flex-direction:column;gap:6px;width:196px}
.np-meter{display:grid;grid-template-columns:30px 1fr auto;grid-template-rows:auto 7px;column-gap:8px;row-gap:3px;align-items:center;text-align:left;background:rgba(251,244,226,.96);border:2px solid var(--edge);border-radius:14px;padding:6px 10px 7px;color:var(--ink);box-shadow:0 3px 0 rgba(60,40,15,.35)}
.np-meter__ic{grid-row:1/3;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#8a6a12;color:#fff}
.np-meter.community .np-meter__ic{background:#9a4f22}.np-meter.nature .np-meter__ic{background:#1f7a4d}
.np-meter__t b{display:block;font-size:.88rem;line-height:1.1}
.np-meter__tag{font-weight:800;font-size:.82rem}
.np-meter.ok{background:#e4f6d6;border-color:var(--go)}
.np-meter__bar{grid-column:2/4;height:7px;background:#e3d8bd;border-radius:9px;overflow:hidden}
.np-meter__bar i{display:block;height:100%;background:var(--go);transition:width .5s}
.np-goods{position:absolute;top:62px;right:8px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;max-height:calc(100% - 330px);overflow:auto;scrollbar-width:none}
.np-good{display:grid;grid-template-columns:10px 36px auto;gap:6px;align-items:center;background:rgba(251,244,226,.94);border:1.5px solid var(--edge);border-radius:999px;padding:2px 10px;color:var(--ink);min-width:132px;text-align:left}
.np-good i,.np-trade i{width:10px;height:10px;border-radius:3px}
.np-good b{font-variant-numeric:tabular-nums;text-align:right}
.np-advisor{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--tray,170px) + 8px);width:min(640px,calc(100% - 16px));display:flex;gap:10px;align-items:center;background:rgba(24,44,30,.94);color:#fff;border:2px solid #ffd96b;border-radius:16px;padding:8px 10px 8px 14px;box-shadow:0 6px 18px rgba(0,0,0,.3)}
.np-advisor__k{font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:#ffd96b;font-weight:800;width:62px;flex:none;line-height:1.2}
.np-advisor__t{flex:1;font-size:.95rem;line-height:1.3}
.np-tray{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#5b4127,#3f2c19);border-top:3px solid #c59a55;padding:6px 8px 8px}
.np-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.np-tabs button{white-space:nowrap;border:2px solid #c59a55;border-radius:10px;background:transparent;color:#fff1d2;padding:0 14px;min-height:40px;font-weight:700}
.np-tabs button.on{background:var(--paper);color:var(--ink)}
.np-tabs .np-guidebtn{background:rgba(255,255,255,.08);position:relative}
.np-tabs .np-guidebtn:first-of-type{margin-left:auto}
.np-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#ffd96b;margin-left:6px}
.np-items{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px}
.np-item{flex:none;display:flex;align-items:center;gap:6px;background:var(--paper);border:3px solid #c59a55;border-radius:14px;padding:4px 8px 4px 4px}
.np-item.on{border-color:#2fbf71;background:#e4f6d6;box-shadow:0 0 0 2px #fff}
.np-item.poor .np-item__main{opacity:.55}
.np-item__main{border:0;background:none;color:var(--ink);text-align:left;min-height:56px;min-width:104px;max-width:190px;padding:2px 6px}
.np-item__main b{display:block;font-size:.9rem;line-height:1.15}
.np-brush{flex:none;border:3px dashed #c59a55;border-radius:14px;background:transparent;color:#fff1d2;min-width:76px}
.np-brush b{display:block}
.np-key{margin:4px 2px 0;color:#fff1d2;font-size:.8rem}
.np-view{position:absolute;right:8px;bottom:calc(var(--tray,170px) + 70px);display:flex;flex-direction:column;gap:6px}
.np-panel{position:absolute;right:8px;top:62px;bottom:calc(var(--tray,170px) + 70px);width:min(330px,calc(100% - 16px));background:var(--paper);border:3px solid var(--edge);border-radius:18px;display:flex;flex-direction:column;box-shadow:0 10px 30px rgba(0,0,0,.3);z-index:2}
.np-panel__head,.np-modal__head{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px 6px}
.np h2,.np h3,.np h4{margin:0;color:var(--ink);font-weight:800;line-height:1.2}
.np h2{font-size:1.3rem}.np h3{font-size:1.02rem;margin-top:6px}.np h4{font-size:.95rem}
.np p{margin:0;line-height:1.45}
.np-panel__body{overflow:auto;padding:4px 12px 12px;display:flex;flex-direction:column;gap:8px;font-size:.92rem}
.np-x{flex:none;width:40px;height:40px;border-radius:10px;border:2px solid var(--edge);background:#fff;color:var(--ink);display:flex;align-items:center;justify-content:center;padding:0}
.np-btn{min-height:44px;border:2px solid var(--edge);border-radius:12px;background:#fff;color:var(--ink);padding:6px 16px;font-weight:800;box-shadow:0 3px 0 rgba(60,40,15,.35);flex:none}
.np-btn.go{background:var(--go);border-color:#0f4a2d;color:#fff}
.np-btn.warn{background:#fff0ea;border-color:var(--bad);color:var(--bad)}
.np-btn.small{min-height:38px;padding:2px 12px;font-size:.85rem}
.np-btn.wide{width:100%;margin-top:12px}
.np-mono{font-size:.82rem;color:var(--mute)}
.np-warn{background:#fff3cf;border-left:5px solid var(--gold);padding:6px 10px;border-radius:8px;font-size:.9rem}
.np-warn.crit{background:#ffe1d8;border-color:var(--bad)}
.np-bar{display:grid;grid-template-columns:minmax(90px,1fr) 1.2fr auto;gap:8px;align-items:center;font-size:.82rem;margin:2px 0}
.np-bar__t{height:10px;background:#e3d8bd;border-radius:9px;overflow:hidden}
.np-bar__t i{display:block;height:100%}
.np-tags{display:flex;flex-wrap:wrap;gap:4px;list-style:none;margin:0;padding:0}
.np-tags li{background:#e9f3dc;border:1px solid #9dbd7c;border-radius:999px;padding:1px 9px;font-size:.78rem;margin:0}
.np-ladder{margin:0;padding:0 0 0 18px;font-size:.78rem}
.np-ladder li{margin:0}.np-ladder b{margin-right:5px}.np-ladder span{color:var(--mute)}
.np-toasts{position:absolute;top:62px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;width:min(440px,calc(100% - 430px));min-width:240px;pointer-events:none}
.np-toast{background:var(--paper);border:2px solid var(--edge);border-radius:12px;padding:6px 14px;font-size:.86rem;font-weight:700;box-shadow:0 4px 12px rgba(0,0,0,.25);animation:np-in .25s ease-out}
.np-toast.good{border-color:var(--go)}.np-toast.bad{border-color:var(--bad);background:#ffe9e2}.np-toast.gold{border-color:#b8860b;background:#fff0b8}
.np-tip{position:absolute;left:8px;bottom:calc(var(--tray,170px) + 70px);background:rgba(24,44,30,.9);color:#fff;border-radius:10px;padding:4px 10px;font-size:.82rem;pointer-events:none;max-width:60%}
.np-veil{position:absolute;inset:0;background:rgba(14,28,20,.55);display:flex;align-items:center;justify-content:center;padding:12px;z-index:5}
.np-modal{background:var(--paper);border:4px solid var(--edge);border-radius:22px;width:min(520px,100%);max-height:100%;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.4);animation:np-in .25s ease-out}
.np-modal.wide{width:min(780px,100%)}
.np-modal__body{overflow:auto;padding:4px 16px 12px;display:flex;flex-direction:column;gap:12px}
.np-modal__body>*{flex:none}
.np-modal__body>div{display:flex;flex-direction:column;gap:10px}
.np-modal__body>div.np-gates,.np-modal__body>div.np-charts,.np-modal__body>div.np-cards,.np-modal__body>div.np-snaps,.np-modal__body>div.np-opts{display:grid}
.np-modal__foot{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:8px 16px 14px}
.np-modal__foot:empty{display:none}
.np-photo{width:100%;max-height:230px;object-fit:cover;border-radius:14px;border:3px solid var(--edge)}
.np-opts{display:grid;gap:8px}
.np-opts.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.np-opt{text-align:left;min-height:48px;background:#fff;border:2px solid var(--edge);border-radius:12px;padding:8px 12px;color:var(--ink);box-shadow:0 3px 0 rgba(60,40,15,.25)}
.np-opt:hover:not(:disabled){background:#eef7e2}
.np-opt.picked{background:#d9efc4;border-color:var(--go);opacity:1!important}
.np-opt.no{background:#ffe1d8;animation:np-shake .35s}
.np-who{font-size:.74rem;text-transform:uppercase;letter-spacing:.08em;font-weight:800;color:var(--edge)}
.np-quote{font-size:1rem;background:#fff;border-radius:12px;padding:10px 12px}
.np-why{background:#e9f3dc;border-left:5px solid var(--go);border-radius:8px;padding:8px 12px}
.np-goals,.np-help,.np-gates ul,.np-species,.np-real,.np-time-line{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.np-goals li,.np-gates li{display:flex;gap:8px;margin:0;font-size:.9rem}
.np-goals i,.np-gates i{font-style:normal;font-weight:900;color:var(--bad)}
.np-goals li.done i,.np-gates li.done i{color:var(--go)}
.np-ch{border:2px solid #d8c79c;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:5px}
.np-ch.now{border-color:var(--go);background:#f0f9e6}
.np-help li,.np-real li,.np-time-line li{margin:0;font-size:.92rem}
.np-help b{display:block}
.np-gates{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.np-gates section{background:#fff0ea;border:2px solid var(--bad);border-radius:14px;padding:8px}
.np-gates section.ok{background:#e9f6dc;border-color:var(--go)}
.np-gates h3{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px}
.np-gates h3 em{font-size:.72rem;font-style:normal;margin-left:auto}
.np-gates li{font-size:.8rem}
.np-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.np-chart{margin:0;background:#fff;border-radius:12px;padding:6px 8px;font-size:.78rem;font-weight:700}
.np-chart svg{width:100%;height:auto;display:block}
.np-chart text{font-size:10px;fill:#5d6b55}
.np-snaps{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.np-snaps figure{margin:0;font-weight:800;text-align:center}
.np-snaps img{width:100%;border-radius:12px;border:3px solid var(--edge);display:block}
.np-species li{display:grid;grid-template-columns:56px 1fr auto;gap:10px;align-items:center;margin:0}
.np-species img{width:56px;height:56px;object-fit:cover;border-radius:12px}
.np-species em{font-style:normal;font-weight:900}.np-species em.up{color:var(--go)}.np-species em.down{color:var(--bad)}
.np-table{width:100%;border-collapse:collapse;font-size:.88rem}
.np-table caption{text-align:left;font-weight:800}
.np-table th{text-align:left;font-weight:600;padding:4px 6px;border-bottom:1px solid #ddceaa;text-transform:none;letter-spacing:0;background:none;color:var(--ink)}
.np-table td{text-align:right;font-weight:800;padding:4px 6px;border-bottom:1px solid #ddceaa;color:var(--ink);background:none}
.np-table td.neg{color:var(--bad)}
.np-trade{display:grid!important;grid-template-columns:1fr;gap:6px}
.np-trade>div{display:grid;grid-template-columns:12px 1fr auto auto;gap:4px 10px;align-items:center;background:#fff;border-radius:10px;padding:6px 10px}
.np-trade small{grid-column:2/3;grid-row:2}
.np-trade span{grid-column:3;grid-row:1/3;display:flex;gap:6px;align-items:center;font-size:.8rem}
.np-trade .np-btn{grid-column:4;grid-row:1/3}
.np-step{width:36px;height:36px;border-radius:9px;border:2px solid var(--edge);background:#fff;color:var(--ink);font-weight:900}
.np-pri{margin:0;padding-left:20px}
.np-pri li{margin:0 0 4px}
.np-pri li span{display:inline-block;min-width:180px}
.np-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.np-card{background:#fff;border:2px solid var(--edge);border-radius:14px;padding:6px;font-size:.78rem;display:flex;flex-direction:column;gap:4px}
.np-card img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px}
.np-card.locked img{filter:grayscale(1) blur(9px)}
.np-ideas details{background:#fff;border-radius:10px;padding:6px 10px;border:1.5px solid #d8c79c}
.np-ideas summary{cursor:pointer;font-weight:800;min-height:28px}
.np-ideas details.locked{opacity:.6}
.np-ideas details.locked p{display:none}
.np-q{display:flex;flex-direction:column;gap:5px;font-weight:800}
.np-text{width:100%;border:2px solid var(--edge);border-radius:12px;padding:8px 10px;font:inherit;background:#fff;color:var(--ink)}
.np-curve svg{width:100%;height:auto;background:#fff;border-radius:14px;color:#2b3a2a}
.np-trap{position:relative}
.np-trap img{width:100%;max-height:220px;object-fit:cover;border-radius:12px;filter:grayscale(1) contrast(1.15) brightness(.92);display:block}
.np-trap span{position:absolute;top:8px;left:10px;color:#ff6a55;font:800 12px ui-monospace,monospace}
.np-lede{font-size:1.05rem}
@media (min-width:761px){.np:has(.np-panel:not([hidden])) .np-view{right:346px}}
@media (min-width:761px) and (max-width:1150px){.np-top{gap:5px}.np-stat{padding:3px 6px;gap:5px}.np-stat__ic{display:none}.np-iconbtn{min-width:40px;padding:0 7px}.np-year{min-width:84px;padding:4px 7px}}
@keyframes np-in{from{transform:translateY(10px);opacity:0}}
@keyframes np-shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.np-modal .np-toast{animation:none}
[data-reduced-motion=on] .np *{animation:none!important;transition:none!important}
@media (max-width:760px){
  .np-panel:not([hidden]) ~ .np-goods{display:none}
  .np-meters .np-meter__t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;max-width:96px}.np-meter{min-width:0}
  .np-top{gap:4px;top:4px;left:4px;right:4px}
  .np-stat{padding:2px 6px;gap:4px;min-height:40px}.np-stat__ic{display:none}.np-stat small{display:none}.np-stat b{font-size:.86rem}
  .np-stat .np-i{width:20px;height:20px}
  .np-year{min-width:0;padding:2px 8px;min-height:40px}
  .np-time{margin-left:0}
  .np-iconbtn{min-width:40px;min-height:40px;padding:0 6px}
  .np-iconbtn.year span{display:none}
  .np-meters{top:96px;left:4px;right:4px;width:auto;flex-direction:row;gap:4px}
  .np-meter{flex:1;grid-template-columns:1fr auto;padding:3px 6px 5px}
  .np-meter__ic{display:none}.np-meter__t b{font-size:.74rem}.np-meter__t small{font-size:.62rem}.np-meter__bar{grid-column:1/3}
  .np-goods{top:172px;left:4px;right:4px;flex-direction:row;align-items:center;overflow-x:auto;max-height:none}
  .np-good{min-width:0;grid-template-columns:8px auto;flex:none;padding:1px 8px}.np-good small{display:none}.np-good i{width:8px;height:8px}
  .np-goods .np-i{flex:none}
  .np-advisor{padding:6px 8px 6px 10px;gap:6px}.np-advisor__k{display:none}.np-advisor__t{font-size:.82rem}
  .np-item__main{min-height:44px;min-width:88px;max-width:150px}.np-item__main b{font-size:.8rem}
  .np-tabs button{min-height:36px;padding:0 10px;font-size:.82rem}
  .np-tabs .np-guidebtn:first-of-type{margin-left:0}
  .np-view{right:4px}.np-view button{min-width:40px;min-height:40px}
  .np-view button:not(.gk-mute):nth-of-type(-n+3){display:none}
  .np-panel{top:auto;bottom:0;left:0;right:0;width:100%;max-height:62%;border-radius:18px 18px 0 0;z-index:4}
  .np-toasts{top:178px;width:calc(100% - 16px)}
  .np-tip{display:none}
  .np-gates,.np-charts{grid-template-columns:1fr}
  .np-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
  .np-veil{padding:6px}
  .np-trade>div{grid-template-columns:12px 1fr auto}
  .np-trade span{grid-column:2/3;grid-row:3}.np-trade .np-btn{grid-column:3;grid-row:1/4}
}
@media (max-height:520px) and (orientation:landscape){
  .np-meters{width:150px;top:54px}.np-meter__t small{display:none}
  .np-goods{display:none}
    .np-tray{padding:3px 6px}.np-items{padding:3px 2px}.np-item__main{min-height:36px}.np-item__main small{display:none}
  .np-tabs button{min-height:30px}
  .np-view{display:none}
  .np-panel{bottom:8px;top:54px;z-index:4}
}
`;
