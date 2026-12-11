/* Бланки и рабочие тетради: заполнение онлайн, печать, скачивание PDF.
   Подключается на всех платформах. Описания бланков — в отдельном файле blanks-<платформа>.js */
(function(){
  const LBL = {
    ru:{ pdf:"Скачать пустой бланк (PDF)", fill:"Заполнить онлайн", hide:"Свернуть", print:"Распечатать / сохранить в PDF", clear:"Очистить", saved:"Сохраняется автоматически на этом устройстве", ask:"Очистить все ответы в этом бланке?", draw:"Место для рисунка — нарисуйте на распечатке", photo:"Добавить картинку", pages:"стр.", wbook:"Рабочая тетрадь", blank:"Бланк" },
    kz:{ pdf:"Бос бланкіні жүктеу (PDF)", fill:"Онлайн толтыру", hide:"Жасыру", print:"Басып шығару / PDF-ке сақтау", clear:"Тазалау", saved:"Осы құрылғыда автоматты түрде сақталады", ask:"Осы бланкідегі барлық жауаптарды тазалау керек пе?", draw:"Сурет орны — басып шығарылған параққа салыңыз", photo:"Сурет қосу", pages:"бет", wbook:"Жұмыс дәптері", blank:"Бланк" },
    uz:{ pdf:"Бўш бланкани юклаб олиш (PDF)", fill:"Онлайн тўлдириш", hide:"Йиғиш", print:"Чоп этиш / PDF га сақлаш", clear:"Тозалаш", saved:"Шу қурилмада автоматик сақланади", ask:"Ушбу бланкадаги барча жавобларни тозалаш керакми?", draw:"Расм учун жой — чоп этилган варақда чизинг", photo:"Расм қўшиш", pages:"бет", wbook:"Иш дафтари", blank:"Бланка" }
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const L = (o, lang) => o == null ? "" : (typeof o === "string" ? o : (o[lang] || o.ru || ""));
  const defs = {};
  const store = {
    key: (ctx, id) => `blank:${ctx.prefix}:${ctx.user || "anon"}:${id}:${ctx.lang}`,
    get(ctx, id){ try { return JSON.parse(localStorage.getItem(this.key(ctx, id)) || "{}"); } catch(e) { return {}; } },
    set(ctx, id, v){ try { localStorage.setItem(this.key(ctx, id), JSON.stringify(v)); } catch(e) {} }
  };

  /* ---------- общие стили листа (и для экрана, и для печати) ---------- */
  function css(accent){
    return `
.bk-sheet{font-family:"Fira Sans",Arial,Helvetica,sans-serif;color:#23262b;background:#fff;}
.bk-page{position:relative;width:210mm;min-height:297mm;padding:14mm 15mm 16mm;box-sizing:border-box;background:#fff;page-break-after:always;break-after:page;}
.bk-page:last-child{page-break-after:auto;break-after:auto;}
.bk-head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ${accent};padding-bottom:5mm;margin-bottom:6mm;font-size:10pt;color:#6b7280;}
.bk-head b{color:${accent};letter-spacing:.5px;text-transform:uppercase;}
.bk-foot{position:absolute;left:15mm;right:15mm;bottom:8mm;font-size:8.5pt;color:#9aa1ab;display:flex;justify-content:space-between;}
.bk-title{font-size:20pt;margin:0 0 4mm;color:#23262b;font-weight:600;}
.bk-h{font-size:13pt;margin:6mm 0 2mm;color:${accent};font-weight:600;}
.bk-p{font-size:11pt;line-height:1.5;margin:0 0 3mm;}
.bk-lab{font-size:10.5pt;font-weight:600;margin:3mm 0 1mm;}
.bk-lines{display:block;width:100%;border:0;background:repeating-linear-gradient(to bottom,transparent 0,transparent calc(8mm - 1px),#c9ced6 calc(8mm - 1px),#c9ced6 8mm);font:inherit;font-size:11pt;line-height:8mm;padding:0 1mm;resize:none;color:#1f3b73;outline:none;box-sizing:border-box;}
.bk-line{display:block;width:100%;border:0;border-bottom:1px solid #c9ced6;height:8mm;font:inherit;font-size:11pt;color:#1f3b73;background:transparent;outline:none;}
.bk-scale{display:flex;gap:2mm;flex-wrap:wrap;margin:1mm 0 2mm;}
.bk-scale label{width:8mm;height:8mm;border:1.5px solid #9aa1ab;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10pt;cursor:pointer;}
.bk-scale input{display:none;}
.bk-scale input:checked+span{color:#fff;}
.bk-scale label.on{background:${accent};border-color:${accent};color:#fff;}
.bk-table{width:100%;border-collapse:collapse;font-size:10pt;margin:2mm 0 3mm;}
.bk-table th{background:${accent}22;border:1px solid #b7bec8;padding:2mm;text-align:left;font-weight:600;}
.bk-table td{border:1px solid #b7bec8;padding:0;height:9mm;}
.bk-table td input{width:100%;height:100%;border:0;font:inherit;padding:0 2mm;color:#1f3b73;background:transparent;outline:none;box-sizing:border-box;}
.bk-table td.fc{padding:0 2mm;font-weight:600;color:#4b5563;white-space:nowrap;width:1%;}
.bk-frame{border:1.5px dashed #9aa1ab;border-radius:4mm;margin:2mm 0 3mm;position:relative;display:flex;align-items:flex-end;justify-content:flex-end;}
.bk-frame span{font-size:8.5pt;color:#b0b6bf;padding:2mm 3mm;}
.bk-img{display:block;margin:2mm auto 3mm;max-width:100%;}
.bk-grid{display:grid;gap:3mm;margin:2mm 0 3mm;}
.bk-cell{border:1.5px solid #b7bec8;border-radius:3mm;padding:2mm 3mm;display:flex;flex-direction:column;box-sizing:border-box;}
.bk-cell b{font-size:10pt;color:${accent};}
.bk-cell textarea{flex:1;border:0;resize:none;font:inherit;font-size:10.5pt;color:#1f3b73;background:transparent;outline:none;margin-top:1mm;}
.bk-check{list-style:none;padding:0;margin:1mm 0 3mm;font-size:11pt;}
.bk-check li{display:flex;gap:3mm;align-items:center;margin:1.5mm 0;}
.bk-check input{width:5mm;height:5mm;}
.bk-cover{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;}
.bk-cover .bk-title{font-size:30pt;margin-top:20mm;}
.bk-cover .bk-sub{font-size:13pt;color:#6b7280;max-width:150mm;line-height:1.5;}
.bk-cover .bk-brand{margin-top:16mm;color:${accent};font-weight:600;letter-spacing:2px;text-transform:uppercase;}
.bk-name{margin-top:18mm;font-size:12pt;width:120mm;text-align:left;}
`;
  }

  /* ---------- построение листа ---------- */
  function itemHtml(it, k, lang, vals, mode){
    const v = vals[k] == null ? "" : vals[k];
    const ro = mode === "print" ? "readonly" : "";
    switch (it.t) {
      case "h": return `<div class="bk-h">${esc(L(it, lang))}</div>`;
      case "p": return `<p class="bk-p">${esc(L(it, lang))}</p>`;
      case "line": return `${it.label ? `<div class="bk-lab">${esc(L(it.label, lang))}</div>` : ""}<input class="bk-line" data-k="${k}" value="${esc(v)}" ${ro}>`;
      case "field": { const n = it.lines || 3;
        return `${it.label ? `<div class="bk-lab">${esc(L(it.label, lang))}</div>` : ""}<textarea class="bk-lines" data-k="${k}" rows="${n}" style="height:${n * 8}mm" ${ro}>${esc(v)}</textarea>`; }
      case "scale": { const a = it.from == null ? 0 : it.from, b = it.to == null ? 10 : it.to; let s = "";
        for (let i = a; i <= b; i++) s += `<label class="${String(v) === String(i) ? "on" : ""}" data-k="${k}" data-v="${i}">${i}</label>`;
        return `${it.label ? `<div class="bk-lab">${esc(L(it.label, lang))}</div>` : ""}<div class="bk-scale">${s}</div>`; }
      case "table": {
        const cols = it.cols.map(c => `<th>${esc(L(c, lang))}</th>`).join("");
        let rows = "";
        const n = it.rows || (it.first ? it.first.length : 5);
        for (let r = 0; r < n; r++) {
          const fc = it.first ? `<td class="fc">${esc(L(it.first[r], lang))}</td>` : "";
          const from = it.first ? 1 : 0;
          let cells = "";
          for (let c = from; c < it.cols.length; c++) { const kk = `${k}_${r}_${c}`; cells += `<td><input data-k="${kk}" value="${esc(vals[kk] || "")}" ${ro}></td>`; }
          rows += `<tr>${fc}${cells}</tr>`;
        }
        return `${it.label ? `<div class="bk-lab">${esc(L(it.label, lang))}</div>` : ""}<table class="bk-table"><tr>${cols}</tr>${rows}</table>`; }
      case "frame": return `${it.label ? `<div class="bk-lab">${esc(L(it.label, lang))}</div>` : ""}<div class="bk-frame" style="height:${it.h || 80}mm">${mode === "online" ? `<span>${esc(LBL[lang].draw)}</span>` : ""}</div>`;
      case "img": return `<img class="bk-img" src="${esc(it.src)}" style="${it.h ? `height:${it.h}mm;` : ""}${it.w ? `width:${it.w}mm;` : ""}" alt="">`;
      case "grid": {
        const cells = it.cells.map((c, i) => { const kk = `${k}_${i}`;
          return `<div class="bk-cell" style="${c.span ? `grid-column:span ${c.span};` : ""}${c.bg ? `background:${c.bg};` : ""}"><b>${esc(L(c, lang))}</b>${it.write === false ? "" : `<textarea data-k="${kk}" ${ro}>${esc(vals[kk] || "")}</textarea>`}</div>`; }).join("");
        return `<div class="bk-grid" style="grid-template-columns:repeat(${it.cols || 3},1fr);grid-auto-rows:${it.h || 50}mm">${cells}</div>`; }
      case "check": return `<ul class="bk-check">${it.items.map((c, i) => { const kk = `${k}_${i}`; return `<li><input type="checkbox" data-k="${kk}" ${vals[kk] ? "checked" : ""} ${mode === "print" ? "disabled" : ""}> ${esc(L(c, lang))}</li>`; }).join("")}</ul>`;
      case "cover": return `<div class="bk-title">${esc(L(it.title, lang))}</div><div class="bk-sub">${esc(L(it.sub, lang))}</div>${it.img ? `<img class="bk-img" src="${esc(it.img)}" style="height:90mm;margin-top:12mm">` : ""}<div class="bk-name">${esc(L(it.name, lang))}<input class="bk-line" data-k="${k}" value="${esc(v)}" ${ro}></div>`;
    }
    return "";
  }
  function sheetHtml(def, lang, vals, mode, ctx){
    const total = def.pages.length;
    return def.pages.map((pg, pi) => {
      const items = pg.items || pg;
      const cover = items[0] && items[0].t === "cover";
      return `<div class="bk-page ${cover ? "bk-cover" : ""}">
        ${cover ? "" : `<div class="bk-head"><b>${esc(ctx.brand)}</b><span>${esc(L(def.title, lang))}</span></div>`}
        ${pi === 0 && !cover ? `<div class="bk-title">${esc(L(def.title, lang))}</div>${def.intro ? `<p class="bk-p">${esc(L(def.intro, lang))}</p>` : ""}` : ""}
        ${items.map((it, i) => itemHtml(it, `${pi}_${i}`, lang, vals, mode)).join("")}
        <div class="bk-foot"><span>${esc(ctx.site || "")}</span><span>${total > 1 ? `${pi + 1} / ${total}` : ""}</span></div>
      </div>`;
    }).join("");
  }

  function printDoc(def, lang, vals, ctx){
    const base = location.href.replace(/[#?].*$/, "").replace(/[^/]*$/, "");
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><base href="${base}"><title>${esc(L(def.title, lang))}</title>
<style>@page{size:A4;margin:0}html,body{margin:0;background:#fff}${css(ctx.accent)}</style></head>
<body><div class="bk-sheet">${sheetHtml(def, lang, vals, "print", ctx)}</div>
<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`;
  }

  /* ---------- блок в материале ---------- */
  function mount(el){
    const id = el.dataset.blank, def = defs[id];
    const ctx = window.BLANKS_CTX ? window.BLANKS_CTX() : { lang:"ru", prefix:"x", brand:"", accent:"#2bb3a6", site:"" };
    const lang = ctx.lang, T = LBL[lang] || LBL.ru;
    if (!def) { el.innerHTML = ""; return; }
    const pdf = `media/blanks/${id}_${lang}.pdf`;
    el.innerHTML = `<div class="bk-box">
      <div class="bk-actions">
        <a class="btn" href="${pdf}" target="_blank" rel="noopener" download>📄 ${esc(T.pdf)}</a>
        <button class="btn ghost" data-act="toggle">✍️ ${esc(T.fill)}</button>
      </div>
      <div class="bk-online" hidden>
        <div class="bk-actions"><button class="btn" data-act="print">🖨️ ${esc(T.print)}</button><button class="btn ghost" data-act="clear">${esc(T.clear)}</button></div>
        <p class="muted" style="margin:6px 0 10px;font-size:13px">${esc(T.saved)}</p>
        <div class="bk-scroll"><div class="bk-sheet bk-screen"></div></div>
      </div></div>`;
    if (!document.getElementById("bk-style")) {
      const st = document.createElement("style"); st.id = "bk-style";
      st.textContent = css(ctx.accent) + `
.bk-box{margin:14px 0 22px}.bk-actions{display:flex;gap:10px;flex-wrap:wrap}.bk-actions .btn{text-decoration:none}
.bk-scroll{overflow-x:auto;border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.25)}
.bk-screen .bk-page{width:100%;max-width:210mm;min-height:auto;margin:0 auto 6px;padding:7mm 6mm 14mm}
.bk-screen .bk-foot{position:static;margin-top:6mm}
@media (min-width:900px){.bk-screen .bk-page{padding:12mm 14mm 14mm}}`;
      document.head.appendChild(st);
    }
    const sheet = el.querySelector(".bk-screen");
    let vals = store.get(ctx, id);
    const draw = () => { sheet.innerHTML = sheetHtml(def, lang, vals, "online", ctx); };
    draw();
    sheet.addEventListener("input", e => { const k = e.target.dataset.k; if (!k) return; vals[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; store.set(ctx, id, vals); });
    sheet.addEventListener("change", e => { const k = e.target.dataset.k; if (k && e.target.type === "checkbox") { vals[k] = e.target.checked; store.set(ctx, id, vals); } });
    sheet.addEventListener("click", e => { const lb = e.target.closest(".bk-scale label"); if (!lb) return;
      const k = lb.dataset.k; vals[k] = vals[k] === lb.dataset.v ? "" : lb.dataset.v; store.set(ctx, id, vals);
      lb.parentElement.querySelectorAll("label").forEach(x => x.classList.toggle("on", x.dataset.v === vals[k])); });
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act, box = el.querySelector(".bk-online");
      if (act === "toggle") { box.hidden = !box.hidden; b.textContent = (box.hidden ? "✍️ " + T.fill : "▲ " + T.hide); }
      if (act === "clear" && confirm(T.ask)) { vals = {}; store.set(ctx, id, vals); draw(); }
      if (act === "print") { const w = window.open("", "_blank"); if (!w) return; w.document.open(); w.document.write(printDoc(def, lang, vals, ctx)); w.document.close(); }
    });
  }

  window.Blanks = {
    defs, register(id, def){ defs[id] = def; }, mount, css, sheetHtml, printDoc, LBL,
    mountAll(root){ (root || document).querySelectorAll("[data-blank]").forEach(el => { if (!el.dataset.done) { el.dataset.done = 1; mount(el); } }); }
  };
})();
