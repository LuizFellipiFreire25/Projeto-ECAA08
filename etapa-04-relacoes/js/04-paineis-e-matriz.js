/* ============================================================================
   SCADA-Core Automática — Visão-AGV | ECAA08 (UNIFEI)
   Módulo 4 — Painéis de Diagnóstico em Tempo Real, Matriz Booleana & Quiz AGV
   Responsável (Parte 4): Vinicius Resende
   - Classificação ao vivo: Ordem Parcial (POSET/Hasse), Ordem Total e Equivalência
   - Cartões das 4 propriedades com contraexemplos e correção em 1 clique
   - Inspetor contextual, Matriz Booleana M_R clicável, Pares R, Warshall e Quiz
   ============================================================================ */

(function (global) {
  'use strict';

  const App = (global.RelacoesAGV = global.RelacoesAGV || {});

  function renderPropertiesPanel(analysis) {
    const state = App.state;
    const clsBox = document.getElementById('rel-classification-banner');
    const propList = document.getElementById('rel-properties-list');
    const extraBadges = document.getElementById('rel-extra-props');
    if (!clsBox || !propList) return;

    const badges = [];
    if (analysis.isTotalOrder) {
      badges.push({
        icon: '🏆', title: 'ORDEM TOTAL (Cadeia Linear)',
        detail: `Cadeia completa: ${analysis.totalOrderChain.join(' ⪯ ')}`,
        color: '#38bdf8', bg: 'rgba(2, 132, 199, 0.2)', border: '#0ea5e9'
      });
    } else if (analysis.isPartialOrder) {
      const inc = analysis.incomparablePairs[0];
      badges.push({
        icon: '📐', title: 'ORDEM PARCIAL (POSET — Não-Total)',
        detail: `Minimais: {${analysis.minimalElements.join(', ')}} • Maximais: {${analysis.maximalElements.join(', ')}}` +
                (inc ? ` • Par incomparável: (${inc[0]}, ${inc[1]})` : ''),
        color: '#34d399', bg: 'rgba(16, 185, 129, 0.18)', border: '#10b981'
      });
    }
    if (analysis.isEquivalence) {
      const clsStr = analysis.equivalenceClasses.map(c => `{${c.join(', ')}}`).join(' ∪ ');
      badges.push({
        icon: '🧩', title: `RELAÇÃO DE EQUIVALÊNCIA (${analysis.equivalenceClasses.length} Classe${analysis.equivalenceClasses.length > 1 ? 's' : ''})`,
        detail: `Partição do galpão: ${clsStr}`,
        color: '#c084fc', bg: 'rgba(168, 85, 247, 0.18)', border: '#a855f7'
      });
    }
    if (badges.length === 0) {
      badges.push({
        icon: '🔎', title: analysis.n === 0 ? 'PLANTA VAZIA' : 'RELAÇÃO GERAL (Sem Ordem Parcial/Total)',
        detail: analysis.n === 0
          ? 'Adicione vértices do processo AGV para iniciar a verificação.'
          : 'Não satisfaz simultaneamente Reflexiva + Antissimétrica + Transitiva. Clique nas propriedades abaixo para ver os contraexemplos no grafo.',
        color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.14)', border: '#f59e0b'
      });
    }

    clsBox.innerHTML = badges.map(b => `
      <div style="background:${b.bg}; border:1px solid ${b.border}; border-radius:10px; padding:0.75rem 0.9rem; margin-bottom:0.5rem;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
          <strong style="color:${b.color}; font-size:0.88rem; font-family:var(--font-mono);">${b.icon} ${App.escapeHtml(b.title)}</strong>
          ${analysis.isPartialOrder && !analysis.isTotalOrder ? `<button type="button" class="rel-mini-btn" data-hl="total" style="font-size:0.72rem; padding:0.2rem 0.5rem;">👁️ Ver par incomparável</button>` : ''}
        </div>
        <div style="font-size:0.79rem; color:#e2e8f0; margin-top:0.25rem; font-family:var(--font-mono);">${App.escapeHtml(b.detail)}</div>
      </div>
    `).join('');

    const btnHasse = document.getElementById('btn-toggle-hasse');
    if (btnHasse) {
      btnHasse.disabled = !analysis.isPartialOrder;
      btnHasse.style.opacity = analysis.isPartialOrder ? '1' : '0.45';
      btnHasse.classList.toggle('active', state.hasseMode);
      btnHasse.textContent = state.hasseMode ? '📐 Modo Hasse: ATIVO' : '📐 Vista Diagrama de Hasse';
    }

    const coreProps = [
      {
        id: 'reflexive', name: 'Reflexiva', formula: '∀x ∈ A, (x, x) ∈ R', ok: analysis.reflexive,
        msg: analysis.reflexive ? `Todos os ${analysis.n} vértices possuem auto-laço (x, x).` : `Faltam ${analysis.missingLoops.length} auto-laço(s). Ex.: (${analysis.missingLoops[0]}, ${analysis.missingLoops[0]}).`,
        fixFn: 'reflexive', fixLabel: '+ Completar Laços'
      },
      {
        id: 'symmetric', name: 'Simétrica', formula: '(x, y) ∈ R ⇒ (y, x) ∈ R', ok: analysis.symmetric,
        msg: analysis.symmetric ? 'Toda conexão x → y possui retorno y → x.' : `Existe ${analysis.missingSym[0].witnessFrom} → ${analysis.missingSym[0].witnessTo}, mas falta (${analysis.missingSym[0].from} → ${analysis.missingSym[0].to}).`,
        fixFn: 'symmetric', fixLabel: '+ Fecho Simétrico'
      },
      {
        id: 'antisymmetric', name: 'Antissimétrica', formula: '(x, y) ∧ (y, x) ⇒ x = y', ok: analysis.antisymmetric,
        msg: analysis.antisymmetric ? 'Não existem setas mútuas entre vértices distintos (laços são permitidos).' : `Violação: setas opostas entre ${analysis.antiViolations[0].u} ↔ ${analysis.antiViolations[0].v} (${analysis.antiViolations.length} par(es)).`,
        fixFn: null
      },
      {
        id: 'transitive', name: 'Transitiva', formula: '(x, y) ∧ (y, z) ⇒ (x, z) ∈ R', ok: analysis.transitive,
        msg: analysis.transitive ? 'Todo caminho de 2 passos x → y → z possui atalho direto x → z.' : `Existe ${analysis.missingTrans[0].from} → ${analysis.missingTrans[0].via} → ${analysis.missingTrans[0].to}, mas falta (${analysis.missingTrans[0].from} → ${analysis.missingTrans[0].to}).`,
        fixFn: 'transitive', fixLabel: '+ Fecho Warshall'
      }
    ];

    propList.innerHTML = coreProps.map(p => {
      const isHL = state.highlightProp === p.id;
      const borderCol = p.ok ? '#10b981' : (isHL ? '#f59e0b' : '#f43f5e');
      const bgCol = p.ok ? 'rgba(6, 78, 59, 0.28)' : (isHL ? 'rgba(120, 53, 15, 0.45)' : 'rgba(76, 5, 25, 0.28)');
      const pill = p.ok
        ? '<span style="background:#059669; color:#fff; padding:0.12rem 0.5rem; border-radius:999px; font-size:0.7rem; font-weight:800;">✓ SIM</span>'
        : '<span style="background:#e11d48; color:#fff; padding:0.12rem 0.5rem; border-radius:999px; font-size:0.7rem; font-weight:800;">✗ NÃO</span>';
      return `
        <div class="rel-prop-card" data-prop="${p.id}" style="background:${bgCol}; border:1px solid ${borderCol}; border-radius:10px; padding:0.65rem 0.85rem; cursor:pointer;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
            <div>
              <strong style="color:#f8fafc; font-size:0.88rem;">${p.name}</strong>
              <span style="margin-left:0.45rem; font-family:var(--font-mono); font-size:0.72rem; color:#94a3b8;">${p.formula}</span>
            </div>
            ${pill}
          </div>
          <div style="font-size:0.78rem; color:#cbd5e1; margin-top:0.3rem; line-height:1.35;">${App.escapeHtml(p.msg)}</div>
          ${!p.ok ? `
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:0.4rem; gap:0.4rem; flex-wrap:wrap;">
              <span style="font-size:0.7rem; color:#fbbf24; font-family:var(--font-mono);">${isHL ? '🔦 Contraexemplo destacado no grafo' : '👆 Clique para destacar no grafo'}</span>
              ${p.fixFn ? `<button type="button" class="rel-fix-btn" data-fix="${p.fixFn}">${p.fixLabel}</button>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    if (extraBadges) {
      const chip = (lbl, val) => `
        <span style="display:inline-flex; align-items:center; gap:0.3rem; padding:0.25rem 0.6rem; border-radius:7px; font-family:var(--font-mono); font-size:0.72rem; font-weight:700;
          background:${val ? 'rgba(16,185,129,0.16)' : 'rgba(51,65,85,0.45)'}; border:1px solid ${val ? '#10b981' : '#334155'}; color:${val ? '#6ee7b7' : '#94a3b8'};">
          ${val ? '✓' : '✗'} ${lbl}
        </span>`;
      extraBadges.innerHTML =
        chip('Ordem Parcial', analysis.isPartialOrder) +
        chip('Ordem Total', analysis.isTotalOrder) +
        chip('Equivalência', analysis.isEquivalence) +
        chip('Irreflexiva', analysis.irreflexive) +
        chip('Assimétrica', analysis.asymmetric);
    }

    propList.querySelectorAll('.rel-prop-card').forEach(card => {
      card.addEventListener('click', (evt) => {
        if (evt.target.closest('.rel-fix-btn')) return;
        state.highlightProp = (state.highlightProp === card.dataset.prop) ? null : card.dataset.prop;
        App.renderGraph(analysis);
        renderPropertiesPanel(analysis);
      });
    });
    propList.querySelectorAll('.rel-fix-btn').forEach(btn => {
      btn.addEventListener('click', (evt) => {
        evt.stopPropagation();
        if (btn.dataset.fix === 'reflexive') App.applyReflexiveClosure();
        else if (btn.dataset.fix === 'symmetric') App.applySymmetricClosure();
        else if (btn.dataset.fix === 'transitive') App.applyTransitiveClosure();
      });
    });
    clsBox.querySelectorAll('[data-hl="total"]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.highlightProp = (state.highlightProp === 'total') ? null : 'total';
        App.renderGraph(analysis);
      });
    });
  }

  App.renderInspector = function () {
    const state = App.state;
    const box = document.getElementById('rel-inspector-bar');
    if (!box) return;
    const targetNodeId = state.hoveredNodeId || state.selectedNodeId || state.connectOriginId;
    const targetEdgeKey = state.hoveredEdgeKey || state.selectedEdgeKey;

    if (targetNodeId) {
      const node = state.nodes.find(n => n.id === targetNodeId);
      if (node) {
        const cat = App.NODE_CATEGORIES[node.cat] || App.NODE_CATEGORIES.station;
        const outCount = state.edges.filter(e => e.from === node.id).length;
        const inCount = state.edges.filter(e => e.to === node.id).length;
        const hasLoop = state.edges.some(e => e.from === node.id && e.to === node.id);
        box.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem;">
            <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
              <span style="padding:0.2rem 0.6rem; border-radius:6px; background:${cat.bg}; border:1px solid ${cat.stroke}; color:#fff; font-family:var(--font-mono); font-weight:800; font-size:0.8rem;">${cat.icon} ${App.escapeHtml(node.id)}</span>
              <strong style="color:#f8fafc; font-size:0.84rem;">${App.escapeHtml(node.label)}</strong>
              <span style="font-size:0.76rem; color:#94a3b8; font-family:var(--font-mono);">
                Saída: <strong style="color:#34d399;">${outCount}</strong> • Entrada: <strong style="color:#fbbf24;">${inCount}</strong> • Auto-laço: <strong style="color:${hasLoop ? '#34d399' : '#fb7185'};">${hasLoop ? 'SIM' : 'NÃO'}</strong>
              </span>
            </div>
            <div style="display:flex; gap:0.4rem;">
              <button type="button" class="rel-mini-btn" id="insp-toggle-loop">${hasLoop ? '✂️ Remover Auto-laço' : '↺ Adicionar Auto-laço'}</button>
              <button type="button" class="rel-mini-btn rel-mini-danger" id="insp-del-node">🗑️ Remover Vértice</button>
            </div>
          </div>`;
        document.getElementById('insp-toggle-loop')?.addEventListener('click', () => App.addOrToggleEdge(node.id, node.id, 'Auto-laço', 'permanencia', false));
        document.getElementById('insp-del-node')?.addEventListener('click', () => App.removeNode(node.id));
        return;
      }
    }

    if (targetEdgeKey) {
      const [from, to] = targetEdgeKey.split('→');
      const e = state.edges.find(ed => ed.from === from && ed.to === to);
      if (e) {
        const hasRev = from !== to && state.edges.some(ed => ed.from === to && ed.to === from);
        box.innerHTML = `
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem;">
            <div style="font-size:0.82rem; font-family:var(--font-mono); color:#e2e8f0;">
              Aresta: <strong style="color:#fde047;">(${App.escapeHtml(from)} → ${App.escapeHtml(to)})</strong> • ${from === to ? 'Auto-laço Reflexivo' : (hasRev ? 'Bidirecional' : 'Unidirecional')}
            </div>
            <div style="display:flex; gap:0.4rem;">
              ${(from !== to && !hasRev) ? `<button type="button" class="rel-mini-btn" id="insp-add-rev">⇄ Tornar Bidirecional</button>` : ''}
              <button type="button" class="rel-mini-btn rel-mini-danger" id="insp-del-edge">🗑️ Remover Aresta</button>
            </div>
          </div>`;
        document.getElementById('insp-add-rev')?.addEventListener('click', () => App.addOrToggleEdge(to, from, e.label, e.type, true));
        document.getElementById('insp-del-edge')?.addEventListener('click', () => App.removeEdge(from, to));
        return;
      }
    }

    const hint = state.mode === 'add-node'
      ? '➕ Modo ADICIONAR VÉRTICE: clique em qualquer espaço livre da planta para posicionar uma nova estação/estado.'
      : state.mode === 'delete'
        ? '🗑️ Modo REMOVER: clique em qualquer vértice ou seta direcionada para excluí-la.'
        : '🔗 Modo CONECTAR / MOVER: arraste os vértices para organizar o layout; clique em Origem → Destino para conectar (ou clique 2x no mesmo nó para auto-laço).';
    box.innerHTML = `<div style="font-size:0.8rem; color:#94a3b8;">${hint}</div>`;
  };

  function renderDetailTabs(analysis) {
    const state = App.state;
    const selFrom = document.getElementById('inp-edge-from');
    const selTo = document.getElementById('inp-edge-to');
    if (selFrom && selTo) {
      const prevF = selFrom.value, prevT = selTo.value;
      const opts = state.nodes.map(n => `<option value="${App.escapeHtml(n.id)}">${App.escapeHtml(n.id)} — ${App.escapeHtml(n.label)}</option>`).join('');
      selFrom.innerHTML = opts || '<option value="">(sem vértices)</option>';
      selTo.innerHTML = opts || '<option value="">(sem vértices)</option>';
      if (state.nodes.some(n => n.id === prevF)) selFrom.value = prevF;
      if (state.nodes.some(n => n.id === prevT)) selTo.value = prevT;
      else if (state.nodes.length > 1) selTo.value = state.nodes[1].id;
    }

    const ids = state.nodes.map(n => n.id);
    const matBox = document.getElementById('rel-tab-matrix');
    if (matBox) {
      if (ids.length === 0) {
        matBox.innerHTML = '<p style="color:#94a3b8; font-size:0.85rem;">Adicione vértices para exibir a Matriz M<sub>R</sub>.</p>';
      } else {
        let html = `<p style="font-size:0.8rem; color:#94a3b8; margin-bottom:0.75rem;">Clique em qualquer célula <code>(i, j)</code> para alternar <code>(v<sub>i</sub>, v<sub>j</sub>) ∈ R</code> em tempo real. A diagonal principal controla a reflexividade.</p><div style="overflow-x:auto;"><table class="rel-matrix-table"><thead><tr><th>M<sub>R</sub></th>`;
        ids.forEach(id => { html += `<th>${App.escapeHtml(id)}</th>`; });
        html += '</tr></thead><tbody>';
        ids.forEach((u, i) => {
          html += `<tr><th>${App.escapeHtml(u)}</th>`;
          ids.forEach((v, j) => {
            const val = analysis.adj[i][j];
            html += `<td><button type="button" class="rel-mat-cell ${val ? 'on' : 'off'} ${i === j ? 'diag' : ''}" data-u="${App.escapeHtml(u)}" data-v="${App.escapeHtml(v)}">${val}</button></td>`;
          });
          html += '</tr>';
        });
        html += '</tbody></table></div>';
        matBox.innerHTML = html;
        matBox.querySelectorAll('.rel-mat-cell').forEach(btn => {
          btn.addEventListener('click', () => App.addOrToggleEdge(btn.dataset.u, btn.dataset.v, btn.dataset.u === btn.dataset.v ? 'Auto-laço' : 'Manual', 'corredor', false));
        });
      }
    }

    const pairsBox = document.getElementById('rel-tab-pairs');
    if (pairsBox) {
      const sortedEdges = [...state.edges].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
      const chips = sortedEdges.map(e => `<span class="rel-pair-chip" data-from="${App.escapeHtml(e.from)}" data-to="${App.escapeHtml(e.to)}">(${App.escapeHtml(e.from)}, ${App.escapeHtml(e.to)}) <button type="button" class="rel-pair-del">×</button></span>`).join('');
      pairsBox.innerHTML = `
        <div style="font-family:var(--font-mono); font-size:0.82rem; color:#38bdf8; margin-bottom:0.5rem;"><strong>Domínio A =</strong> { ${App.escapeHtml(ids.join(', ')) || '∅'} } (|A| = ${analysis.n})</div>
        <div style="font-family:var(--font-mono); font-size:0.8rem; color:#94a3b8; margin-bottom:0.75rem;"><strong>Semântica:</strong> ${App.escapeHtml(state.relationMeaning)}</div>
        <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">${chips || '<span style="color:#64748b;">R = ∅</span>'}</div>`;
      pairsBox.querySelectorAll('.rel-pair-del').forEach(btn => {
        btn.addEventListener('click', (evt) => {
          const chip = evt.target.closest('.rel-pair-chip');
          App.removeEdge(chip.dataset.from, chip.dataset.to);
        });
      });
    }

    const warBox = document.getElementById('rel-tab-warshall');
    if (warBox && ids.length > 0) {
      let html = `<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem; margin-bottom:0.75rem;">
        <p style="font-size:0.8rem; color:#94a3b8; margin:0;"><strong>Warshall O(|V|³):</strong> alcançabilidade direta (verde) e indireta em M<sub>R</sub><sup>+</sup> (âmbar: +${analysis.warshallNewPairs.length} pares).</p>
        ${analysis.warshallNewPairs.length > 0 ? `<button type="button" class="rel-fix-btn" id="btn-apply-warshall-tab">+ Aplicar Fecho Transitivo em R</button>` : '<span style="color:#34d399; font-family:var(--font-mono); font-size:0.78rem; font-weight:700;">✓ R já é Transitiva!</span>'}
      </div><div style="overflow-x:auto;"><table class="rel-matrix-table"><thead><tr><th>M<sub>R</sub><sup>+</sup></th>`;
      ids.forEach(id => { html += `<th>${App.escapeHtml(id)}</th>`; });
      html += '</tr></thead><tbody>';
      ids.forEach((u, i) => {
        html += `<tr><th>${App.escapeHtml(u)}</th>`;
        ids.forEach((v, j) => {
          const cls = analysis.adj[i][j] ? 'on' : (analysis.warshall[i][j] ? 'warshall-new' : 'off');
          html += `<td><span class="rel-mat-cell ${cls}" style="cursor:default;">${analysis.warshall[i][j]}</span></td>`;
        });
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      warBox.innerHTML = html;
      document.getElementById('btn-apply-warshall-tab')?.addEventListener('click', App.applyTransitiveClosure);
    }

    renderQuizTab();
  }

  function renderQuizTab() {
    const state = App.state;
    const qBox = document.getElementById('rel-tab-quiz');
    if (!qBox) return;
    const q = App.AGV_QUIZ_BANK[state.quiz.index];
    const ans = App.analyzeRelation(q.nodes.map(id => ({ id })), q.edges.map(([from, to]) => ({ from, to })));
    const props = [
      { id: 'reflexive', label: 'Reflexiva', val: ans.reflexive },
      { id: 'symmetric', label: 'Simétrica', val: ans.symmetric },
      { id: 'antisymmetric', label: 'Antissimétrica', val: ans.antisymmetric },
      { id: 'transitive', label: 'Transitiva', val: ans.transitive }
    ];
    const correctCls = ans.isTotalOrder ? 'total' : (ans.isPartialOrder ? 'partial' : (ans.isEquivalence ? 'equiv' : 'none'));

    qBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.55rem;">
        <strong style="color:#38bdf8; font-size:0.9rem;">${App.escapeHtml(q.title)} (${state.quiz.index + 1}/${App.AGV_QUIZ_BANK.length})</strong>
        <span style="font-family:var(--font-mono); font-size:0.8rem; color:#fbbf24; font-weight:700;">Acertos: ${state.quiz.score}</span>
      </div>
      <p style="font-size:0.82rem; color:#e2e8f0; margin-bottom:0.35rem;">${App.escapeHtml(q.desc)}</p>
      <p style="font-size:0.76rem; color:#94a3b8; font-family:var(--font-mono); margin-bottom:0.7rem;">💡 ${App.escapeHtml(q.tip)}</p>
      <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.65rem;">
        ${props.map(p => `<button type="button" class="rel-mini-btn quiz-prop-btn ${state.quiz.selectedProps.has(p.id) ? 'active' : ''}" data-qp="${p.id}" ${state.quiz.answered ? 'disabled' : ''}>${state.quiz.selectedProps.has(p.id) ? '☑' : '☐'} ${p.label}</button>`).join('')}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.75rem;">
        ${[{ k:'total', l:'Ordem Total' }, { k:'partial', l:'Ordem Parcial (Não-Total)' }, { k:'equiv', l:'Equivalência' }, { k:'none', l:'Nenhuma' }]
          .map(o => `<button type="button" class="rel-mini-btn quiz-cls-btn ${state.quiz.selectedClass === o.k ? 'active' : ''}" data-qc="${o.k}" ${state.quiz.answered ? 'disabled' : ''}>${o.l}</button>`).join('')}
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        ${!state.quiz.answered
          ? `<button type="button" class="rel-fix-btn" id="quiz-btn-check" style="padding:0.45rem 0.9rem;">✓ Verificar</button><button type="button" class="rel-mini-btn" id="quiz-btn-load">📥 Carregar no Simulador</button>`
          : `<button type="button" class="rel-fix-btn" id="quiz-btn-next" style="padding:0.45rem 0.9rem;">Próximo Desafio →</button>`}
      </div>
      <div id="quiz-feedback" style="margin-top:0.6rem; font-size:0.8rem;"></div>`;

    qBox.querySelectorAll('.quiz-prop-btn').forEach(btn => btn.addEventListener('click', () => {
      if (state.quiz.selectedProps.has(btn.dataset.qp)) state.quiz.selectedProps.delete(btn.dataset.qp);
      else state.quiz.selectedProps.add(btn.dataset.qp);
      renderQuizTab();
    }));
    qBox.querySelectorAll('.quiz-cls-btn').forEach(btn => btn.addEventListener('click', () => { state.quiz.selectedClass = btn.dataset.qc; renderQuizTab(); }));
    document.getElementById('quiz-btn-load')?.addEventListener('click', () => {
      App.pushHistory();
      state.title = q.title; state.subtitle = q.desc; state.relationMeaning = 'Cenário do Minidesafio AGV';
      const cx = App.SVG_W / 2, cy = App.SVG_H / 2;
      state.nodes = q.nodes.map((id, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / q.nodes.length;
        return { id, label: id, cat: 'station', x: Math.round(cx + 210 * Math.cos(a)), y: Math.round(cy + 140 * Math.sin(a)) };
      });
      state.edges = q.edges.map(([from, to]) => ({ from, to, label: from === to ? '↺' : 'R', type: from === to ? 'permanencia' : 'corredor' }));
      App.renderAll();
    });
    document.getElementById('quiz-btn-check')?.addEventListener('click', () => {
      if (!state.quiz.selectedClass) { App.showToast('Selecione a classificação estrutural.', 'warning'); return; }
      const ok = props.every(p => state.quiz.selectedProps.has(p.id) === p.val) && state.quiz.selectedClass === correctCls;
      state.quiz.answered = true;
      if (ok) state.quiz.score++;
      renderQuizTab();
      const fb = document.getElementById('quiz-feedback');
      const exp = props.filter(p => p.val).map(p => p.label).join(', ') || 'Nenhuma';
      if (fb) fb.innerHTML = ok
        ? `<div style="padding:0.55rem; border-radius:8px; background:rgba(6,78,59,0.5); border:1px solid #10b981; color:#a7f3d0;"><strong>✓ Exato!</strong> Propriedades: ${exp}.</div>`
        : `<div style="padding:0.55rem; border-radius:8px; background:rgba(76,5,25,0.5); border:1px solid #f43f5e; color:#fecdd3;"><strong>✗ Gabarito:</strong> ${exp} | Classificação: <strong>${correctCls.toUpperCase()}</strong>.</div>`;
    });
    document.getElementById('quiz-btn-next')?.addEventListener('click', () => {
      state.quiz.index = (state.quiz.index + 1) % App.AGV_QUIZ_BANK.length;
      state.quiz.answered = false; state.quiz.selectedProps = new Set(); state.quiz.selectedClass = null;
      renderQuizTab();
    });
  }

  App.renderAll = function () {
    const state = App.state;
    const analysis = App.analyzeRelation(state.nodes, state.edges);
    const tEl = document.getElementById('rel-scenario-title');
    const sEl = document.getElementById('rel-scenario-subtitle');
    if (tEl) tEl.textContent = state.title;
    if (sEl) sEl.textContent = state.subtitle;
    document.querySelectorAll('.rel-mode-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === state.mode));

    App.renderGraph(analysis);
    renderPropertiesPanel(analysis);
    App.renderInspector(analysis);
    renderDetailTabs(analysis);
    App.updateUndoButton();
  };
})(window);
