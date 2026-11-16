/**
 * etapa-03-simulator.js - Laboratório Interativo Multi-Modo de Árvores (Aulas 19 a 28)
 * Projeto: SCADA-Core Automática: Sistema de Controle Visão-AGV (Grupo 1 - UNIFEI ECAA08)
 * Discentes: Luiz Fellipi | Daniel Melo | Vinicius Kody | Vinicius Resende
 *
 * Modos Interativos:
 *  - Modo 1: MST Infraestrutura (Kruskal Union-Find vs Prim Min-Heap)
 *  - Modo 2: Compressão de Telemetria (Árvore de Huffman + Quadro Industrial CRC-16)
 *  - Modo 3: Visualizador BST vs Árvore AVL Auto-Balanceada (Rotações LL/RR/LR/RL & Travessias)
 *  - Modo 4: Navegação Contínua RRT + Indexação Espacial LiDAR KD-Tree
 *  - Modo 5: Behavior Tree (50 Hz) + Árvore de Decisão ID3/CART (Entropia & Gini)
 */

document.addEventListener('DOMContentLoaded', () => {
  initModeSwitcher();
  initLessonTabs();
  initMstSimulator();
  initHuffmanSimulator();
  initAvlSimulator();
  initRrtKdSimulator();
  initBtId3Simulator();
});

/* ==========================================================================
   0. SELETOR DOS 5 MODOS DO SIMULADOR E ABAS DAS AULAS 19 A 27
   ========================================================================== */
function initModeSwitcher() {
  const btns = document.querySelectorAll('.sim-mode-btn');
  const panels = document.querySelectorAll('.sim-mode-panel');
  const badge = document.getElementById('tree-sim-active-badge');

  const labels = {
    '1': 'MODO 1 ATIVO • MST KRUSKAL & PRIM',
    '2': 'MODO 2 ATIVO • HUFFMAN & QUADRO CRC-16',
    '3': 'MODO 3 ATIVO • BST VS ÁRVORE AVL',
    '4': 'MODO 4 ATIVO • RRT CONTÍNUA + KD-TREE',
    '5': 'MODO 5 ATIVO • BEHAVIOR TREE + ID3/CART'
  };

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const m = btn.getAttribute('data-mode');
      btns.forEach(b => b.classList.toggle('active', b === btn));
      panels.forEach(p => p.classList.toggle('active', p.id === `sim-mode-${m}`));
      if (badge && labels[m]) badge.textContent = labels[m];
    });
  });
}

function initLessonTabs() {
  const btns = document.querySelectorAll('#lesson-tabs-bar .lesson-tab-btn');
  const panes = document.querySelectorAll('.lesson-tab-pane');

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-lesson');
      btns.forEach(b => b.classList.toggle('active', b === btn));
      if (target === 'all') {
        panes.forEach(p => p.classList.add('active'));
      } else {
        panes.forEach(p => p.classList.toggle('active', p.id === `pane-${target}`));
      }
      if (window.MathJax && window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise().catch(() => {});
      }
    });
  });
}

function appendLog(elId, msg, color = '#cbd5e1') {
  const box = document.getElementById(elId);
  if (!box) return;
  const ts = new Date().toLocaleTimeString('pt-BR', { hour12: false });
  const div = document.createElement('div');
  div.style.color = color;
  div.style.marginBottom = '3px';
  div.innerHTML = `<span style="color:#64748b;">[${ts}]</span> ${msg}`;
  box.prepend(div);
}

/* ==========================================================================
   MODO 1: MST INFRAESTRUTURA (KRUSKAL VS PRIM)
   ========================================================================== */
function initMstSimulator() {
  const svg = document.getElementById('mst-svg');
  if (!svg) return;

  const topologies = {
    agv8: {
      totalRaw: 289,
      mstTarget: 139,
      nodes: [
        { id: 'ST-01', label: 'ST-01 (CCM/Base)', x: 95, y: 205 },
        { id: 'DOC-101', label: 'DOC-101 (Doca)', x: 235, y: 85 },
        { id: 'ALM-201', label: 'ALM-201 (Almox)', x: 255, y: 315 },
        { id: 'CEL-301', label: 'CEL-301 (Célula 1)', x: 430, y: 95 },
        { id: 'CEL-302', label: 'CEL-302 (Célula 2)', x: 440, y: 310 },
        { id: 'LAB-401', label: 'LAB-401 (Amostra)', x: 605, y: 200 },
        { id: 'MAN-501', label: 'MAN-501 (Manut)', x: 645, y: 75 },
        { id: 'EXP-601', label: 'EXP-601 (Exped)', x: 765, y: 245 }
      ],
      edges: [
        { u: 'ST-01', v: 'DOC-101', w: 14 },
        { u: 'DOC-101', v: 'ALM-201', w: 16 },
        { u: 'ALM-201', v: 'CEL-301', w: 18 },
        { u: 'CEL-302', v: 'LAB-401', w: 19 },
        { u: 'ST-01', v: 'ALM-201', w: 21 },
        { u: 'CEL-301', v: 'CEL-302', w: 22 },
        { u: 'DOC-101', v: 'CEL-301', w: 23 },
        { u: 'LAB-401', v: 'EXP-601', w: 24 },
        { u: 'ALM-201', v: 'CEL-302', w: 25 },
        { u: 'CEL-301', v: 'MAN-501', w: 26 },
        { u: 'CEL-301', v: 'LAB-401', w: 27 },
        { u: 'MAN-501', v: 'LAB-401', w: 27 },
        { u: 'MAN-501', v: 'EXP-601', w: 27 }
      ]
    },
    npk6: {
      totalRaw: 138,
      mstTarget: 72,
      nodes: [
        { id: 'TQ-101', label: 'TQ-101 (ICHG)', x: 110, y: 205 },
        { id: 'B-101', label: 'B-101 (Bombas)', x: 280, y: 95 },
        { id: 'CEL-101', label: 'CEL-101 (Célula Montagem)', x: 440, y: 205 },
        { id: 'T-101', label: 'T-101 (Torre)', x: 295, y: 325 },
        { id: 'S-101', label: 'S-101 (Silo)', x: 615, y: 105 },
        { id: 'TQ-201', label: 'TQ-201 (Água)', x: 735, y: 265 }
      ],
      edges: [
        { u: 'TQ-101', v: 'B-101', w: 12 },
        { u: 'CEL-101', v: 'T-101', w: 13 },
        { u: 'B-101', v: 'CEL-101', w: 14 },
        { u: 'T-101', v: 'TQ-201', w: 15 },
        { u: 'CEL-101', v: 'TQ-201', w: 16 },
        { u: 'B-101', v: 'T-101', w: 17 },
        { u: 'CEL-101', v: 'S-101', w: 18 },
        { u: 'TQ-101', v: 'CEL-101', w: 19 },
        { u: 'S-101', v: 'TQ-201', w: 14 }
      ]
    }
  };

  let currentTopoKey = 'agv8';
  let edgeStates = {}; // key -> 'idle' | 'accepted' | 'rejected'
  let kruskalIdx = 0;
  let ufParent = {};
  let primVisited = new Set();

  function edgeKey(e) {
    return `${e.u}--${e.v}`;
  }

  function resetMst() {
    const topo = topologies[currentTopoKey];
    edgeStates = {};
    topo.edges.forEach(e => { edgeStates[edgeKey(e)] = 'idle'; });
    kruskalIdx = 0;
    ufParent = {};
    topo.nodes.forEach(n => { ufParent[n.id] = n.id; });
    primVisited = new Set([topo.nodes[0].id]);
    updateMstKpis();
    renderMstSvg();
    document.getElementById('mst-step-indicator').textContent = 'Pronto para iniciar';
    appendLog('mst-log', `Malha <strong>${currentTopoKey === 'agv8' ? 'Galpão AGV (8 nós)' : 'Núcleo Subestações AGV (6 nós)'}</strong> carregada. Soma bruta = ${topo.totalRaw} m.`, '#38bdf8');
  }

  function ufFind(x) {
    if (ufParent[x] !== x) ufParent[x] = ufFind(ufParent[x]);
    return ufParent[x];
  }

  function stepKruskal() {
    const topo = topologies[currentTopoKey];
    const sorted = [...topo.edges].sort((a, b) => a.w - b.w);
    if (kruskalIdx >= sorted.length) {
      appendLog('mst-log', 'Kruskal concluído! Todas as arestas avaliadas.', '#10b981');
      return false;
    }
    const e = sorted[kruskalIdx++];
    const ru = ufFind(e.u);
    const rv = ufFind(e.v);
    if (ru !== rv) {
      ufParent[ru] = rv;
      edgeStates[edgeKey(e)] = 'accepted';
      appendLog('mst-log', `✅ <strong>Kruskal ACEITOU</strong> (${e.u} ↔ ${e.v}, w=${e.w} m) — Componentes unidas.`, '#10b981');
    } else {
      edgeStates[edgeKey(e)] = 'rejected';
      appendLog('mst-log', `❌ <strong>Kruskal REJEITOU</strong> (${e.u} ↔ ${e.v}, w=${e.w} m) — Ciclo detectado pelo Union-Find!`, '#ef4444');
    }
    document.getElementById('mst-step-indicator').textContent = `Kruskal passo ${kruskalIdx}/${sorted.length}`;
    updateMstKpis();
    renderMstSvg();
    return true;
  }

  function stepPrim() {
    const topo = topologies[currentTopoKey];
    if (primVisited.size >= topo.nodes.length) {
      // Marca demais arestas internas não usadas como rejeitadas por ciclo
      topo.edges.forEach(e => {
        if (edgeStates[edgeKey(e)] === 'idle') edgeStates[edgeKey(e)] = 'rejected';
      });
      renderMstSvg();
      appendLog('mst-log', 'Prim concluído! Todos os vértices conectados à raiz.', '#10b981');
      return false;
    }

    let bestEdge = null;
    topo.edges.forEach(e => {
      const uIn = primVisited.has(e.u);
      const vIn = primVisited.has(e.v);
      if (uIn && vIn && edgeStates[edgeKey(e)] === 'idle') {
        edgeStates[edgeKey(e)] = 'rejected';
      } else if ((uIn !== vIn) && edgeStates[edgeKey(e)] === 'idle') {
        if (!bestEdge || e.w < bestEdge.w) bestEdge = e;
      }
    });

    if (bestEdge) {
      edgeStates[edgeKey(bestEdge)] = 'accepted';
      const newNode = primVisited.has(bestEdge.u) ? bestEdge.v : bestEdge.u;
      primVisited.add(newNode);
      appendLog('mst-log', `🌱 <strong>Prim EXPANDIU</strong> (${bestEdge.u} ↔ ${bestEdge.v}, w=${bestEdge.w} m) → Novo nó: <code>${newNode}</code>.`, '#10b981');
      document.getElementById('mst-step-indicator').textContent = `Prim: ${primVisited.size}/${topo.nodes.length} nós`;
    }
    updateMstKpis();
    renderMstSvg();
    return Boolean(bestEdge);
  }

  function updateMstKpis() {
    const topo = topologies[currentTopoKey];
    let cost = 0;
    let count = 0;
    topo.edges.forEach(e => {
      if (edgeStates[edgeKey(e)] === 'accepted') {
        cost += e.w;
        count++;
      }
    });
    const targetEdges = topo.nodes.length - 1;
    const savingM = topo.totalRaw - topo.mstTarget;
    const savingPct = ((savingM / topo.totalRaw) * 100).toFixed(2);
    document.getElementById('mst-kpi-total').textContent = `${topo.totalRaw} m`;
    document.getElementById('mst-kpi-cost').textContent = `${cost} m`;
    document.getElementById('mst-kpi-edges').textContent = `${count} / ${targetEdges}`;
    document.getElementById('mst-kpi-saving').textContent = `${savingPct}% (-${savingM} m)`;
  }

  function renderMstSvg() {
    const topo = topologies[currentTopoKey];
    const nodeMap = {};
    topo.nodes.forEach(n => { nodeMap[n.id] = n; });

    let html = '';
    // Edges
    topo.edges.forEach(e => {
      const n1 = nodeMap[e.u];
      const n2 = nodeMap[e.v];
      const st = edgeStates[edgeKey(e)];
      let stroke = '#334155';
      let width = 2.5;
      let dash = '';
      if (st === 'accepted') {
        stroke = '#10b981';
        width = 4.5;
      } else if (st === 'rejected') {
        stroke = '#ef4444';
        width = 2;
        dash = '6,5';
      }
      const mx = (n1.x + n2.x) / 2;
      const my = (n1.y + n2.y) / 2;
      html += `<line x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}" />`;
      html += `<rect x="${mx - 18}" y="${my - 11}" width="36" height="20" rx="4" fill="#091526" stroke="${stroke}" stroke-width="1"/>`;
      html += `<text x="${mx}" y="${my + 3}" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-size="11" font-weight="bold">${e.w}m</text>`;
    });

    // Nodes
    topo.nodes.forEach((n, idx) => {
      const isRoot = idx === 0;
      const fill = isRoot ? '#b45309' : '#0f172a';
      const stroke = isRoot ? '#fbbf24' : '#38bdf8';
      html += `<g transform="translate(${n.x},${n.y})">
        <circle r="24" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <text y="4" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="10" font-weight="bold">${n.id}</text>
        <text y="38" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="11">${n.label}</text>
      </g>`;
    });

    svg.innerHTML = html;
  }

  document.getElementById('mst-topology-select').addEventListener('change', (e) => {
    currentTopoKey = e.target.value;
    resetMst();
  });
  document.getElementById('btn-mst-kruskal-step').addEventListener('click', stepKruskal);
  document.getElementById('btn-mst-kruskal-all').addEventListener('click', () => {
    resetMst();
    while (stepKruskal()) {}
  });
  document.getElementById('btn-mst-prim-step').addEventListener('click', stepPrim);
  document.getElementById('btn-mst-prim-all').addEventListener('click', () => {
    resetMst();
    while (stepPrim()) {}
  });
  document.getElementById('btn-mst-reset').addEventListener('click', resetMst);

  resetMst();
}

/* ==========================================================================
   MODO 2: COMPRESSÃO DE TELEMETRIA (ÁRVORE DE HUFFMAN + CRC-16)
   ========================================================================== */
function initHuffmanSimulator() {
  const svg = document.getElementById('huffman-svg');
  if (!svg) return;

  const dict = {
    '00000': { name: 'Operação Nominal', prob: 0.90, code: '0', color: '#10b981' },
    '00010': { name: 'Nível/Bateria Alerta', prob: 0.04, code: '10', color: '#38bdf8' },
    '10000': { name: 'Sobrepressão/Obstáculo', prob: 0.025, code: '110', color: '#f59e0b' },
    '01000': { name: 'Sobretemperatura', prob: 0.02, code: '1110', color: '#fb923c' },
    '00100': { name: 'Vibração Guia', prob: 0.01, code: '11110', color: '#c084fc' },
    '00001': { name: 'ESD Trip Emergência', prob: 0.005, code: '11111', color: '#ef4444' }
  };

  let currentSym = '00000';
  let corrupted = false;

  function crc16ccitt(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= (str.charCodeAt(i) << 8);
      for (let j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function renderHuffman(sym, isCorrupt) {
    const info = dict[sym];
    const code = info.code;
    const txBits = isCorrupt ? (code.slice(0, -1) + (code.endsWith('0') ? '1' : '0')) : code;
    const crcTx = crc16ccitt(code);
    const crcRx = crc16ccitt(txBits);
    const crcOk = !isCorrupt && (crcTx === crcRx);

    document.getElementById('huff-active-symbol').textContent = `Símbolo: ${sym} (${info.name}) → '${txBits}' (${txBits.length}b)`;
    document.getElementById('huff-kpi-raw').textContent = '5 bits (fixo)';
    document.getElementById('huff-kpi-comp').textContent = `${code.length} bit(s) [Código: ${code}]`;
    document.getElementById('huff-kpi-crc').textContent = crcOk ? `0x${crcTx} VÁLIDO (ACK)` : `ERRO CRC (0x${crcRx} ≠ 0x${crcTx}) REJEITADO!`;
    document.getElementById('huff-kpi-crc').style.color = crcOk ? '#10b981' : '#ef4444';

    const frameBox = document.getElementById('huff-frame-box');
    frameBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
        <span><strong>Quadro Industrial:</strong> <code style="color:#fbbf24;">[Sync: 0xA5]</code> <code style="color:#38bdf8;">[Len: ${code.length}b]</code> <code style="color:${crcOk ? '#10b981' : '#ef4444'};">[Payload: ${txBits}]</code> <code style="color:#c084fc;">[CRC-16: 0x${crcTx}]</code></span>
        <span style="color:${crcOk ? '#10b981' : '#ef4444'};font-weight:bold;">${crcOk ? '✅ DECODIFICADO SEM PERDAS' : '🚨 BIT INVERTIDO POR EMI — DESCARTADO PELO SCADA'}</span>
      </div>
    `;

    // Coordinates of the 6-leaf Huffman tree
    const internal = [
      { id: 'N0', label: 'Raiz (1.00)', x: 220, y: 38, prefix: '' },
      { id: 'N1', label: '0.100', x: 350, y: 95, prefix: '1' },
      { id: 'N2', label: '0.060', x: 475, y: 155, prefix: '11' },
      { id: 'N3', label: '0.035', x: 595, y: 215, prefix: '111' },
      { id: 'N4', label: '0.015', x: 710, y: 275, prefix: '1111' }
    ];
    const leaves = [
      { sym: '00000', x: 105, y: 105, parent: 0, bit: '0' },
      { sym: '00010', x: 245, y: 165, parent: 1, bit: '0' },
      { sym: '10000', x: 370, y: 225, parent: 2, bit: '0' },
      { sym: '01000', x: 490, y: 285, parent: 3, bit: '0' },
      { sym: '00100', x: 615, y: 325, parent: 4, bit: '0' },
      { sym: '00001', x: 800, y: 325, parent: 4, bit: '1' }
    ];

    let html = '';
    // Internal edges (right spine '1')
    for (let i = 0; i < internal.length - 1; i++) {
      const p = internal[i];
      const c = internal[i + 1];
      const active = code.startsWith(c.prefix);
      html += `<line x1="${p.x}" y1="${p.y}" x2="${c.x}" y2="${c.y}" stroke="${active ? '#fbbf24' : '#334155'}" stroke-width="${active ? 4 : 2}"/>`;
      html += `<text x="${(p.x + c.x) / 2 + 12}" y="${(p.y + c.y) / 2 - 4}" fill="#fbbf24" font-family="monospace" font-size="12" font-weight="bold">1</text>`;
    }

    // Leaf edges
    leaves.forEach(lf => {
      const p = internal[lf.parent];
      const active = (lf.sym === sym);
      const stroke = active ? dict[lf.sym].color : '#334155';
      html += `<line x1="${p.x}" y1="${p.y}" x2="${lf.x}" y2="${lf.y}" stroke="${stroke}" stroke-width="${active ? 4.5 : 2}"/>`;
      html += `<text x="${(p.x + lf.x) / 2 - 10}" y="${(p.y + lf.y) / 2 - 4}" fill="#38bdf8" font-family="monospace" font-size="12" font-weight="bold">${lf.bit}</text>`;
    });

    // Internal nodes
    internal.forEach(n => {
      const active = code.startsWith(n.prefix);
      html += `<g transform="translate(${n.x},${n.y})">
        <circle r="20" fill="#0f172a" stroke="${active ? '#fbbf24' : '#475569'}" stroke-width="${active ? 3 : 1.8}"/>
        <text y="4" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="9.5">${n.label}</text>
      </g>`;
    });

    // Leaf nodes
    leaves.forEach(lf => {
      const d = dict[lf.sym];
      const active = (lf.sym === sym);
      html += `<g transform="translate(${lf.x},${lf.y})">
        <rect x="-46" y="-18" width="92" height="36" rx="7" fill="${active ? 'rgba(16,185,129,0.18)' : '#091526'}" stroke="${d.color}" stroke-width="${active ? 3 : 1.5}"/>
        <text y="-2" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="11" font-weight="bold">${lf.sym} (${d.code})</text>
        <text y="11" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="9">${(d.prob * 100).toFixed(1)}%</text>
      </g>`;
    });

    svg.innerHTML = html;
  }

  document.querySelectorAll('.huff-sym-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentSym = btn.getAttribute('data-sym');
      corrupted = false;
      renderHuffman(currentSym, false);
      const d = dict[currentSym];
      appendLog('huff-log', `Transmitido <code>${currentSym}</code> (${d.name}) → Huffman <code>'${d.code}'</code> (${d.code.length}b vs 5b fixos).`, d.color);
    });
  });

  document.getElementById('btn-huff-noise').addEventListener('click', () => {
    corrupted = true;
    renderHuffman(currentSym, true);
    appendLog('huff-log', `⚡ Ruído EMI injetado no pacote <code>${currentSym}</code>! Checksum CRC-16 falhou → Pacote descartado com segurança e retransmissão solicitada (NACK).`, '#ef4444');
  });

  document.getElementById('btn-huff-burst').addEventListener('click', () => {
    let rawBits = 100 * 5;
    let huffBits = 0;
    const keys = Object.keys(dict);
    for (let i = 0; i < 100; i++) {
      const r = Math.random();
      let acc = 0;
      let chosen = '00000';
      for (const k of keys) {
        acc += dict[k].prob;
        if (r <= acc) { chosen = k; break; }
      }
      huffBits += dict[chosen].code.length;
    }
    const saving = ((1 - huffBits / rawBits) * 100).toFixed(2);
    document.getElementById('huff-kpi-raw').textContent = `${rawBits} bits`;
    document.getElementById('huff-kpi-comp').textContent = `${huffBits} bits`;
    document.getElementById('huff-kpi-ratio').textContent = `${saving}% (L=${(huffBits / 100).toFixed(2)}b)`;
    appendLog('huff-log', `🚀 Rajada Monte Carlo (100 pacotes): <strong>${rawBits} bits → ${huffBits} bits</strong> (Economia real de <strong>${saving}%</strong>).`, '#38bdf8');
  });

  renderHuffman('00000', false);
}

/* ==========================================================================
   MODO 3: VISUALIZADOR BST VS ÁRVORE AVL AUTO-BALANCEADA
   ========================================================================== */
function initAvlSimulator() {
  const svg = document.getElementById('avl-svg');
  if (!svg) return;

  let mode = 'AVL'; // 'AVL' or 'BST'
  let insertedKeys = [30, 20, 40, 10, 25, 50];
  let highlightedKey = null;
  let lastRotationMsg = 'Árvore Inicial Balanceada';

  class TreeNode {
    constructor(val) {
      this.val = val;
      this.left = null;
      this.right = null;
      this.h = 1;
    }
  }

  function height(n) { return n ? n.h : 0; }
  function updateH(n) { if (n) n.h = 1 + Math.max(height(n.left), height(n.right)); }
  function getBF(n) { return n ? height(n.right) - height(n.left) : 0; }

  function rotateRight(y) {
    const x = y.left;
    const T2 = x.right;
    x.right = y;
    y.left = T2;
    updateH(y);
    updateH(x);
    return x;
  }

  function rotateLeft(x) {
    const y = x.right;
    const T2 = y.left;
    y.left = x;
    x.right = T2;
    updateH(x);
    updateH(y);
    return y;
  }

  function insertNode(node, val, isAvl) {
    if (!node) return new TreeNode(val);
    if (val < node.val) node.left = insertNode(node.left, val, isAvl);
    else if (val > node.val) node.right = insertNode(node.right, val, isAvl);
    else return node;

    updateH(node);
    if (!isAvl) return node;

    const bf = getBF(node);
    // LL
    if (bf < -1 && val < node.left.val) {
      lastRotationMsg = `Rotação Simples Direita (LL) no nó ${node.val}`;
      return rotateRight(node);
    }
    // RR
    if (bf > 1 && val > node.right.val) {
      lastRotationMsg = `Rotação Simples Esquerda (RR) no nó ${node.val}`;
      return rotateLeft(node);
    }
    // LR
    if (bf < -1 && val > node.left.val) {
      lastRotationMsg = `Rotação Dupla Esq-Dir (LR) no nó ${node.val}`;
      node.left = rotateLeft(node.left);
      return rotateRight(node);
    }
    // RL
    if (bf > 1 && val < node.right.val) {
      lastRotationMsg = `Rotação Dupla Dir-Esq (RL) no nó ${node.val}`;
      node.right = rotateRight(node.right);
      return rotateLeft(node);
    }
    return node;
  }

  function buildCurrentTree() {
    let root = null;
    insertedKeys.forEach(k => {
      root = insertNode(root, k, mode === 'AVL');
    });
    return root;
  }

  function renderTree() {
    const root = buildCurrentTree();
    document.getElementById('avl-rotation-badge').textContent = `${mode}: ${lastRotationMsg}`;
    document.getElementById('avl-canvas-title').textContent = mode === 'AVL'
      ? 'VISUALIZADOR DE ÁRVORE AUTO-BALANCEADA AVL (BF = h_dir - h_esq ∈ {-1, 0, +1})'
      : 'VISUALIZADOR DE ÁRVORE BINÁRIA DE BUSCA SIMPLES (BST — SUJEITA A DEGENERAÇÃO O(N))';

    let maxAbsBf = 0;
    const drawItems = [];

    function layout(node, depth, xMin, xMax) {
      if (!node) return;
      const x = (xMin + xMax) / 2;
      const y = 38 + depth * 56;
      const bf = getBF(node);
      if (Math.abs(bf) > maxAbsBf) maxAbsBf = Math.abs(bf);
      node._x = x;
      node._y = y;
      node._bf = bf;
      drawItems.push(node);
      layout(node.left, depth + 1, xMin, x);
      layout(node.right, depth + 1, x, xMax);
    }

    layout(root, 0, 30, 830);

    let html = '';
    drawItems.forEach(n => {
      if (n.left) {
        html += `<line x1="${n._x}" y1="${n._y}" x2="${n.left._x}" y2="${n.left._y}" stroke="#38bdf8" stroke-width="2.2"/>`;
      }
      if (n.right) {
        html += `<line x1="${n._x}" y1="${n._y}" x2="${n.right._x}" y2="${n.right._y}" stroke="#38bdf8" stroke-width="2.2"/>`;
      }
    });

    drawItems.forEach(n => {
      const isHi = (n.val === highlightedKey);
      const unbalanced = Math.abs(n._bf) > 1;
      const stroke = isHi ? '#fbbf24' : (unbalanced ? '#ef4444' : '#10b981');
      const fill = isHi ? '#b45309' : (unbalanced ? '#450a0a' : '#0f172a');
      const bfStr = n._bf > 0 ? `+${n._bf}` : `${n._bf}`;
      html += `<g transform="translate(${n._x},${n._y})">
        <circle r="19" fill="${fill}" stroke="${stroke}" stroke-width="${isHi ? 3.5 : 2.2}"/>
        <text y="4" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="11" font-weight="bold">${n.val}</text>
        <text x="24" y="-6" fill="${unbalanced ? '#fca5a5' : '#6ee7b7'}" font-family="monospace" font-size="9.5" font-weight="bold">BF=${bfStr}</text>
      </g>`;
    });

    svg.innerHTML = html;
    document.getElementById('avl-kpi-nodes').textContent = `${insertedKeys.length}`;
    document.getElementById('avl-kpi-height').textContent = `${height(root)}`;
    const bfEl = document.getElementById('avl-kpi-bf');
    bfEl.textContent = maxAbsBf <= 1 ? `${maxAbsBf} (Balanceada)` : `${maxAbsBf} (DEGENERADA!)`;
    bfEl.style.color = maxAbsBf <= 1 ? '#10b981' : '#ef4444';
  }

  function animateSequence(seq, label) {
    const bar = document.getElementById('avl-traversal-bar');
    bar.textContent = `${label}: [ ${seq.join(' → ')} ]`;
    seq.forEach((val, idx) => {
      setTimeout(() => {
        highlightedKey = val;
        renderTree();
      }, idx * 280);
    });
    setTimeout(() => {
      highlightedKey = null;
      renderTree();
    }, seq.length * 280 + 300);
  }

  document.getElementById('btn-mode-avl').addEventListener('click', () => {
    mode = 'AVL';
    document.getElementById('btn-mode-avl').className = 'btn btn-primary';
    document.getElementById('btn-mode-bst').className = 'btn btn-outline';
    lastRotationMsg = 'Rebalanceado em Modo AVL';
    renderTree();
    appendLog('avl-log', 'Modo <strong>Árvore AVL</strong> ativado: invariante BF ∈ {-1, 0, +1} garantido em O(log N).', '#10b981');
  });

  document.getElementById('btn-mode-bst').addEventListener('click', () => {
    mode = 'BST';
    document.getElementById('btn-mode-bst').className = 'btn btn-primary';
    document.getElementById('btn-mode-avl').className = 'btn btn-outline';
    lastRotationMsg = 'Sem rotações (BST simples)';
    renderTree();
    appendLog('avl-log', 'Modo <strong>BST Simples</strong> ativado: sem rotações automáticas.', '#f59e0b');
  });

  document.getElementById('btn-avl-insert').addEventListener('click', () => {
    const inp = document.getElementById('avl-input-val');
    const v = parseInt(inp.value, 10);
    if (isNaN(v)) return;
    if (!insertedKeys.includes(v)) {
      insertedKeys.push(v);
      highlightedKey = v;
      renderTree();
      appendLog('avl-log', `Chave <strong>${v}</strong> inserida (${lastRotationMsg}).`, '#38bdf8');
    }
    inp.value = '';
  });

  document.getElementById('btn-avl-search').addEventListener('click', () => {
    const v = parseInt(document.getElementById('avl-input-val').value, 10);
    if (isNaN(v)) return;
    let cur = buildCurrentTree();
    const path = [];
    while (cur) {
      path.push(cur.val);
      if (v === cur.val) break;
      cur = v < cur.val ? cur.left : cur.right;
    }
    animateSequence(path, `Busca por ${v} (${path[path.length - 1] === v ? 'ENCONTRADO' : 'NÃO ENCONTRADO'} em ${path.length} passos)`);
    appendLog('avl-log', `🔍 Busca por <code>${v}</code> visitou ${path.length} nós: [${path.join(' → ')}].`, '#fbbf24');
  });

  document.getElementById('btn-avl-seq-critica').addEventListener('click', () => {
    insertedKeys = [10, 20, 30, 40, 50, 60];
    lastRotationMsg = mode === 'AVL' ? 'Rotações RR aplicadas (h=3)' : 'Degeneração Linear O(N) (h=6)';
    renderTree();
    appendLog('avl-log', `🔥 Sequência ordenada de timestamps <code>[10, 20, 30, 40, 50, 60]</code> carregada em modo <strong>${mode}</strong>! Compare alternando entre BST (h=6) e AVL (h=3).`, '#ef4444');
  });

  document.getElementById('btn-avl-random').addEventListener('click', () => {
    if (insertedKeys.length >= 15) return;
    let r = Math.floor(Math.random() * 90) + 10;
    while (insertedKeys.includes(r)) r = Math.floor(Math.random() * 90) + 10;
    insertedKeys.push(r);
    highlightedKey = r;
    renderTree();
    appendLog('avl-log', `🎲 Inserido timestamp aleatório <code>${r}</code> (${lastRotationMsg}).`, '#38bdf8');
  });

  document.getElementById('btn-avl-rebalance').addEventListener('click', () => {
    mode = 'AVL';
    document.getElementById('btn-mode-avl').className = 'btn btn-primary';
    document.getElementById('btn-mode-bst').className = 'btn btn-outline';
    lastRotationMsg = 'Convertido de BST para AVL com Rotações O(1)';
    renderTree();
    appendLog('avl-log', '✨ Árvore convertida e balanceada em topologia AVL ótima!', '#10b981');
  });

  document.getElementById('btn-avl-clear').addEventListener('click', () => {
    insertedKeys = [40];
    renderTree();
    appendLog('avl-log', 'Árvore reiniciada com nó raiz 40.', '#94a3b8');
  });

  document.getElementById('btn-trav-pre').addEventListener('click', () => {
    const seq = [];
    (function pre(n) { if (!n) return; seq.push(n.val); pre(n.left); pre(n.right); })(buildCurrentTree());
    animateSequence(seq, 'Travessia Pre-Order (Raiz → Esq → Dir)');
  });
  document.getElementById('btn-trav-in').addEventListener('click', () => {
    const seq = [];
    (function ino(n) { if (!n) return; ino(n.left); seq.push(n.val); ino(n.right); })(buildCurrentTree());
    animateSequence(seq, 'Travessia In-Order Ordenada (Esq → Raiz → Dir)');
  });
  document.getElementById('btn-trav-post').addEventListener('click', () => {
    const seq = [];
    (function post(n) { if (!n) return; post(n.left); post(n.right); seq.push(n.val); })(buildCurrentTree());
    animateSequence(seq, 'Travessia Post-Order Bottom-Up (Esq → Dir → Raiz)');
  });

  renderTree();
}

/* ==========================================================================
   MODO 4: NAVEGAÇÃO CONTÍNUA RRT + INDEXAÇÃO ESPACIAL LIDAR KD-TREE
   ========================================================================== */
function initRrtKdSimulator() {
  const canvas = document.getElementById('rrt-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const start = { x: 70, y: 205 };
  const goal = { x: 770, y: 205 };
  let showKdPartitions = true;
  let obstacles = [
    { x: 250, y: 205, r: 36 },
    { x: 420, y: 135, r: 38 },
    { x: 435, y: 275, r: 38 },
    { x: 600, y: 205, r: 36 }
  ];
  let rrtNodes = [];
  let rrtPath = [];
  let smoothPath = [];
  let queryPt = { x: 330, y: 205 };

  function segmentHitsObstacle(p1, p2, obsList) {
    for (const o of obsList) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((o.x - p1.x) * dx + (o.y - p1.y) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = p1.x + t * dx;
      const cy = p1.y + t * dy;
      const dist = Math.hypot(cx - o.x, cy - o.y);
      if (dist < o.r + 10) return true;
    }
    return false;
  }

  function runRrt() {
    rrtNodes = [{ x: start.x, y: start.y, parent: -1 }];
    rrtPath = [];
    smoothPath = [];
    const step = 28;
    let reachedIdx = -1;

    for (let iter = 0; iter < 650; iter++) {
      const sample = (Math.random() < 0.18)
        ? { x: goal.x, y: goal.y }
        : { x: 40 + Math.random() * 760, y: 35 + Math.random() * 340 };

      let nearIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < rrtNodes.length; i++) {
        const d = Math.hypot(rrtNodes[i].x - sample.x, rrtNodes[i].y - sample.y);
        if (d < bestD) { bestD = d; nearIdx = i; }
      }

      const near = rrtNodes[nearIdx];
      const ang = Math.atan2(sample.y - near.y, sample.x - near.x);
      const cand = {
        x: near.x + Math.cos(ang) * Math.min(step, bestD),
        y: near.y + Math.sin(ang) * Math.min(step, bestD),
        parent: nearIdx
      };

      if (!segmentHitsObstacle(near, cand, obstacles)) {
        const idx = rrtNodes.length;
        rrtNodes.push(cand);
        if (Math.hypot(cand.x - goal.x, cand.y - goal.y) < 32 && !segmentHitsObstacle(cand, goal, obstacles)) {
          reachedIdx = rrtNodes.length;
          rrtNodes.push({ x: goal.x, y: goal.y, parent: idx });
          break;
        }
      }
    }

    if (reachedIdx !== -1) {
      let cur = reachedIdx;
      while (cur !== -1) {
        rrtPath.unshift(rrtNodes[cur]);
        cur = rrtNodes[cur].parent;
      }
      // Greedy Shortcut Smoothing
      smoothPath = [rrtPath[0]];
      let i = 0;
      while (i < rrtPath.length - 1) {
        let j = rrtPath.length - 1;
        while (j > i + 1) {
          if (!segmentHitsObstacle(rrtPath[i], rrtPath[j], obstacles)) break;
          j--;
        }
        smoothPath.push(rrtPath[j]);
        i = j;
      }
      appendLog('rrt-log', `✅ RRT convergiu com <strong>${rrtNodes.length} nós</strong>! Poda gulosa suavizou a rota de ${rrtPath.length} para <strong>${smoothPath.length} waypoints</strong>.`, '#10b981');
    } else {
      appendLog('rrt-log', '⚠️ RRT não encontrou passagem em 650 amostras (corredor obstruído).', '#ef4444');
    }

    drawRrtCanvas();
  }

  function drawKdTreeRecursive(pts, depth, xMin, xMax, yMin, yMax) {
    if (!pts.length) return;
    const axis = depth % 2;
    pts.sort((a, b) => axis === 0 ? a.x - b.x : a.y - b.y);
    const mid = Math.floor(pts.length / 2);
    const med = pts[mid];

    ctx.save();
    ctx.strokeStyle = axis === 0 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (axis === 0) {
      ctx.moveTo(med.x, yMin);
      ctx.lineTo(med.x, yMax);
    } else {
      ctx.moveTo(xMin, med.y);
      ctx.lineTo(xMax, med.y);
    }
    ctx.stroke();
    ctx.restore();

    drawKdTreeRecursive(pts.slice(0, mid), depth + 1, xMin, axis === 0 ? med.x : xMax, yMin, axis === 1 ? med.y : yMax);
    drawKdTreeRecursive(pts.slice(mid + 1), depth + 1, axis === 0 ? med.x : xMin, xMax, axis === 1 ? med.y : yMin, yMax);
  }

  function drawRrtCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Corridor borders
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 800, 370);

    // KD-Tree partitions over obstacle centers
    if (showKdPartitions && obstacles.length > 0) {
      drawKdTreeRecursive(obstacles.map(o => ({ x: o.x, y: o.y })), 0, 20, 820, 20, 390);
    }

    // RRT Tree branches
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < rrtNodes.length; i++) {
      const n = rrtNodes[i];
      const p = rrtNodes[n.parent];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
    }

    // Obstacles
    obstacles.forEach((o, idx) => {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fca5a5';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`OBS-${idx + 1}`, o.x, o.y + 3);
    });

    // Nearest Neighbor KD-Tree query visualization from AGV probe
    if (obstacles.length > 0) {
      let bestObs = obstacles[0];
      let bestDist = Infinity;
      obstacles.forEach(o => {
        const d = Math.hypot(o.x - queryPt.x, o.y - queryPt.y);
        if (d < bestDist) { bestDist = d; bestObs = o; }
      });
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(queryPt.x, queryPt.y, bestDist, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(queryPt.x, queryPt.y);
      ctx.lineTo(bestObs.x, bestObs.y);
      ctx.stroke();
      ctx.restore();

      document.getElementById('rrt-kpi-nn').textContent = `${bestDist.toFixed(1)} px`;
      const kdVisits = Math.max(1, Math.ceil(Math.log2(obstacles.length + 1)));
      document.getElementById('rrt-kpi-comps').textContent = `${kdVisits} visitas vs ${obstacles.length} lin`;
    }

    // Raw RRT path
    if (rrtPath.length > 1) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      rrtPath.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }

    // Smoothed RRT Path
    if (smoothPath.length > 1) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      ctx.beginPath();
      smoothPath.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }

    // Start & Goal
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(start.x, start.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('q_init', start.x, start.y - 18);

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(goal.x, goal.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('q_goal', goal.x, goal.y - 18);

    document.getElementById('rrt-kpi-nodes').textContent = `${rrtNodes.length} nós`;
    document.getElementById('rrt-kpi-path').textContent = rrtPath.length ? `${rrtPath.length} → ${smoothPath.length} pts` : 'Sem rota';
  }

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    queryPt = { x, y };
    if (Math.hypot(x - start.x, y - start.y) > 45 && Math.hypot(x - goal.x, y - goal.y) > 45) {
      obstacles.push({ x, y, r: 30 });
      appendLog('rrt-log', `🚧 Novo obstáculo LiDAR adicionado em (${Math.round(x)}, ${Math.round(y)}) e reindexado na KD-Tree.`, '#fbbf24');
      runRrt();
    }
  });

  document.getElementById('btn-rrt-run').addEventListener('click', runRrt);
  document.getElementById('btn-kdtree-toggle').addEventListener('click', (e) => {
    showKdPartitions = !showKdPartitions;
    e.target.textContent = `📐 Partições KD-Tree: ${showKdPartitions ? 'ON' : 'OFF'}`;
    drawRrtCanvas();
  });
  document.getElementById('btn-rrt-preset-obs').addEventListener('click', () => {
    obstacles = [
      { x: 250, y: 205, r: 36 },
      { x: 420, y: 135, r: 38 },
      { x: 435, y: 275, r: 38 },
      { x: 600, y: 205, r: 36 }
    ];
    runRrt();
  });
  document.getElementById('btn-rrt-clear-obs').addEventListener('click', () => {
    obstacles = [];
    runRrt();
  });

  runRrt();
}

/* ==========================================================================
   MODO 5: BEHAVIOR TREE (50 HZ) + ÁRVORE DE DECISÃO ID3/CART
   ========================================================================== */
function initBtId3Simulator() {
  const svg = document.getElementById('bt-svg');
  if (!svg) return;

  const chkEsd = document.getElementById('bt-esd200');
  const slLidar = document.getElementById('bt-slider-lidar');
  const slBat = document.getElementById('bt-slider-bat');
  const slVib = document.getElementById('bt-slider-vib');
  const slTemp = document.getElementById('bt-slider-temp');

  function evaluateBtAndId3() {
    const esd = chkEsd.checked;
    const lidar = parseFloat(slLidar.value);
    const bat = parseInt(slBat.value, 10);
    const vib = parseFloat(slVib.value);
    const temp = parseInt(slTemp.value, 10);

    document.getElementById('bt-val-lidar').textContent = `${lidar.toFixed(1)} m`;
    document.getElementById('bt-val-bat').textContent = `${bat} %`;
    document.getElementById('bt-val-vib').textContent = `${vib.toFixed(1)} mm/s`;
    document.getElementById('bt-val-temp').textContent = `${temp} °C`;

    // 1. Behavior Tree Evaluation (Selector Root -> 3 Sequences)
    let b1Status = 'FAILURE';
    let b2Status = 'FAILURE';
    let b3Status = 'FAILURE';
    let activeAction = '';

    if (esd || lidar < 0.8) {
      b1Status = 'SUCCESS';
      activeAction = esd ? '🚨 TRIP EMERGÊNCIA SIS (ESD/VIB)' : '🛑 FREIO COLISÃO LIDAR (<0.8m)';
    } else if (bat < 20) {
      b2Status = 'RUNNING';
      activeAction = '🔋 RETORNO DOCKING RECARGA (BT-201 < 20%)';
    } else {
      b3Status = 'RUNNING';
      activeAction = '🚜 MISSÃO FOLLOW-ME & COLETA A-301 ATIVA';
    }

    document.getElementById('bt-active-action').textContent = activeAction;

    // 2. ID3 / CART Predictive Maintenance Classification
    let diagText = '';
    let diagColor = '#10b981';
    let entropy = 0.0;
    let gini = 0.0;

    if (vib > 7.0 || temp > 85) {
      diagText = '🔴 FALHA CRÍTICA ROLAMENTO / SOBRECARGA TÉRMICA M-301';
      diagColor = '#ef4444';
      entropy = 0.15;
      gini = 0.04;
    } else if (vib > 4.5 || temp > 70) {
      diagText = '🟡 ALERTA PREDITIVO: DESALINHAMENTO / AQUECIMENTO M-301';
      diagColor = '#fbbf24';
      entropy = 0.42;
      gini = 0.16;
    } else {
      diagText = '✅ OPERAÇÃO SAUDÁVEL (Nó Folha Puro ID3/CART)';
      diagColor = '#10b981';
      entropy = 0.00;
      gini = 0.00;
    }

    const diagEl = document.getElementById('id3-diag-label');
    diagEl.textContent = diagText;
    diagEl.style.color = diagColor;
    document.getElementById('id3-kpi-entropy').textContent = `H=${entropy.toFixed(2)}b | IG=0.764b`;
    document.getElementById('id3-kpi-gini').textContent = `Gini = ${gini.toFixed(3)}`;

    // Render SVG (Left side: Behavior Tree 50 Hz, Right side: CART Decision Tree)
    const colorMap = { SUCCESS: '#10b981', RUNNING: '#38bdf8', FAILURE: '#ef4444', IDLE: '#334155' };
    const cB1 = colorMap[b1Status];
    const cB2 = colorMap[b2Status];
    const cB3 = colorMap[b3Status];

    svg.innerHTML = `
      <!-- Titles -->
      <text x="235" y="24" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-size="12" font-weight="bold">BEHAVIOR TREE REATIVA (50 Hz Tick)</text>
      <text x="655" y="24" text-anchor="middle" fill="#fbbf24" font-family="monospace" font-size="12" font-weight="bold">ÁRVORE PREDITIVA ID3 / CART (M-301)</text>
      <line x1="465" y1="15" x2="465" y2="395" stroke="#1e3a5f" stroke-width="1.5" stroke-dasharray="5,5"/>

      <!-- BT Root Selector -->
      <line x1="235" y1="68" x2="95" y2="145" stroke="${cB1}" stroke-width="3"/>
      <line x1="235" y1="68" x2="235" y2="145" stroke="${cB2}" stroke-width="3"/>
      <line x1="235" y1="68" x2="375" y2="145" stroke="${cB3}" stroke-width="3"/>
      <rect x="165" y="42" width="140" height="34" rx="6" fill="#0f172a" stroke="#fbbf24" stroke-width="2.5"/>
      <text x="235" y="63" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11" font-weight="bold">[ ? ] Selector Raiz</text>

      <!-- BT Sequences -->
      <rect x="35" y="145" width="120" height="34" rx="6" fill="#091526" stroke="${cB1}" stroke-width="2.5"/>
      <text x="95" y="166" text-anchor="middle" fill="#fff" font-family="monospace" font-size="10">[ → ] 1. Segurança</text>

      <rect x="175" y="145" width="120" height="34" rx="6" fill="#091526" stroke="${cB2}" stroke-width="2.5"/>
      <text x="235" y="166" text-anchor="middle" fill="#fff" font-family="monospace" font-size="10">[ → ] 2. Bateria BMS</text>

      <rect x="315" y="145" width="120" height="34" rx="6" fill="#091526" stroke="${cB3}" stroke-width="2.5"/>
      <text x="375" y="166" text-anchor="middle" fill="#fff" font-family="monospace" font-size="10">[ → ] 3. Follow-Me</text>

      <!-- BT Leaf Actions -->
      <line x1="95" y1="179" x2="95" y2="255" stroke="${cB1}" stroke-width="2.5"/>
      <rect x="28" y="255" width="134" height="52" rx="8" fill="#0f172a" stroke="${cB1}" stroke-width="2.5"/>
      <text x="95" y="276" text-anchor="middle" fill="#fff" font-family="monospace" font-size="9.5" font-weight="bold">ESD/LiDAR &lt; 0.8m</text>
      <text x="95" y="295" text-anchor="middle" fill="${cB1}" font-family="monospace" font-size="10" font-weight="bold">${b1Status}</text>

      <line x1="235" y1="179" x2="235" y2="255" stroke="${cB2}" stroke-width="2.5"/>
      <rect x="168" y="255" width="134" height="52" rx="8" fill="#0f172a" stroke="${cB2}" stroke-width="2.5"/>
      <text x="235" y="276" text-anchor="middle" fill="#fff" font-family="monospace" font-size="9.5" font-weight="bold">Docking (BT&lt;20%)</text>
      <text x="235" y="295" text-anchor="middle" fill="${cB2}" font-family="monospace" font-size="10" font-weight="bold">${b2Status}</text>

      <line x1="375" y1="179" x2="375" y2="255" stroke="${cB3}" stroke-width="2.5"/>
      <rect x="308" y="255" width="134" height="52" rx="8" fill="#0f172a" stroke="${cB3}" stroke-width="2.5"/>
      <text x="375" y="276" text-anchor="middle" fill="#fff" font-family="monospace" font-size="9.5" font-weight="bold">M-301 &amp; Braço A-301</text>
      <text x="375" y="295" text-anchor="middle" fill="${cB3}" font-family="monospace" font-size="10" font-weight="bold">${b3Status}</text>

      <!-- ID3 / CART Decision Tree (Right Side) -->
      <line x1="655" y1="76" x2="555" y2="165" stroke="${vib <= 4.5 ? '#10b981' : '#334155'}" stroke-width="3"/>
      <line x1="655" y1="76" x2="755" y2="165" stroke="${vib > 4.5 ? '#ef4444' : '#334155'}" stroke-width="3"/>
      <rect x="570" y="42" width="170" height="36" rx="6" fill="#0f172a" stroke="#fbbf24" stroke-width="2.2"/>
      <text x="655" y="64" text-anchor="middle" fill="#fff" font-family="monospace" font-size="10" font-weight="bold">Raiz ID3: Vibração &gt; 4.5?</text>

      <!-- Left child: Temp check -->
      <rect x="490" y="165" width="135" height="36" rx="6" fill="#091526" stroke="${vib <= 4.5 ? '#38bdf8' : '#334155'}" stroke-width="2"/>
      <text x="557" y="187" text-anchor="middle" fill="#fff" font-family="monospace" font-size="9.5">Temp M-301 &gt; 70°C?</text>

      <!-- Right child: Critical Vib check -->
      <rect x="690" y="165" width="135" height="36" rx="6" fill="#091526" stroke="${vib > 4.5 ? '#ef4444' : '#334155'}" stroke-width="2"/>
      <text x="757" y="187" text-anchor="middle" fill="#fff" font-family="monospace" font-size="9.5">Vibração &gt; 7.0 mm/s?</text>

      <!-- Leaf summary box -->
      <rect x="495" y="265" width="330" height="70" rx="8" fill="#040d1a" stroke="${diagColor}" stroke-width="2.5"/>
      <text x="660" y="292" text-anchor="middle" fill="${diagColor}" font-family="monospace" font-size="11" font-weight="bold">${diagText}</text>
      <text x="660" y="316" text-anchor="middle" fill="#94a3b8" font-family="monospace" font-size="10">Vib=${vib.toFixed(1)} mm/s | Temp=${temp}°C | Gini=${gini.toFixed(3)}</text>
    `;
  }

  [chkEsd, slLidar, slBat, slVib, slTemp].forEach(el => {
    el.addEventListener('input', () => {
      evaluateBtAndId3();
      appendLog('bt-log', `Tick 50Hz → <strong>${document.getElementById('bt-active-action').textContent}</strong> | ID3: ${document.getElementById('id3-diag-label').textContent}`, '#c084fc');
    });
  });

  evaluateBtAndId3();
  appendLog('bt-log', 'Motor Behavior Tree (50 Hz) + Classificador ID3/CART inicializados.', '#10b981');
}
