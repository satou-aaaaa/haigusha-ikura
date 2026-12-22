// 配偶者控除いくら？の問題を作る（ブラウザと node の両方で使う）。
// 中身は、国税庁タックスアンサー No.1191「配偶者控除」・No.1195「配偶者特別控除」に書いてあることだけ（［令和8年4月1日現在法令等］と、令和8年分から使う改正の注記。2026-11-17 に読んだ。要点は共有フォルダ games/haigusha-ikura-research.md）。
// 1問は、本人と配偶者の合計所得金額の場面を読んで、配偶者控除か配偶者特別控除の額を選ぶ。正解したら2段目「どの決まり？」を選ぶ。
// 答えはコードで計算する：本人の合計所得金額が1,000万円を超える・民法上の配偶者でない・青色申告者の事業専従者として給与を受けた → 0円。
//   配偶者の合計所得金額が62万円以下 → 配偶者控除（本人900万円以下・950万円以下・1,000万円以下の順に 38万・26万・13万円。70歳以上の配偶者は 48万・32万・16万円）。
//   62万円超133万円以下 → 配偶者特別控除（No.1195 の表）。133万円を超える → 0円。
// 金額は令和8年分の決まり（配偶者の所得の境目 62万円）。税額・障害者控除・年の途中の結婚や死亡・給与収入から所得への計算・申告の手続きは扱わない（画面に書く）。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS の並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const AS_OF = "令和8年4月1日現在法令等（令和8年分の改正の注記を含む）";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    a: ["国税庁 タックスアンサー No.1191 配偶者控除", "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1191.htm"],
    b: ["国税庁 タックスアンサー No.1195 配偶者特別控除", "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1195.htm"],
  };
  const MEDIA = { a: "令和8年分の所得" };

  const MAN = 10000;
  const KOJO = [380000, 260000, 130000], ROJIN = [480000, 320000, 160000];
  // 配偶者特別控除：[配偶者の合計所得金額の上限, 本人900万円以下, 950万円以下, 1,000万円以下]
  const TOKU = [[950000, 380000, 260000, 130000], [1000000, 360000, 240000, 120000], [1050000, 310000, 210000, 110000], [1100000, 260000, 180000, 90000], [1150000, 210000, 140000, 70000],
    [1200000, 160000, 110000, 60000], [1250000, 110000, 80000, 40000], [1300000, 60000, 40000, 20000], [1330000, 30000, 20000, 10000]];
  const colOf = (H) => (H <= 9000000 ? 0 : H <= 9500000 ? 1 : 2);
  function deductOf(H, W, old, bad) {
    if (bad || H > 10000000 || W > 1330000) return 0;
    const c = colOf(H);
    if (W <= 620000) return (old ? ROJIN : KOJO)[c];
    return TOKU.find((r) => W <= r[0])[c + 1];
  }
  function grpOf(H, W, old, bad) {
    if (deductOf(H, W, old, bad) === 0) return "none";
    if (H > 9000000) return "gen";
    if (W > 620000) return "toku";
    return old ? "rojin" : "kojo";
  }

  // 2段目「どの決まり？」
  const GROUPS = {
    kojo: { name: "配偶者控除", sub: "配偶者の所得62万円以下・38万円", set: "all" },
    rojin: { name: "70歳以上の配偶者", sub: "配偶者控除が48万円", set: "all" },
    toku: { name: "配偶者特別控除", sub: "配偶者の所得62万円超133万円以下", set: "all" },
    gen: { name: "本人の所得で減る", sub: "本人の所得900万円超", set: "all" },
    none: { name: "受けられない", sub: "本人1,000万円超・配偶者133万円超など", set: "all" },
  };
  const GRP_WHY = {
    kojo: "配偶者の合計所得金額が62万円以下なら配偶者控除です。本人の合計所得金額が900万円以下なら38万円です。",
    rojin: "その年の12月31日に70歳以上の配偶者（老人控除対象配偶者）なら、配偶者控除は48万円です（本人900万円以下）。",
    toku: "配偶者の合計所得金額が62万円を超え133万円以下なら配偶者特別控除です。配偶者の所得が増えるほど少なくなります。",
    gen: "本人の合計所得金額が900万円を超えると、950万円以下・1,000万円以下の順に控除の額が減ります。",
    none: "本人の合計所得金額が1,000万円を超える・配偶者が133万円を超える・民法上の配偶者でない・事業専従者として給与を受けたときは受けられません。",
  };
  const KEY = {
    kojo: "配偶者62万円以下・本人900万円以下は38万円",
    rojin: "70歳以上の配偶者は48万円（本人900万円以下）",
    toku: "配偶者62万円超133万円以下は表で決まる",
    gen: "本人900万円超は減る（950万円・1,000万円で区切る）",
    none: "本人1,000万円超・配偶者133万円超などは0円",
  };

  // 種類：[id, 難しさ, 2段目, 場面（＄H が本人・＄W が配偶者の合計所得金額）, 本人 [下限, 上限, 刻み], 配偶者 [下限, 上限, 刻み], 70歳以上か, 受けられない事情か, ヒント1]
  const D = [
    ["k_base", 0, "kojo", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [0, 600000, 10000], 0, 0, "配偶者が62万円以下なら？"],
    ["k_zero", 0, "kojo", "本人の合計所得金額は＄H。配偶者に所得はない（＄W）。", [2000000, 8000000, 100000], [0, 0, 1], 0, 0, "配偶者控除は本人900万円以下なら？"],
    ["r_base", 0, "rojin", "本人の合計所得金額は＄H。12月31日に75歳の配偶者の合計所得金額は＄W。", [2000000, 8000000, 100000], [0, 600000, 10000], 1, 0, "70歳以上の配偶者は？"],
    ["t_low", 0, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [630000, 950000, 10000], 0, 0, "62万円を超えると配偶者特別控除。"],
    ["t_mid", 0, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1010000, 1100000, 10000], 0, 0, "配偶者特別控除の表で見る。"],
    ["n_hi", 0, "none", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1400000, 3000000, 100000], 0, 0, "配偶者が133万円を超えると？"],
    ["n_rich", 0, "none", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [10100000, 15000000, 100000], [0, 600000, 10000], 0, 0, "本人が1,000万円を超えると？"],
    ["g_900", 0, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9100000, 9500000, 10000], [0, 600000, 10000], 0, 0, "本人が900万円を超えると？"],
    ["k_low", 0, "kojo", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [1000000, 5000000, 100000], [100000, 500000, 10000], 0, 0, "本人の所得が少なくても同じ表。"],
    ["t_120", 0, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1160000, 1200000, 10000], 0, 0, "115万円超120万円以下の行。"],
    ["k_edge", 1, "kojo", "本人の合計所得金額は＄H。配偶者の合計所得金額は、ちょうど＄W。", [3000000, 8000000, 100000], [620000, 620000, 1], 0, 0, "62万円「以下」に入る？"],
    ["t_edge", 1, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [621000, 650000, 1000], 0, 0, "62万円を少しでも超えると？"],
    ["g_950", 1, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9510000, 10000000, 10000], [0, 600000, 10000], 0, 0, "950万円を超え1,000万円以下なら？"],
    ["r_900", 1, "gen", "本人の合計所得金額は＄H。12月31日に72歳の配偶者の合計所得金額は＄W。", [9010000, 9500000, 10000], [0, 600000, 10000], 1, 0, "70歳以上で本人900万円超は？"],
    ["g_1000", 1, "gen", "本人の合計所得金額は、ちょうど＄H。配偶者の合計所得金額は＄W。", [10000000, 10000000, 1], [0, 600000, 10000], 0, 0, "1,000万円「以下」に入る？"],
    ["n_1001", 1, "none", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [10010000, 11000000, 10000], [0, 600000, 10000], 0, 0, "1,000万円を超えると？"],
    ["t_g900", 1, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9010000, 9500000, 10000], [630000, 950000, 10000], 0, 0, "表の本人900万円超の列。"],
    ["n_naien", 1, "none", "本人の合計所得金額は＄H。内縁の配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [0, 600000, 10000], 0, 1, "民法上の配偶者でないと？"],
    ["n_senju", 1, "none", "本人の合計所得金額は＄H。配偶者は青色申告の事業専従者として給与を受け、合計所得金額は＄W。", [3000000, 8000000, 100000], [0, 600000, 10000], 0, 1, "事業専従者として給与を受けると？"],
    ["t_133", 1, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は、ちょうど＄W。", [3000000, 8000000, 100000], [1330000, 1330000, 1], 0, 0, "133万円「以下」に入る？"],
    ["n_134", 1, "none", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1340000, 1390000, 10000], 0, 0, "133万円を超えると？"],
    ["t_old", 1, "toku", "本人の合計所得金額は＄H。12月31日に80歳の配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [630000, 950000, 10000], 1, 0, "配偶者特別控除に70歳以上の別の表はある？"],
    ["t_rows", 2, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 9000000, 100000], [960000, 1330000, 10000], 0, 0, "配偶者の所得の行を探す。"],
    ["g_rows", 2, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9010000, 10000000, 10000], [960000, 1330000, 10000], 0, 0, "行と列の両方を見る。"],
    ["r_950", 2, "gen", "本人の合計所得金額は＄H。12月31日に70歳の配偶者の合計所得金額は＄W。", [9510000, 10000000, 10000], [0, 620000, 10000], 1, 0, "70歳以上で950万円超は？"],
    ["k_900", 2, "kojo", "本人の合計所得金額は、ちょうど＄H。配偶者の合計所得金額は＄W。", [9000000, 9000000, 1], [0, 600000, 10000], 0, 0, "900万円「以下」に入る？"],
    ["g_901", 2, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9000001, 9050000, 1], [0, 600000, 10000], 0, 0, "900万円を少しでも超えると？"],
    ["t_95", 2, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は、ちょうど＄W。", [3000000, 8000000, 100000], [950000, 950000, 1], 0, 0, "95万円「以下」の行？"],
    ["t_100", 2, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [951000, 1000000, 1000], 0, 0, "95万円超100万円以下の行。"],
    ["t_130", 2, "toku", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1251000, 1330000, 1000], 0, 0, "125万円・130万円で区切る。"],
    ["n_senju2", 2, "none", "本人の合計所得金額は＄H。12月31日に71歳の配偶者は青色申告の事業専従者として給与を受け、合計所得金額は＄W。", [3000000, 8000000, 100000], [0, 600000, 10000], 1, 1, "70歳以上でも事業専従者なら？"],
    ["g_mix", 2, "gen", "本人の合計所得金額は＄H。12月31日に73歳の配偶者の合計所得金額は＄W。", [9510000, 10000000, 10000], [1010000, 1300000, 10000], 1, 0, "特別控除は年齢で変わる？"],
    ["n_1331", 2, "none", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [3000000, 8000000, 100000], [1330001, 1335000, 1], 0, 0, "133万円を少しでも超えると？"],
  ];
  // むずかしいが13にそろうよう、最後に足す
  D.push(["r_62", 2, "rojin", "本人の合計所得金額は＄H。12月31日に76歳の配偶者の合計所得金額は、ちょうど＄W。", [3000000, 9000000, 100000], [620000, 620000, 1], 1, 0, "62万円以下で70歳以上なら？"]);
  D.push(["g_t133", 2, "gen", "本人の合計所得金額は＄H。配偶者の合計所得金額は＄W。", [9510000, 10000000, 10000], [1301000, 1330000, 1000], 0, 0, "表のいちばん下の行・右の列。"]);

  const yen = (n) => n.toLocaleString("ja-JP") + "円";
  const man = (n) => (n !== 0 && n % MAN === 0 ? `${(n / MAN).toLocaleString("ja-JP")}万円` : yen(n));
  const label = (t) => (t === 0 ? "0円（受けられない）" : yen(t));
  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  const pickAmt = (R, lo, hi, step) => lo + ri(R, 0, Math.floor((hi - lo) / step)) * step;
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end

  function maker(sent, hs, ws, old, bad) {
    return (R) => {
      const H = pickAmt(R, hs[0], hs[1], hs[2]), W = pickAmt(R, ws[0], ws[1], ws[2]);
      const ans = deductOf(H, W, old, bad), grp = grpOf(H, W, old, bad);
      const sentence = sent.replace("＄H", man(H)).replace("＄W", man(W));
      // 選び肢：本人の列のまちがい・70歳以上の取りちがえ・となりの行・受けられない事情の見落とし・38万円のまま から3つ
      const cand = new Set([deductOf(0, W, old, bad), deductOf(H, W, !old, bad), deductOf(H, W, old, false), deductOf(H, Math.max(W - 50000, 0), old, bad), deductOf(H, W + 50000, old, bad), deductOf(H, Math.min(W, 620000), old, bad), 380000, 480000]);
      if (ans) cand.add(0);
      const ok = (v) => Number.isInteger(v) && v >= 0 && v !== ans;
      const wrong0 = [...cand].filter(ok);
      for (const v of [260000, 130000, 360000, 320000, 160000, 30000, 10000]) { if (wrong0.length >= 3) break; if (ok(v) && !wrong0.includes(v)) wrong0.push(v); }
      const wrong = pickN(R, [...new Set(wrong0)].sort((p, q) => p - q), 3);
      const opts = shuffle(R, [ans, ...wrong]).map(label);
      const how = bad ? "受けられない事情がある" : H > 10000000 ? "本人が1,000万円を超える" : W > 1330000 ? "配偶者が133万円を超える" : W <= 620000 ? `配偶者控除（${old ? "70歳以上・" : ""}本人${H <= 9000000 ? "900万円以下" : H <= 9500000 ? "950万円以下" : "1,000万円以下"}）` : `配偶者特別控除（本人${H <= 9000000 ? "900万円以下" : H <= 9500000 ? "950万円以下" : "1,000万円以下"}）`;
      const full = `${sentence} → ${how}：${label(ans)}`;
      return { type: "act", q: `${sentence}　控除はいくら？`, opts, ans: label(ans), rev: false, full, H, W, old: !!old, bad: !!bad, deduct: ans, grp, v: `${H}/${W}` };
    };
  }
  const KINDS = D.map(([id, lv, grp, sent, hs, ws, old, bad, look]) => ({ id, lv, grp, col: "a", sent, lo: 0, hi: hs[0] === hs[1] && ws[0] === ws[1] ? 0 : 1, look, src: ["a", "b"], name: GROUPS[grp].name + "：" + sent.replace(/＄[HW]/g, "○円").slice(0, 22) + "…", key: KEY[grp], why: GRP_WHY[grp], make: maker(sent, hs, ws, old, bad) }));
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  const GRP_OF = Object.fromEntries(KINDS.map((k) => [k.id, k.grp]));
  const groupsOf = (g) => Object.keys(GROUPS).filter((x) => GROUPS[x].set === GROUPS[g].set);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.col], src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級：2026-12-24 以降の日は、前の2日の上級に出た種類を避ける（毎日同じ問いが続かないように）。過去の日（〜12-23）は今までの選び方のまま変えない
  const HARD_FROM = "2026-12-24";
  const DAY = 864e5, dayStr = (ms) => new Date(ms).toISOString().slice(0, 10);
  const hardOld = (date) => {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date));
    return pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
  };
  const hardMemo = new Map();
  function hardKinds(date) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || date < HARD_FROM) return hardOld(date);
    if (hardMemo.has(date)) return hardMemo.get(date);
    // HARD_FROM から順に決める（前の日の結果を使うため）。同じ日付はいつも同じ結果になる
    for (let ms = Date.parse(HARD_FROM); dayStr(ms) <= date; ms += DAY) {
      const d = dayStr(ms);
      if (hardMemo.has(d)) continue;
      const prev = [...hardKinds(dayStr(ms - DAY)), ...hardKinds(dayStr(ms - 2 * DAY))];
      const dh = dailyTags(d)[4].split("|")[0], R = rng(seedOf("hard:" + d)), pool = kindsOf(2).filter((x) => x !== dh);
      const fresh = pool.filter((x) => !prev.includes(x)), h = pickN(R, fresh, 3);
      if (h.length < 3) h.push(...pickN(R, pool.filter((x) => !h.includes(x)), 3 - h.length));
      hardMemo.set(d, h);
    }
    return hardMemo.get(date);
  }
  function hardTags(date) {
    return hardKinds(date).map((id, i) => `${id}|${date}:h${i}`);
  }

  const HGS = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, MEDIA, AS_OF, KOJO, ROJIN, TOKU, colOf, deductOf, grpOf, kindsOf, groupsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = HGS; else root.HGS = HGS;
})(typeof self !== "undefined" ? self : this);
