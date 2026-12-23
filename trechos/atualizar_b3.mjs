// Atualiza as cotações do Painel B3 a partir do Yahoo Finance (endpoint v8/finance/chart).
// Uso: node atualizar_b3.mjs <pasta-de-saída>
// Grava ativos.json (resumo por ativo) e historico.json (fechamentos diários de 12 meses),
// no formato { rows, meta } que o painel lê.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = process.argv[2] || '.';
mkdirSync(OUT, { recursive: true });

// [símbolo no Yahoo, ticker, tipo, nome, setor]
const ATIVOS = [
  ['^BVSP', 'IBOV', 'Índice', 'Ibovespa', 'Índice'],
  ['VALE3.SA', 'VALE3', 'Ação', 'Vale', 'Mineração'],
  ['PETR4.SA', 'PETR4', 'Ação', 'Petrobras PN', 'Petróleo'],
  ['ITUB4.SA', 'ITUB4', 'Ação', 'Itaú Unibanco', 'Bancos'],
  ['BBDC4.SA', 'BBDC4', 'Ação', 'Bradesco', 'Bancos'],
  ['BBAS3.SA', 'BBAS3', 'Ação', 'Banco do Brasil', 'Bancos'],
  ['B3SA3.SA', 'B3SA3', 'Ação', 'B3', 'Financeiro'],
  ['ITSA4.SA', 'ITSA4', 'Ação', 'Itaúsa', 'Financeiro'],
  ['AXIA3.SA', 'AXIA3', 'Ação', 'Axia Energia (ex-Eletrobras)', 'Energia'],
  ['WEGE3.SA', 'WEGE3', 'Ação', 'WEG', 'Indústria'],
  ['ABEV3.SA', 'ABEV3', 'Ação', 'Ambev', 'Consumo'],
  ['SBSP3.SA', 'SBSP3', 'Ação', 'Sabesp', 'Saneamento'],
  ['SUZB3.SA', 'SUZB3', 'Ação', 'Suzano', 'Papel e celulose'],
  ['EMBJ3.SA', 'EMBJ3', 'Ação', 'Embraer', 'Indústria'],
  ['RENT3.SA', 'RENT3', 'Ação', 'Localiza', 'Consumo'],
  ['MGLU3.SA', 'MGLU3', 'Ação', 'Magazine Luiza', 'Varejo'],
  ['MXRF11.SA', 'MXRF11', 'FII', 'Maxi Renda', 'Papel'],
  ['HGLG11.SA', 'HGLG11', 'FII', 'CSHG Logística', 'Logística'],
  ['KNRI11.SA', 'KNRI11', 'FII', 'Kinea Renda Imobiliária', 'Híbrido'],
  ['XPML11.SA', 'XPML11', 'FII', 'XP Malls', 'Shoppings'],
  ['VISC11.SA', 'VISC11', 'FII', 'Vinci Shopping Centers', 'Shoppings'],
  ['BTLG11.SA', 'BTLG11', 'FII', 'BTG Pactual Logística', 'Logística'],
  ['KNCR11.SA', 'KNCR11', 'FII', 'Kinea Rendimentos', 'Papel'],
  ['CPTS11.SA', 'CPTS11', 'FII', 'Capitânia Securities', 'Papel'],
  ['HGRU11.SA', 'HGRU11', 'FII', 'CSHG Renda Urbana', 'Híbrido'],
  ['XPLG11.SA', 'XPLG11', 'FII', 'XP Log', 'Logística'],
  ['KNIP11.SA', 'KNIP11', 'FII', 'Kinea Índices de Preços', 'Papel'],
  ['HGBS11.SA', 'HGBS11', 'FII', 'Hedge Brasil Shopping', 'Shoppings'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dia = (ts) => new Date(ts * 1000).toISOString().slice(0, 10);
const r2 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 100) / 100);
const pct = (a, b) => (a && b ? r2((a / b - 1) * 100) : null);

const ativos = [];
const historico = [];
const falhas = [];

for (const [sym, ticker, tipo, nome, setor] of ATIVOS) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d&events=div`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const j = await res.json();
    const r = j?.chart?.result?.[0];
    if (!r) throw new Error(JSON.stringify(j?.chart?.error ?? res.status));

    const ts = r.timestamp || [];
    const close = r.indicators?.quote?.[0]?.close || [];
    const pts = ts.map((t, i) => [dia(t), close[i]]).filter(([, c]) => c != null && c > 0);
    if (!pts.length) throw new Error('sem fechamentos');
    for (const [d, c] of pts) historico.push({ ticker, data: d, fechamento: r2(c) });

    const preco = r.meta.regularMarketPrice;
    const ano = String(new Date().getFullYear());
    const alvo30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const p30 = pts.find(([d]) => d >= alvo30)?.[1];
    const baseAno = [...pts].reverse().find(([d]) => d < `${ano}-01-01`)?.[1] ?? pts.find(([d]) => d >= `${ano}-01-01`)?.[1];
    const closes = pts.map(([, c]) => c);
    const div12 = Object.values(r.events?.dividends || {}).reduce((s, d) => s + (d.amount || 0), 0);

    ativos.push({
      ticker, nome, tipo, setor,
      preco: r2(preco),
      var_dia_pct: pts.length > 1 ? pct(pts.at(-1)[1], pts.at(-2)[1]) : null,
      var_30d_pct: pct(preco, p30),
      var_ano_pct: pct(preco, baseAno),
      var_12m_pct: pct(preco, pts[0][1]),
      minima_12m: r2(Math.min(...closes)),
      maxima_12m: r2(Math.max(...closes)),
      proventos_12m: tipo === 'Índice' ? null : r2(div12),
      dy_12m_pct: tipo === 'Índice' || !div12 ? null : r2((div12 / preco) * 100),
      atualizado_em: new Date(r.meta.regularMarketTime * 1000).toISOString(),
    });
    console.log(ticker, preco, 'pts', pts.length);
  } catch (e) {
    falhas.push(ticker);
    console.error('FALHOU', ticker, e.message);
  }
  await sleep(250);
}

if (ativos.length < ATIVOS.length / 2) {
  console.error(`Só ${ativos.length} de ${ATIVOS.length} ativos vieram; nada gravado.`);
  process.exit(1);
}

const meta = [
  { label: 'atualizar_b3.mjs', value: readFileSync(fileURLToPath(import.meta.url), 'utf8'), type: 'code', lang: 'javascript' },
  { label: 'Fonte', value: 'Yahoo Finance, endpoint v8/finance/chart (range=1y, interval=1d, events=div)' },
  { label: 'Gerado em', value: new Date().toISOString() },
];
writeFileSync(`${OUT}/ativos.json`, JSON.stringify({ rows: ativos, meta }));
writeFileSync(`${OUT}/historico.json`, JSON.stringify({ rows: historico, meta }));
console.log(`ativos ${ativos.length} historico ${historico.length} falhas ${falhas.join(',') || 'nenhuma'}`);
