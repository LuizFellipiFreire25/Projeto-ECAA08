/* ============================================================================
   SCADA-Core Automática — Visão-AGV | ECAA08 (UNIFEI)
   Módulo 4 — Controlador de Estado, Edição Dinâmica & Fechos Automáticos
   Responsável (Parte 4): Vinicius Resende
   - Gestão de estado, pilha de Undo e notificações Toast
   - Inclusão/remoção dinâmica de vértices, arestas direcionadas, bidirecionais e laços
   - Fechos automáticos (Reflexivo, Simétrico e Transitivo via Warshall), layout e JSON
   ============================================================================ */

(function (global) {
  'use strict';

  const App = (global.RelacoesAGV = global.RelacoesAGV || {});

  const state = (App.state = {
    presetKey: 'malha-agv',
    title: '',
    subtitle: '',
    relationMeaning: '',
    nodes: [],
    edges: [],
    history: [],
    mode: 'connect',
    connectOriginId: null,
    selectedNodeId: null,
    selectedEdgeKey: null,
    hoveredNodeId: null,
    hoveredEdgeKey: null,
    highlightProp: null,
    hasseMode: false,
    showLabels: true,
    showCounterexamples: true,
    activeDetailTab: 'matrix',
    autoNodeSeq: 1,
    drag: { active: false, nodeId: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false },
    quiz: { index: 0, score: 0, answered: false, selectedProps: new Set(), selectedClass: null }
  });

  App.pushHistory = function () {
    state.history.push({
      nodes: state.nodes.map(n => ({ ...n })),
      edges: state.edges.map(e => ({ ...e }))
    });
    if (state.history.length > 40) state.history.shift();
    App.updateUndoButton();
  };

  App.updateUndoButton = function () {
    const btn = document.getElementById('btn-rel-undo');
    if (!btn) return;
    btn.disabled = state.history.length === 0;
    btn.style.opacity = state.history.length === 0 ? '0.45' : '1';
  };

  App.showToast = function (msg, type = 'info') {
    const box = document.getElementById('rel-toast-container');
    if (!box) return;
    const colors = {
      success: 'border-color:#10b981; background:rgba(6,78,59,0.95); color:#a7f3d0;',
      warning: 'border-color:#f59e0b; background:rgba(69,26,3,0.95); color:#fde68a;',
      error:   'border-color:#f43f5e; background:rgba(76,5,25,0.95); color:#fecdd3;',
      info:    'border-color:#06b6d4; background:rgba(8,51,68,0.95); color:#cffafe;'
    };
    const el = document.createElement('div');
    el.style.cssText = `padding:0.65rem 1rem; border-radius:10px; border:1px solid; font-size:0.82rem; font-weight:600; box-shadow:0 10px 25px rgba(0,0,0,0.45); transition:all 0.25s; pointer-events:auto; ${colors[type] || colors.info}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 250);
    }, 3100);
  };

  function undoAction() {
    if (state.history.length === 0) {
      App.showToast('Nada para desfazer no momento.', 'info');
      return;
    }
    const prev = state.history.pop();
    state.nodes = prev.nodes;
    state.edges = prev.edges;
    state.connectOriginId = null;
    state.selectedNodeId = null;
    state.selectedEdgeKey = null;
    App.updateUndoButton();
    App.renderAll();
    App.showToast('Última alteração desfeita.', 'info');
  }

  function loadPreset(key) {
    const p = App.PRESETS[key];
    if (!p) return;
    if (state.nodes.length > 0) App.pushHistory();
    state.presetKey = key;
    state.title = p.title;
    state.subtitle = p.subtitle;
    state.relationMeaning = p.relationMeaning;
    state.nodes = p.nodes.map(n => ({ ...n }));
    state.edges = p.edges.map(e => ({ ...e }));
    state.connectOriginId = null;
    state.selectedNodeId = null;
    state.selectedEdgeKey = null;
    state.highlightProp = null;
    state.hasseMode = false;

    document.querySelectorAll('.rel-preset-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === key);
    });
    App.renderAll();
    App.showToast(`Cenário carregado: ${p.title}`, 'info');
  }

  function findFreePosition() {
    const cx = App.SVG_W / 2, cy = App.SVG_H / 2;
    for (let attempt = 0; attempt < 24; attempt++) {
      const angle = (attempt * 137.5 * Math.PI) / 180;
      const radius = 125 + (attempt % 3) * 58;
      const x = Math.max(70, Math.min(App.SVG_W - 70, Math.round(cx + Math.cos(angle) * radius)));
      const y = Math.max(68, Math.min(App.SVG_H - 68, Math.round(cy + Math.sin(angle) * radius * 0.72)));
      if (!state.nodes.some(n => Math.hypot(n.x - x, n.y - y) < 88)) return { x, y };
    }
    return { x: Math.round(120 + Math.random() * (App.SVG_W - 240)), y: Math.round(90 + Math.random() * (App.SVG_H - 180)) };
  }

  App.addNode = function (tagRaw, labelRaw, cat, xOpt, yOpt) {
    let id = (tagRaw || '').trim().toUpperCase().replace(/\s+/g, '-');
    if (!id) {
      while (state.nodes.some(n => n.id === `EST-${String(state.autoNodeSeq).padStart(2, '0')}`)) state.autoNodeSeq++;
      id = `EST-${String(state.autoNodeSeq++).padStart(2, '0')}`;
    }
    if (id.length > 12) id = id.slice(0, 12);
    if (state.nodes.some(n => n.id === id)) {
      App.showToast(`Já existe um vértice com a TAG "${id}". Escolha outra TAG.`, 'warning');
      return false;
    }
    const label = (labelRaw || '').trim() || (App.NODE_CATEGORIES[cat]?.label || 'Estação AGV');
    const pos = (typeof xOpt === 'number' && typeof yOpt === 'number')
      ? { x: Math.max(55, Math.min(App.SVG_W - 55, Math.round(xOpt))), y: Math.max(55, Math.min(App.SVG_H - 55, Math.round(yOpt))) }
      : findFreePosition();

    App.pushHistory();
    state.nodes.push({ id, label: label.slice(0, 22), cat: App.NODE_CATEGORIES[cat] ? cat : 'station', x: pos.x, y: pos.y });
    state.selectedNodeId = id;
    state.selectedEdgeKey = null;
    App.renderAll();
    App.showToast(`Vértice ${id} (${label}) adicionado à planta!`, 'success');
    return true;
  };

  App.removeNode = function (id) {
    if (!state.nodes.some(n => n.id === id)) return;
    App.pushHistory();
    state.nodes = state.nodes.filter(n => n.id !== id);
    state.edges = state.edges.filter(e => e.from !== id && e.to !== id);
    if (state.connectOriginId === id) state.connectOriginId = null;
    if (state.selectedNodeId === id) state.selectedNodeId = null;
    state.selectedEdgeKey = null;
    App.renderAll();
    App.showToast(`Vértice ${id} e suas arestas incidentes foram removidos.`, 'warning');
  };

  App.addOrToggleEdge = function (from, to, labelRaw, type = 'corredor', forceAdd = false) {
    if (!from || !to) return false;
    if (!state.nodes.some(n => n.id === from) || !state.nodes.some(n => n.id === to)) return false;

    const idx = state.edges.findIndex(e => e.from === from && e.to === to);
    if (idx !== -1) {
      if (forceAdd) { App.showToast(`A conexão (${from} → ${to}) já existe na relação R.`, 'info'); return false; }
      App.pushHistory();
      state.edges.splice(idx, 1);
      if (state.selectedEdgeKey === App.edgeKey(from, to)) state.selectedEdgeKey = null;
      App.renderAll();
      App.showToast(`Aresta (${from} → ${to}) removida de R.`, 'warning');
      return true;
    }

    App.pushHistory();
    const defaultLabel = from === to ? 'Auto-laço' : (labelRaw && labelRaw.trim() ? labelRaw.trim() : `${from}→${to}`);
    state.edges.push({ from, to, label: defaultLabel.slice(0, 18), type: from === to ? 'permanencia' : type });
    state.selectedEdgeKey = App.edgeKey(from, to);
    state.selectedNodeId = null;
    App.renderAll();
    App.showToast(from === to ? `Auto-laço reflexivo (${from}, ${from}) adicionado!` : `Aresta direcionada (${from} → ${to}) adicionada!`, 'success');
    return true;
  };

  function addBidirectionalEdge(u, v, labelRaw, type = 'corredor') {
    if (!u || !v) return;
    if (u === v) { App.addOrToggleEdge(u, u, labelRaw || 'Auto-laço', 'permanencia', true); return; }
    const hasUV = state.edges.some(e => e.from === u && e.to === v);
    const hasVU = state.edges.some(e => e.from === v && e.to === u);
    if (hasUV && hasVU) { App.showToast(`O par bidirecional (${u} ↔ ${v}) já está completo.`, 'info'); return; }
    App.pushHistory();
    const lbl = (labelRaw || '').trim() || 'Bidirecional';
    if (!hasUV) state.edges.push({ from: u, to: v, label: lbl.slice(0, 18), type });
    if (!hasVU) state.edges.push({ from: v, to: u, label: lbl.slice(0, 18), type });
    App.renderAll();
    App.showToast(`Par bidirecional (${u} ↔ ${v}) criado na relação R!`, 'success');
  }

  App.removeEdge = function (from, to) {
    const idx = state.edges.findIndex(e => e.from === from && e.to === to);
    if (idx === -1) return;
    App.pushHistory();
    state.edges.splice(idx, 1);
    if (state.selectedEdgeKey === App.edgeKey(from, to)) state.selectedEdgeKey = null;
    App.renderAll();
    App.showToast(`Par (${from}, ${to}) removido de R.`, 'warning');
  };

  App.handleNodeClick = function (nodeId) {
    if (state.mode === 'delete') { App.removeNode(nodeId); return; }
    if (state.mode === 'connect') {
      if (!state.connectOriginId) {
        state.connectOriginId = nodeId;
        state.selectedNodeId = nodeId;
        state.selectedEdgeKey = null;
        App.renderAll();
        App.showToast(`Origem selecionada: ${nodeId}. Clique em outro vértice para conectar (ou em ${nodeId} novamente para auto-laço).`, 'info');
      } else {
        const origin = state.connectOriginId;
        state.connectOriginId = null;
        const lbl = document.getElementById('inp-edge-label')?.value || '';
        const typ = document.getElementById('inp-edge-type')?.value || 'corredor';
        App.addOrToggleEdge(origin, nodeId, lbl, typ, false);
      }
    }
  };

  App.applyReflexiveClosure = function () {
    const a = App.analyzeRelation(state.nodes, state.edges);
    if (a.missingLoops.length === 0) { App.showToast('A relação já é Reflexiva!', 'info'); return; }
    App.pushHistory();
    a.missingLoops.forEach(id => state.edges.push({ from: id, to: id, label: 'Auto-laço', type: 'permanencia' }));
    App.renderAll();
    App.showToast(`Fecho Reflexivo aplicado: +${a.missingLoops.length} auto-laço(s).`, 'success');
  };

  App.applySymmetricClosure = function () {
    const a = App.analyzeRelation(state.nodes, state.edges);
    if (a.missingSym.length === 0) { App.showToast('A relação já é Simétrica!', 'info'); return; }
    App.pushHistory();
    let count = 0;
    a.missingSym.forEach(m => {
      if (!state.edges.some(e => e.from === m.from && e.to === m.to)) {
        state.edges.push({ from: m.from, to: m.to, label: 'Retorno', type: 'corredor' });
        count++;
      }
    });
    App.renderAll();
    App.showToast(`Fecho Simétrico aplicado: +${count} aresta(s) de retorno.`, 'success');
  };

  App.applyTransitiveClosure = function () {
    const a = App.analyzeRelation(state.nodes, state.edges);
    if (a.warshallNewPairs.length === 0) { App.showToast('A relação já é Transitiva (Warshall = R)!', 'info'); return; }
    App.pushHistory();
    a.warshallNewPairs.forEach(p => {
      state.edges.push({ from: p.from, to: p.to, label: p.from === p.to ? 'Ciclo' : 'trans.', type: p.from === p.to ? 'permanencia' : 'precedencia' });
    });
    App.renderAll();
    App.showToast(`Fecho Transitivo (Warshall) aplicado: +${a.warshallNewPairs.length} atalho(s).`, 'success');
  };

  function clearEdgesOnly() {
    if (state.edges.length === 0) return;
    App.pushHistory();
    state.edges = [];
    state.selectedEdgeKey = null;
    state.connectOriginId = null;
    state.hasseMode = false;
    App.renderAll();
    App.showToast('Todas as arestas foram removidas.', 'warning');
  }

  function arrangeCircularLayout() {
    if (state.nodes.length === 0) return;
    App.pushHistory();
    const cx = App.SVG_W / 2, cy = App.SVG_H / 2;
    const rx = Math.min(310, 140 + state.nodes.length * 24);
    const ry = Math.min(175, 105 + state.nodes.length * 14);
    state.nodes.forEach((node, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / state.nodes.length;
      node.x = Math.round(cx + rx * Math.cos(ang));
      node.y = Math.round(cy + ry * Math.sin(ang));
    });
    App.renderAll();
    App.showToast('Layout reorganizado em anel simétrico.', 'info');
  }

  function exportJsonModel() {
    const a = App.analyzeRelation(state.nodes, state.edges);
    const payload = {
      projeto: 'SCADA-Core Automática — Visão-AGV (ECAA08 UNIFEI)',
      modulo: 'Etapa 04 — Relações Binárias',
      cenario: state.title,
      vertices: state.nodes,
      arestas: state.edges,
      propriedades: {
        reflexiva: a.reflexive, irreflexiva: a.irreflexive,
        simetrica: a.symmetric, antissimetrica: a.antisymmetric,
        assimetrica: a.asymmetric, transitiva: a.transitive,
        ordem_parcial: a.isPartialOrder, ordem_total: a.isTotalOrder, equivalencia: a.isEquivalence
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url;
    el.download = `relacao-visao-agv-${state.presetKey}.json`;
    el.click();
    URL.revokeObjectURL(url);
    App.showToast('Modelo JSON da relação exportado com sucesso!', 'success');
  }

  function initSimulator() {
    if (!document.getElementById('rel-graph-svg')) return;
    App.setupGlobalCanvasListeners();

    document.querySelectorAll('.rel-preset-btn').forEach(btn => btn.addEventListener('click', () => loadPreset(btn.dataset.preset)));
    document.querySelectorAll('.rel-mode-btn').forEach(btn => btn.addEventListener('click', () => { state.mode = btn.dataset.mode; state.connectOriginId = null; App.renderAll(); }));

    document.getElementById('btn-add-node')?.addEventListener('click', () => {
      const tag = document.getElementById('inp-node-tag'), lbl = document.getElementById('inp-node-label'), cat = document.getElementById('inp-node-cat');
      if (App.addNode(tag?.value, lbl?.value, cat?.value || 'station')) { if (tag) tag.value = ''; if (lbl) lbl.value = ''; }
    });
    document.getElementById('btn-add-edge')?.addEventListener('click', () => App.addOrToggleEdge(document.getElementById('inp-edge-from')?.value, document.getElementById('inp-edge-to')?.value, document.getElementById('inp-edge-label')?.value, document.getElementById('inp-edge-type')?.value || 'corredor', true));
    document.getElementById('btn-add-bidir')?.addEventListener('click', () => addBidirectionalEdge(document.getElementById('inp-edge-from')?.value, document.getElementById('inp-edge-to')?.value, document.getElementById('inp-edge-label')?.value, document.getElementById('inp-edge-type')?.value || 'corredor'));
    document.getElementById('btn-add-loop')?.addEventListener('click', () => { const f = document.getElementById('inp-edge-from')?.value; if (f) App.addOrToggleEdge(f, f, 'Auto-laço', 'permanencia', true); });

    document.getElementById('btn-closure-ref')?.addEventListener('click', App.applyReflexiveClosure);
    document.getElementById('btn-closure-sym')?.addEventListener('click', App.applySymmetricClosure);
    document.getElementById('btn-closure-trans')?.addEventListener('click', App.applyTransitiveClosure);
    document.getElementById('btn-rel-undo')?.addEventListener('click', undoAction);
    document.getElementById('btn-rel-clear-edges')?.addEventListener('click', clearEdgesOnly);
    document.getElementById('btn-rel-layout')?.addEventListener('click', arrangeCircularLayout);
    document.getElementById('btn-rel-export')?.addEventListener('click', exportJsonModel);

    document.getElementById('btn-toggle-hasse')?.addEventListener('click', () => {
      if (!App.analyzeRelation(state.nodes, state.edges).isPartialOrder) { App.showToast('Diagrama de Hasse disponível apenas para Ordem Parcial (POSET).', 'warning'); return; }
      state.hasseMode = !state.hasseMode;
      App.renderAll();
    });
    document.getElementById('chk-show-labels')?.addEventListener('change', (e) => { state.showLabels = e.target.checked; App.renderGraph(App.analyzeRelation(state.nodes, state.edges)); });

    document.querySelectorAll('.rel-detail-tab-btn').forEach(btn => btn.addEventListener('click', () => {
      state.activeDetailTab = btn.dataset.tab;
      document.querySelectorAll('.rel-detail-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === state.activeDetailTab));
      document.querySelectorAll('.rel-detail-pane').forEach(p => p.classList.toggle('active', p.id === `rel-tab-${state.activeDetailTab}`));
    }));

    loadPreset('malha-agv');
  }

  document.addEventListener('DOMContentLoaded', initSimulator);
})(window);
