/* ============================================================================
   SCADA-Core Automática — Visão-AGV | ECAA08 (UNIFEI)
   Módulo 4 — Parte 3/4: Motor Gráfico SVG Interativo, Curvas & Drag-and-Drop
   Responsável: Vinicius Kody Murakami
   - Cálculo geométrico de arestas direcionadas, curvas Bézier bidirecionais e
     auto-laços orientados radialmente para fora do centroide
   - Sobreposição visual de contraexemplos (tracejado âmbar e violações em rosa)
   - Destaque de entrada/saída no hover, clique para conectar e arraste livre
   ============================================================================ */

(function (global) {
  'use strict';

  const App = (global.RelacoesAGV = global.RelacoesAGV || {});

  function getCentroid(nodes) {
    if (nodes.length === 0) return { x: App.SVG_W / 2, y: App.SVG_H / 2 };
    const sx = nodes.reduce((acc, n) => acc + n.x, 0);
    const sy = nodes.reduce((acc, n) => acc + n.y, 0);
    return { x: sx / nodes.length, y: sy / nodes.length };
  }

  function computeSelfLoopPath(node, centroid) {
    const R = App.NODE_R;
    let dx = node.x - centroid.x;
    let dy = node.y - centroid.y;
    const len = Math.hypot(dx, dy);
    if (len < 12) { dx = 0; dy = -1; }
    else { dx /= len; dy /= len; }

    const baseAngle = Math.atan2(dy, dx);
    const spread = 0.42;
    const startX = node.x + Math.cos(baseAngle - spread) * R;
    const startY = node.y + Math.sin(baseAngle - spread) * R;
    const endX = node.x + Math.cos(baseAngle + spread) * (R + 3);
    const endY = node.y + Math.sin(baseAngle + spread) * (R + 3);

    const loopDist = 66;
    const c1x = node.x + Math.cos(baseAngle - 0.85) * (R + loopDist);
    const c1y = node.y + Math.sin(baseAngle - 0.85) * (R + loopDist);
    const c2x = node.x + Math.cos(baseAngle + 0.85) * (R + loopDist);
    const c2y = node.y + Math.sin(baseAngle + 0.85) * (R + loopDist);

    return {
      d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`,
      labelX: node.x + Math.cos(baseAngle) * (R + 54),
      labelY: node.y + Math.sin(baseAngle) * (R + 54)
    };
  }

  function computeDirectedEdgePath(uNode, vNode, isBidirectional, curveExtra = 0) {
    const R = App.NODE_R;
    const dx = vNode.x - uNode.x;
    const dy = vNode.y - uNode.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist, uy = dy / dist;
    const nx = -uy, ny = ux;
    const curveOffset = (isBidirectional ? 32 : 0) + curveExtra;

    if (Math.abs(curveOffset) < 1) {
      const x1 = uNode.x + ux * R;
      const y1 = uNode.y + uy * R;
      const x2 = vNode.x - ux * (R + 5);
      const y2 = vNode.y - uy * (R + 5);
      return {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        labelX: (x1 + x2) / 2 + nx * 11,
        labelY: (y1 + y2) / 2 + ny * 11
      };
    }

    const midX = (uNode.x + vNode.x) / 2 + nx * curveOffset;
    const midY = (uNode.y + vNode.y) / 2 + ny * curveOffset;

    const t1x = midX - uNode.x, t1y = midY - uNode.y;
    const t1Len = Math.hypot(t1x, t1y) || 1;
    const x1 = uNode.x + (t1x / t1Len) * R;
    const y1 = uNode.y + (t1y / t1Len) * R;

    const t2x = vNode.x - midX, t2y = vNode.y - midY;
    const t2Len = Math.hypot(t2x, t2y) || 1;
    const x2 = vNode.x - (t2x / t2Len) * (R + 5);
    const y2 = vNode.y - (t2y / t2Len) * (R + 5);

    const bx = 0.25 * x1 + 0.5 * midX + 0.25 * x2;
    const by = 0.25 * y1 + 0.5 * midY + 0.25 * y2;

    return {
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      labelX: bx + nx * 8,
      labelY: by + ny * 8
    };
  }

  App.svgPointFromEvent = function (svg, evt) {
    const pt = svg.createSVGPoint();
    const touch = evt.touches ? evt.touches[0] : evt;
    pt.x = touch.clientX;
    pt.y = touch.clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 440, y: 245 };
  };

  App.renderGraph = function (analysis) {
    const svg = document.getElementById('rel-graph-svg');
    const state = App.state;
    if (!svg || !state) return;

    const nodeMap = new Map(state.nodes.map(n => [n.id, n]));
    const centroid = getCentroid(state.nodes);
    const edgeSet = new Set(state.edges.map(e => App.edgeKey(e.from, e.to)));

    if (state.hasseMode && !analysis.isPartialOrder) {
      state.hasseMode = false;
    }

    const missingOverlay = [];
    const violatingEdgeKeys = new Set();

    if (state.showCounterexamples && state.highlightProp) {
      if (state.highlightProp === 'reflexive' && !analysis.reflexive) {
        analysis.missingLoops.forEach(id => missingOverlay.push({ from: id, to: id, tag: 'Falta laço' }));
      } else if (state.highlightProp === 'irreflexive' && !analysis.irreflexive) {
        analysis.existingLoops.forEach(id => violatingEdgeKeys.add(App.edgeKey(id, id)));
      } else if (state.highlightProp === 'symmetric' && !analysis.symmetric) {
        analysis.missingSym.slice(0, 6).forEach(m => missingOverlay.push({ from: m.from, to: m.to, tag: 'Falta volta' }));
      } else if (state.highlightProp === 'antisymmetric' && !analysis.antisymmetric) {
        analysis.antiViolations.forEach(p => {
          violatingEdgeKeys.add(App.edgeKey(p.u, p.v));
          violatingEdgeKeys.add(App.edgeKey(p.v, p.u));
        });
      } else if (state.highlightProp === 'transitive' && !analysis.transitive) {
        analysis.missingTrans.slice(0, 5).forEach(m => missingOverlay.push({ from: m.from, to: m.to, tag: `via ${m.via}` }));
      } else if (state.highlightProp === 'total' && analysis.isPartialOrder && !analysis.isTotalOrder) {
        const pair = analysis.incomparablePairs[0];
        if (pair) missingOverlay.push({ from: pair[0], to: pair[1], tag: 'Incomparáveis' });
      }
    }

    const parts = [];
    parts.push(`
      <defs>
        <pattern id="rel-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(56, 189, 248, 0.08)" stroke-width="1"/>
        </pattern>
        <marker id="arr-default" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#38bdf8"/>
        </marker>
        <marker id="arr-bidir" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#c084fc"/>
        </marker>
        <marker id="arr-loop" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#34d399"/>
        </marker>
        <marker id="arr-out" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8.5" markerHeight="8.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#10b981"/>
        </marker>
        <marker id="arr-in" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8.5" markerHeight="8.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#fbbf24"/>
        </marker>
        <marker id="arr-selected" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#fde047"/>
        </marker>
        <marker id="arr-missing" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#f59e0b"/>
        </marker>
        <marker id="arr-violation" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
          <path d="M 0 1.5 L 11 6 L 0 10.5 L 2.5 6 z" fill="#fb7185"/>
        </marker>
        <filter id="rel-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect width="${App.SVG_W}" height="${App.SVG_H}" fill="#050c18"/>
      <rect width="${App.SVG_W}" height="${App.SVG_H}" fill="url(#rel-grid)"/>
      <text x="16" y="24" fill="rgba(148,163,184,0.45)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">
        VISÃO-AGV • DIGRAFO DE RELAÇÕES R ⊆ A × A ${state.hasseMode ? ' [MODO DIAGRAMA DE HASSE — COBERTURA]' : ''}
      </text>
      <text x="${App.SVG_W - 16}" y="24" text-anchor="end" fill="rgba(56,189,248,0.65)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">
        |A| = ${analysis.n} vértices • |R| = ${analysis.edgeCount} arestas
      </text>
    `);

    const focusNodeId = state.hoveredNodeId || state.connectOriginId || state.selectedNodeId;

    for (const e of state.edges) {
      const u = nodeMap.get(e.from);
      const v = nodeMap.get(e.to);
      if (!u || !v) continue;

      const k = App.edgeKey(e.from, e.to);
      const isLoop = e.from === e.to;
      const isBidir = !isLoop && edgeSet.has(App.edgeKey(e.to, e.from));

      if (state.hasseMode && analysis.isPartialOrder && !analysis.hasseEdgeKeys.has(k)) continue;

      const geom = isLoop ? computeSelfLoopPath(u, centroid) : computeDirectedEdgePath(u, v, isBidir);
      const isSelected = state.selectedEdgeKey === k;
      const isHovered = state.hoveredEdgeKey === k;
      const isViolation = violatingEdgeKeys.has(k);

      let stroke = isLoop ? '#34d399' : (isBidir ? '#c084fc' : '#38bdf8');
      let marker = isLoop ? 'url(#arr-loop)' : (isBidir ? 'url(#arr-bidir)' : 'url(#arr-default)');
      let strokeW = isLoop ? 2.2 : 2.3;
      let opacity = 0.88;

      if (focusNodeId && !isViolation) {
        if (e.from === focusNodeId && e.to === focusNodeId) { stroke = '#34d399'; marker = 'url(#arr-out)'; strokeW = 3.2; opacity = 1; }
        else if (e.from === focusNodeId) { stroke = '#10b981'; marker = 'url(#arr-out)'; strokeW = 3.2; opacity = 1; }
        else if (e.to === focusNodeId) { stroke = '#fbbf24'; marker = 'url(#arr-in)'; strokeW = 3.2; opacity = 1; }
        else { opacity = 0.22; }
      }
      if (isSelected || isHovered) { stroke = '#fde047'; marker = 'url(#arr-selected)'; strokeW = 3.6; opacity = 1; }
      if (isViolation) { stroke = '#fb7185'; marker = 'url(#arr-violation)'; strokeW = 3.8; opacity = 1; }

      const showThisLabel = state.showLabels && (
        isSelected || isHovered || isViolation ||
        (e.label && e.label !== 'trans.' && e.label !== '⪯') ||
        state.edges.length <= 14
      );

      parts.push(`
        <g class="rel-edge-group" data-edge="${App.escapeHtml(k)}" style="cursor:pointer;">
          <path d="${geom.d}" fill="none" stroke="transparent" stroke-width="14"/>
          <path d="${geom.d}" fill="none" stroke="${stroke}" stroke-width="${strokeW}"
                stroke-linecap="round" opacity="${opacity}" marker-end="${marker}"
                ${isViolation ? 'filter="url(#rel-glow)"' : ''}/>
          ${showThisLabel ? `
            <g opacity="${Math.min(1, opacity + 0.1)}" pointer-events="none">
              <rect x="${(geom.labelX - (e.label.length * 3.3 + 6)).toFixed(1)}"
                    y="${(geom.labelY - 9).toFixed(1)}"
                    width="${(e.label.length * 6.6 + 12).toFixed(1)}"
                    height="17" rx="5"
                    fill="rgba(5, 12, 24, 0.90)" stroke="${stroke}" stroke-width="0.9" stroke-opacity="0.65"/>
              <text x="${geom.labelX.toFixed(1)}" y="${(geom.labelY + 3).toFixed(1)}"
                    text-anchor="middle" fill="#e2e8f0"
                    font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">
                ${App.escapeHtml(e.label)}
              </text>
            </g>
          ` : ''}
        </g>
      `);
    }

    for (const m of missingOverlay) {
      const u = nodeMap.get(m.from), v = nodeMap.get(m.to);
      if (!u || !v) continue;
      const geom = m.from === m.to ? computeSelfLoopPath(u, centroid) : computeDirectedEdgePath(u, v, true, 16);
      parts.push(`
        <g pointer-events="none">
          <path d="${geom.d}" fill="none" stroke="#f59e0b" stroke-width="3"
                stroke-dasharray="7 5" marker-end="url(#arr-missing)" filter="url(#rel-glow)"/>
          <rect x="${(geom.labelX - 38).toFixed(1)}" y="${(geom.labelY - 10).toFixed(1)}"
                width="76" height="18" rx="5" fill="#451a03" stroke="#f59e0b" stroke-width="1.2"/>
          <text x="${geom.labelX.toFixed(1)}" y="${(geom.labelY + 3).toFixed(1)}"
                text-anchor="middle" fill="#fde68a" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">
            ${App.escapeHtml(m.tag)}
          </text>
        </g>
      `);
    }

    for (const node of state.nodes) {
      const cat = App.NODE_CATEGORIES[node.cat] || App.NODE_CATEGORIES.station;
      const hasLoop = edgeSet.has(App.edgeKey(node.id, node.id));
      const isOrigin = state.connectOriginId === node.id;
      const isSelected = state.selectedNodeId === node.id;
      const isHovered = state.hoveredNodeId === node.id;
      const isMissingLoop = state.highlightProp === 'reflexive' && !hasLoop;

      let ringStroke = cat.stroke, ringWidth = 2.5;
      if (isOrigin) { ringStroke = '#fde047'; ringWidth = 4; }
      else if (isSelected || isHovered) { ringStroke = '#ffffff'; ringWidth = 3.5; }
      else if (isMissingLoop) { ringStroke = '#f59e0b'; ringWidth = 3.8; }

      parts.push(`
        <g class="rel-node-group" data-node="${App.escapeHtml(node.id)}" transform="translate(${node.x}, ${node.y})"
           style="cursor:${state.mode === 'delete' ? 'not-allowed' : 'grab'};">
          ${(isOrigin || isSelected || isMissingLoop) ? `
            <circle r="${App.NODE_R + 7}" fill="none" stroke="${ringStroke}" stroke-width="2" stroke-dasharray="5 4" opacity="0.9"/>
          ` : ''}
          <circle r="${App.NODE_R}" fill="${cat.bg}" stroke="${ringStroke}" stroke-width="${ringWidth}"
                  ${(isOrigin || isHovered || isSelected) ? 'filter="url(#rel-glow)"' : ''}/>
          <text y="-7" text-anchor="middle" font-size="11">${cat.icon}</text>
          <text y="8" text-anchor="middle" fill="#f8fafc"
                font-family="JetBrains Mono, monospace" font-size="11.2" font-weight="800">
            ${App.escapeHtml(node.id)}
          </text>
          ${hasLoop ? `
            <circle cx="${App.NODE_R - 5}" cy="${-App.NODE_R + 5}" r="8.5" fill="#064e3b" stroke="#34d399" stroke-width="1.5"/>
            <text x="${App.NODE_R - 5}" y="${-App.NODE_R + 8.5}" text-anchor="middle" fill="#6ee7b7" font-size="10" font-weight="800">↺</text>
          ` : ''}
          <rect x="-52" y="${App.NODE_R + 5}" width="104" height="17" rx="5"
                fill="rgba(9, 21, 38, 0.92)" stroke="rgba(51, 65, 85, 0.85)" stroke-width="1"/>
          <text y="${App.NODE_R + 17}" text-anchor="middle" fill="#cbd5e1"
                font-family="Inter, sans-serif" font-size="10" font-weight="600">
            ${App.escapeHtml(node.label)}
          </text>
        </g>
      `);
    }

    if (state.nodes.length === 0) {
      parts.push(`
        <text x="${App.SVG_W / 2}" y="${App.SVG_H / 2}" text-anchor="middle" fill="#64748b" font-family="Inter, sans-serif" font-size="15" font-weight="600">
          Nenhum vértice na planta. Use o formulário lateral ou o modo "Adicionar Vértice" para começar.
        </text>
      `);
    }

    svg.innerHTML = parts.join('');
    bindSvgEvents();
  };

  function bindSvgEvents() {
    const svg = document.getElementById('rel-graph-svg');
    const state = App.state;
    if (!svg) return;

    svg.querySelectorAll('.rel-node-group').forEach(g => {
      const nodeId = g.dataset.node;
      g.addEventListener('mouseenter', () => {
        if (state.drag.active) return;
        state.hoveredNodeId = nodeId;
        state.hoveredEdgeKey = null;
        const a = App.analyzeRelation(state.nodes, state.edges);
        App.renderGraph(a);
        App.renderInspector(a);
      });
      g.addEventListener('mouseleave', () => {
        if (state.drag.active) return;
        if (state.hoveredNodeId === nodeId) {
          state.hoveredNodeId = null;
          const a = App.analyzeRelation(state.nodes, state.edges);
          App.renderGraph(a);
          App.renderInspector(a);
        }
      });
      g.addEventListener('mousedown', (evt) => {
        evt.stopPropagation();
        const p = App.svgPointFromEvent(svg, evt);
        const node = state.nodes.find(n => n.id === nodeId);
        if (!node) return;
        state.drag = { active: true, nodeId, startX: p.x, startY: p.y, origX: node.x, origY: node.y, moved: false };
      });
    });

    svg.querySelectorAll('.rel-edge-group').forEach(g => {
      const k = g.dataset.edge;
      g.addEventListener('mouseenter', () => {
        if (state.drag.active) return;
        state.hoveredEdgeKey = k;
        state.hoveredNodeId = null;
        const a = App.analyzeRelation(state.nodes, state.edges);
        App.renderGraph(a);
        App.renderInspector(a);
      });
      g.addEventListener('mouseleave', () => {
        if (state.drag.active) return;
        if (state.hoveredEdgeKey === k) {
          state.hoveredEdgeKey = null;
          const a = App.analyzeRelation(state.nodes, state.edges);
          App.renderGraph(a);
          App.renderInspector(a);
        }
      });
      g.addEventListener('click', (evt) => {
        evt.stopPropagation();
        const [from, to] = k.split('→');
        if (state.mode === 'delete') App.removeEdge(from, to);
        else {
          state.selectedEdgeKey = (state.selectedEdgeKey === k) ? null : k;
          state.selectedNodeId = null;
          state.connectOriginId = null;
          App.renderAll();
        }
      });
    });
  }

  App.setupGlobalCanvasListeners = function () {
    const svg = document.getElementById('rel-graph-svg');
    const state = App.state;
    if (!svg || svg.dataset.boundGlobal) return;
    svg.dataset.boundGlobal = '1';

    svg.addEventListener('click', (evt) => {
      if (state.drag.moved) return;
      const p = App.svgPointFromEvent(svg, evt);
      if (state.mode === 'add-node') {
        const tagInput = document.getElementById('inp-node-tag');
        const lblInput = document.getElementById('inp-node-label');
        const catInput = document.getElementById('inp-node-cat');
        const ok = App.addNode(tagInput?.value || '', lblInput?.value || '', catInput?.value || 'station', p.x, p.y);
        if (ok && tagInput) { tagInput.value = ''; if (lblInput) lblInput.value = ''; }
      } else {
        state.connectOriginId = null;
        state.selectedNodeId = null;
        state.selectedEdgeKey = null;
        App.renderAll();
      }
    });

    window.addEventListener('mousemove', (evt) => {
      if (!state.drag.active) return;
      const p = App.svgPointFromEvent(svg, evt);
      const dx = p.x - state.drag.startX;
      const dy = p.y - state.drag.startY;
      if (Math.hypot(dx, dy) > 5) state.drag.moved = true;
      if (state.drag.moved) {
        const node = state.nodes.find(n => n.id === state.drag.nodeId);
        if (node) {
          node.x = Math.max(46, Math.min(App.SVG_W - 46, Math.round(state.drag.origX + dx)));
          node.y = Math.max(48, Math.min(App.SVG_H - 54, Math.round(state.drag.origY + dy)));
          App.renderGraph(App.analyzeRelation(state.nodes, state.edges));
        }
      }
    });

    window.addEventListener('mouseup', () => {
      if (!state.drag.active) return;
      const { nodeId, moved } = state.drag;
      state.drag.active = false;
      if (!moved) App.handleNodeClick(nodeId);
      else setTimeout(() => { state.drag.moved = false; }, 30);
    });
  };
})(window);
