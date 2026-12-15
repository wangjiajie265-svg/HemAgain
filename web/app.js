"use strict";
const h = Hem,
  $ = (id) => document.getElementById(id),
  canvas = $("cloth"),
  ctx = canvas.getContext("2d");
const palette = ["#146361", "#784972", "#2a5287", "#965920"],
  colors = ["孔雀青", "藤紫", "靛蓝", "栗棕"],
  names = ["燕尾蝶", "郁金香", "雪花结"];
const pad = 80,
  step = 82,
  W = canvas.width,
  H = canvas.height;
let data = h.slipped(0),
  preset = 0,
  floss = 0,
  face = 0,
  preview = false,
  edit = null,
  report,
  changed = false,
  timer,
  pending;
const format = (k) => String(k).padStart(3, "0"),
  side = (n) => (n % 2 ? "正面" : "背面");
const coord = (i, mirror = face) => {
  const [x, y] = h.xy(i);
  return [pad + step * (mirror ? 20 - x : x), pad + step * y];
};
function cloth() {
  const sheet = document.createElement("canvas");
  sheet.width = W;
  sheet.height = H;
  const c = sheet.getContext("2d"),
    pixels = c.createImageData(W, H);
  let seed = 123;
  function rnd() {
    seed = Math.imul(seed, 16807) >>> 0;
    return seed / 4294967296;
  }
  const cols = Array.from({ length: W }, () => rnd() * 9),
    rows = Array.from({ length: H }, () => rnd() * 7);
  const thread = Array.from({ length: 8 }, (_, i) => Math.sin((i * Math.PI) / 4));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const index = (x + y * W) * 4,
        u = x % 8,
        v = y % 8;
      const top = (Math.floor(x / 8) + Math.floor(y / 8)) % 2;
      const height = top ? thread[u] : thread[v];
      const edge = Math.min(x, y, W - x, H - y);
      let z = cols[x] + rows[y] + rnd() * 18 - 17 + height * 9 - (u === 7 || v === 7 ? 14 : 0);
      z -= Math.max(0, 42 - edge) * 0.72 + 7 * Math.abs(x / W - 0.4) + (6 * y) / H;
      pixels.data[index] = 242 + z;
      pixels.data[index + 1] = 229 + z;
      pixels.data[index + 2] = 201 + z;
      pixels.data[index + 3] = 255;
    }
  c.putImageData(pixels, 0, 0);
  c.strokeStyle = "#ac94705e";
  c.setLineDash([8, 9]);
  c.lineWidth = 2;
  c.strokeRect(18, 18, W - 36, H - 36);
  return sheet;
}
const fabric = cloth();
function shade(color, amount) {
  const value = parseInt(color.slice(1), 16);
  const rgb = [16, 8, 0].map((bits) => (value >> bits) & 255);
  return "rgb(" + rgb.map((c) => Math.round(c + (amount > 0 ? 255 - c : c) * amount)).join(",") + ")";
}
function stitch(c, u, v, ink, mirror) {
  const [x, y] = coord(u, mirror),
    [a, b] = coord(v, mirror);
  const len = Math.hypot(a - x, b - y);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(b - y, a - x));
  c.lineCap = "round";
  function fiber(offset, width, color, bump = 0) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, offset * 2 + bump, len, 0);
    c.stroke();
  }
  c.save();
  c.translate(2, 3);
  fiber(0, 18, "#3c291935");
  c.restore();
  fiber(0, 17, shade(ink, -0.45));
  fiber(0, 14, ink);
  for (let i = -3; i <= 3; i++) {
    c.strokeStyle = shade(ink, (i + 3) % 2 ? 0.22 : -0.12);
    c.lineWidth = 1.65;
    c.beginPath();
    for (let k = 0; k <= len; k += 2) {
      const t = k / len;
      const wave = i * 1.94 + Math.sin(k * 0.35 + i * 0.74) * 0.92;
      c.lineTo(k, wave * Math.min(1, Math.sin(Math.PI * t) * 3));
    }
    c.stroke();
  }
  for (let k = 5; k < len - 5; k += 5) {
    c.beginPath();
    c.moveTo(k, -5);
    c.lineTo(k + 5, 4);
    c.strokeStyle = k % 10 === 0 ? "#ffffff26" : "#06171031";
    c.lineWidth = 1.2;
    c.stroke();
  }
  c.restore();
}
function dot(c, x, y, r, fill, stroke = null, line = 2) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke();
  }
}
function draw(finished = preview, mirror = face) {
  const c = ctx;
  c.drawImage(fabric, 0, 0);
  const edges = edit ? edit.edges : data.edges;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#67543e";
  c.font = "bold 25px Consolas,monospace";
  for (let i = 0; i < 21; i++) {
    const letter = String.fromCharCode(65 + (mirror ? 20 - i : i));
    for (let y of [43, H - 40]) c.fillText(letter, pad + i * step, y);
  }
  for (let j = 0; j < 17; j++) for (let x of [43, W - 43]) c.fillText(j + 1, x, pad + j * step);
  for (let i = 0; i < 357; i++) {
    const [x, y] = coord(i, mirror);
    dot(c, x, y + 1, 4.7, "#fff8e4");
    dot(c, x, y, edit ? 6 : 4.5, "#917d5e");
    dot(c, x, y - 1, edit ? 4 : 2.8, "#63543f");
  }
  if (!finished && !edit) {
    c.strokeStyle = "#917b60a8";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.setLineDash([9, 11]);
    for (let [a, b] of edges) {
      c.beginPath();
      c.moveTo(...coord(a, mirror));
      c.lineTo(...coord(b, mirror));
      c.stroke();
    }
    c.setLineDash([]);
  }
  const ink = palette[floss];
  if (edit || finished) {
    for (let [a, b] of edges) stitch(c, a, b, ink, mirror);
  } else {
    const { path } = data;
    for (let i = 1; i < path.length; i++) {
      if ((i - 1) % 2 !== mirror) continue;
      stitch(c, path[i - 1], path[i], i <= report.kept ? ink : "#c43c23", mirror);
    }
    const hidden = report.first?.hidden || [];
    if (hidden.length) {
      c.setLineDash([9, 8]);
      c.strokeStyle = "#ae481d";
      c.lineWidth = 5;
      for (let [a, b] of hidden) {
        c.beginPath();
        c.moveTo(...coord(a, mirror));
        c.lineTo(...coord(b, mirror));
        c.stroke();
      }
      c.setLineDash([]);
    }
    if (!report.undo && report.good.length) {
      for (const v of report.good) dot(c, ...coord(v, mirror), 15, "#d7f0d2", ink, 4);
    }
  }
  const cursor = edit ? edit.pen : finished ? null : data.path.at(-1);
  if (cursor != null) {
    const [x, y] = coord(cursor, mirror);
    dot(c, x, y, 24, "#fff7da", "#975323", 3);
    dot(c, x, y, 17, "#ffc44b", "#724723", 3);
    dot(c, x, y, 6, "#50301c");
  }
}
function toast(t) {
  clearTimeout(timer);
  $("toast").textContent = t;
  timer = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function row(path, i, label) {
  return `<div class="row ${i > report.kept && path === data.path ? "red" : ""}"><code>${format(i)}</code><span>${side(i)}</span><b>${h.name(path[i - 1])} → ${h.name(path[i])}</b><em>${label}</em></div>`;
}
function render() {
  report = h.analyze(data);
  const { kept, undo, first, total, good, bad, route } = report,
    done = kept === total && !undo;
  const path = data.path,
    current = path.at(-1);
  $("title").textContent = edit ? "自绘图样" : names[preset] || "我的图样";
  $("pattern").value = preset;
  $("front").classList.toggle("on", !face);
  $("back").classList.toggle("on", !!face);
  $("front").setAttribute("aria-pressed", !face);
  $("back").setAttribute("aria-pressed", !!face);
  $("preview").textContent = preview ? "返回针迹" : "查看成品";
  $("colors").innerHTML = palette
    .map(
      (color, i) =>
        `<button aria-label="${colors[i]}" aria-pressed="${i === floss}" title="${colors[i]}" class="${i === floss ? "on" : ""}" style="--thread:${color}" data-color="${i}"></button>`,
    )
    .join("");
  document.documentElement.style.setProperty("--color", palette[floss]);
  $("legend").hidden = !!edit || preview;
  $("mode").textContent = undo ? "需回拆" : done ? "已收针" : "可继续";
  $("mode").classList.toggle("ok", !undo);
  $("headline").innerHTML = undo
    ? `只需拆回 <strong>${undo}</strong> 针`
    : done
      ? "双面图样已完成"
      : `还差 ${total - kept} 针`;
  const pos = first ? h.name(path[first.index - 1]) + " → " + h.name(path[first.index]) : "";
  $("why").textContent = undo
    ? `第 ${kept + 1} 针（${pos}）` +
      (first.reason === "stranded"
        ? `会让 ${first.hidden.length} 段线无法接着绣。`
        : first.reason === "repeat"
          ? "在同一面重复走线。"
          : "走到了图样之外。") +
      `拆回 ${h.name(path[kept])} 孔即可接续。`
    : done
      ? "所有线段已在正反面各绣过一次，针回到起点。"
      : `从 ${h.name(current)} 孔开始，下一针走${side(path.length)}。${good.length} 个落点可以保持图样完整。`;
  const base = Math.max(total, kept + undo);
  $("progress").innerHTML =
    `<i style="width:${(kept * 100) / base}%"></i><i style="width:${(undo * 100) / base}%"></i>`;
  $("counts").innerHTML = `<span>可保留 ${kept} 针</span><span>全图 ${total} 针</span>`;
  $("primary").textContent = undo
    ? `拆回 ${undo} 针，保留前 ${kept} 针`
    : done
      ? "查看完整针序"
      : `下一针　${h.name(current)} → ${h.name(route.at(-1))}`;
  $("undo").disabled = path.length === 1;
  $("current").textContent = undo ? "拆回后的下一针" : done ? "起点与终点" : "可选落针孔";
  $("moves").innerHTML = good
    .map(
      (v) =>
        `<button data-stitch="${v}" ${undo ? "disabled" : ""}>${h.name(path[kept])} → ${h.name(v)}</button>`,
    )
    .join("");
  if (done) $("moves").textContent = h.name(current);
  $("tip").textContent = undo
    ? `拆回后走${side(kept + 1)}。${first.reason === "stranded" ? "橙色虚线标出被隔开的部分。" : "朱红色针迹需要拆除。"}`
    : done
      ? "可以保存记录或打印针谱。"
      : `绿色孔位都能接着绣。也可点布面上的相邻孔记录实际针迹。${bad.some((q) => q.reason === "stranded") ? "有落点会隔断分支，请留意。" : ""}`;
  $("unpick").hidden = !undo;
  $("last").textContent = "当前 " + h.name(current);
  $("history").innerHTML =
    path.length === 1
      ? "尚未落针"
      : Array.from({ length: Math.min(4, path.length - 1) }, (_, j) => {
          let i = path.length - 1 - j;
          return row(path, i, i > kept ? "需拆" : "保留");
        }).join("");
  for (const id of ["advice", "choices", "past"]) $(id).hidden = !!edit;
  for (const id of ["pattern", "design", "save", "print", "load", "preview"]) $(id).disabled = !!edit;
  $("editing").hidden = !edit;
  if (edit) {
    const list = [...new Set(edit.edges.flat())].sort((a, b) => a - b);
    if (!list.includes(edit.start)) edit.start = list[0];
    $("start").innerHTML = list.map((v) => `<option value="${v}">${h.name(v)}</option>`).join("");
    $("start").value = edit.start;
    $("accept").disabled = !list.length;
    $("penUndo").disabled = !edit.history.length;
    $("warning").textContent = "";
  }
  draw();
}
function take(v) {
  const path = data.path;
  if (path.length >= 1001) return toast("每份记录最多 1000 针");
  if (!h.near(v, path.at(-1))) return toast("请点当前针位相邻的孔");
  path.push(v);
  changed = true;
  if ($("flip").checked) face = (path.length - 1) % 2;
  preview = false;
  render();
}
function change(fn) {
  if (!changed) return fn();
  pending = fn;
  $("confirm").showModal();
}
$("replace").onclick = () => {
  $("confirm").close();
  pending();
};
$("primary").onclick = () => {
  if (report.undo) {
    data.path.length = report.kept + 1;
    if ($("flip").checked) face = report.kept % 2;
    preview = false;
    changed = true;
    render();
  } else if (report.good.length) take(report.route.at(-1));
  else showList();
};
$("undo").onclick = () => {
  if (data.path.length > 1) {
    data.path.pop();
    changed = true;
    face = (data.path.length - 1) % 2;
    preview = false;
    render();
  }
};
$("moves").onclick = (e) => {
  const v = e.target.dataset.stitch;
  if (v !== undefined && !report.undo) take(+v);
};
$("front").onclick = () => {
  face = 0;
  render();
};
$("back").onclick = () => {
  face = 1;
  render();
};
$("preview").onclick = () => {
  preview = !preview;
  render();
};
$("colors").onclick = (e) => {
  if (e.target.dataset.color !== undefined) {
    floss = +e.target.dataset.color;
    render();
  }
};
$("help").onclick = () => $("about").showModal();
for (let close of document.querySelectorAll(".close"))
  close.onclick = () => close.closest("dialog").close();
$("pattern").onchange = (e) => {
  const id = +e.target.value;
  e.target.value = preset;
  if (id >= 0)
    change(() => {
      preset = id;
      data = h.slipped(id);
      reset(false);
    });
};
function reset(dirty) {
  changed = dirty;
  preview = false;
  face = 0;
  edit = null;
  render();
}
$("restart").onclick = () =>
  change(() => {
    data.path.length = 1;
    reset(true);
  });
$("redo").onclick = () =>
  change(() => {
    if (preset < 0) preset = 0;
    data = h.slipped(preset);
    reset(false);
  });
$("design").onclick = () => {
  edit = { edges: data.edges.slice(), history: [], start: data.path[0], pen: null };
  face = 0;
  preview = false;
  render();
};
function pushEdit() {
  edit.history.push({ edges: edit.edges.slice(), start: edit.start, pen: edit.pen });
  if (edit.history.length > 640) edit.history.shift();
}
$("new").onclick = () => {
  pushEdit();
  edit.edges = [];
  edit.pen = null;
  render();
};
$("penUndo").onclick = () => {
  if (edit.history.length) {
    Object.assign(edit, edit.history.pop());
    render();
  }
};
$("cancel").onclick = () => {
  edit = null;
  render();
};
$("start").onchange = (e) => {
  edit.start = +e.target.value;
};
$("accept").onclick = () => {
  try {
    const d = h.validate({ edges: edit.edges, path: [edit.start] });
    change(() => {
      preset = -1;
      data = d;
      reset(true);
    });
  } catch (e) {
    $("warning").textContent = e.message;
  }
};
canvas.onclick = (e) => {
  const r = canvas.getBoundingClientRect();
  let x = Math.round((((e.clientX - r.left) * W) / r.width - pad) / step),
    y = Math.round((((e.clientY - r.top) * H) / r.height - pad) / step);
  if (x < 0 || x > 20 || y < 0 || y > 16) return;
  const v = h.at(face ? 20 - x : x, y);
  if (edit) {
    if (edit.pen === v) {
      edit.pen = null;
      draw();
      return;
    }
    if (edit.pen != null && h.near(edit.pen, v)) {
      pushEdit();
      const i = edit.edges.findIndex((q) => h.key(...q) === h.key(edit.pen, v));
      if (i !== -1) edit.edges.splice(i, 1);
      else edit.edges.push([edit.pen, v]);
    }
    edit.pen = v;
    render();
  } else if (preview) {
    preview = false;
    render();
  } else take(v);
};
function save() {
  const blob = new Blob([JSON.stringify({ version: 1, preset, floss, ...data })], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "HemAgain-" + (data.path.length - 1) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("save").onclick = $("backup").onclick = save;
$("load").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 64000) throw Error("文件过大");
    const raw = JSON.parse(await f.text()),
      d = h.validate(raw);
    change(() => {
      data = d;
      floss = [0, 1, 2, 3].includes(raw.floss) ? raw.floss : 0;
      preset =
        [0, 1, 2].includes(raw.preset) &&
        JSON.stringify(h.pattern(raw.preset).edges) === JSON.stringify(d.edges)
          ? raw.preset
          : -1;
      reset(false);
    });
  } catch (err) {
    toast("无法载入记录，请检查 JSON 格式和图样连通性。");
  }
};
function guide(from = 0) {
  const r = h.analyze(data, true);
  const intro =
    r.kept === r.total && !r.undo
      ? "图样已完成。坐标以正面为准。"
      : !r.undo
        ? `从 ${h.name(data.path[r.kept])} 孔开始。坐标以正面为准。`
        : `先从末尾拆回 ${r.undo} 针，保留前 ${r.kept} 针。从 ${h.name(data.path[r.kept])} 孔接续。坐标以正面为准。`;
  const rows = r.route
    .slice(1 + from)
    .map((_, k) => row(r.route, k + 1 + from, k + from < r.kept ? "保留" : "□"))
    .join("");
  return { intro, rows };
}
function showList() {
  $("listTitle").textContent = "修复后的完整针序";
  const { intro, rows } = guide();
  $("summary").textContent = intro;
  $("list").innerHTML = rows;
  $("sequence").showModal();
  $("list").scrollTop =
    $("list").children[Math.max(0, Math.min(report.total - 1, report.kept - 2))].offsetTop -
    $("list").offsetTop;
}
$("view").onclick = showList;

function backout() {
  return data.path
    .slice(report.kept + 1)
    .map((_, k) => {
      const i = data.path.length - 1 - k;
      return `<div class="row"><code>${format(i)}</code><span>${side(i)}</span><b>${h.name(data.path[i])} → ${h.name(data.path[i - 1])}</b><em>□ 拆回</em></div>`;
    })
    .join("");
}
$("unpick").onclick = () => {
  $("listTitle").textContent = "从末尾逐针拆回";
  $("summary").textContent =
    `从 ${h.name(data.path.at(-1))} 孔开始，回到 ${h.name(data.path[report.kept])} 孔后停止。`;
  $("list").innerHTML = backout();
  $("sequence").showModal();
  $("list").scrollTop = 0;
};
let remainingOnly = false;
function paper() {
  const { intro, rows } = guide(remainingOnly ? report.kept : 0);
  draw(true, 0);
  $("paper").innerHTML =
    `<h2>HemAgain · ${names[preset] || "我的图样"}</h2><p>${intro}</p><img src="${canvas.toDataURL("image/jpeg", 0.88)}" alt="正面图样">${report.undo ? '<h3>先按倒序拆针</h3><div class="stitches">' + backout() + "</div>" : ""}<h3>${remainingOnly ? "待绣针序" : "完整针序"}</h3><div class="stitches">${rows}</div>`;
  draw();
}
window.addEventListener("beforeprint", paper);
$("print").onclick = () => {
  $("remaining").disabled = report.kept === report.total;
  $("printChoice").showModal();
};
for (let key of ["allSteps", "remaining"])
  $(key).onclick = () => {
    $("printChoice").close();
    remainingOnly = key === "remaining";
    window.print();
  };
window.addEventListener("afterprint", () => {
  remainingOnly = false;
});
render();
