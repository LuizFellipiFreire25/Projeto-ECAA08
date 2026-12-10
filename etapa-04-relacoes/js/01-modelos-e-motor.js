/* ============================================================================
   SCADA-Core Automática — Visão-AGV | ECAA08 (UNIFEI)
   Módulo 4 — Parte 2/4: Modelos do Domínio Visão-AGV & Motor Matemático Formal
   Responsável: Daniel de Souza Melo
   - Catálogo de categorias industriais (estações, células CNC, sensores, estados)
   - 6 cenários reais do sistema Visão-AGV + banco de desafios
   - Verificação formal: Reflexiva, Irreflexiva, Simétrica, Antissimétrica,
     Assimétrica, Transitiva, Ordem Parcial (POSET/Hasse), Ordem Total,
     Classes de Equivalência e Fecho Transitivo de Warshall O(|V|^3)
   ============================================================================ */

(function (global) {
  'use strict';

  const App = (global.RelacoesAGV = global.RelacoesAGV || {});

  App.SVG_W = 880;
  App.SVG_H = 490;
  App.NODE_R = 32;

  App.NODE_CATEGORIES = {
    station:  { label: 'Estação / Doca AGV',    color: '#06b6d4', bg: '#083344', stroke: '#22d3ee', icon: '📍' },
    machine:  { label: 'Célula / Máquina CNC',  color: '#f59e0b', bg: '#451a03', stroke: '#fbbf24', icon: '⚙️' },
    state:    { label: 'Estado Operacional',    color: '#a855f7', bg: '#2e1065', stroke: '#c084fc', icon: '🔄' },
    sensor:   { label: 'Sensor / Visão / IA',   color: '#10b981', bg: '#064e3b', stroke: '#34d399', icon: '📡' },
    actuator: { label: 'Atuador / Braço AGV',   color: '#3b82f6', bg: '#172554', stroke: '#60a5fa', icon: '🦾' },
    safety:   { label: 'Segurança / E-Stop',    color: '#f43f5e', bg: '#4c0519', stroke: '#fb7185', icon: '🛡️' },
  };

  App.PRESETS = {
    'malha-agv': {
      title: 'Malha Logística do Galpão Visão-AGV',
      subtitle: 'Estações físicas do galpão conectadas pelos corredores direcionados TAG-01 a TAG-08 (com auto-laços de estacionamento/recarga opcionais).',
      relationMeaning: 'x R y ⇔ existe corredor/trajeto direto autorizado do AGV da estação x para a estação y',
      nodes: [
        { id: 'ST-01',   label: 'Base Recarga',     cat: 'station',  x: 125, y: 155 },
        { id: 'DOC-101', label: 'Doca Receb.',      cat: 'station',  x: 340, y: 85  },
        { id: 'ALM-201', label: 'Almoxarifado',     cat: 'station',  x: 315, y: 315 },
        { id: 'AMO-301', label: 'Inspeção A-301',   cat: 'actuator', x: 545, y: 205 },
        { id: 'CEL-101', label: 'Célula CNC',       cat: 'machine',  x: 750, y: 105 },
        { id: 'DEP-401', label: 'Expedição',        cat: 'station',  x: 735, y: 375 },
      ],
      edges: [
        { from: 'ST-01',   to: 'ST-01',   label: 'Recarga', type: 'permanencia' },
        { from: 'ST-01',   to: 'DOC-101', label: 'TAG-01 (14m)', type: 'corredor' },
        { from: 'ST-01',   to: 'ALM-201', label: 'TAG-02 (12m)', type: 'corredor' },
        { from: 'DOC-101', to: 'ALM-201', label: 'TAG-03 (15m)', type: 'corredor' },
        { from: 'ALM-201', to: 'AMO-301', label: 'TAG-04 (20m)', type: 'corredor' },
        { from: 'AMO-301', to: 'CEL-101', label: 'TAG-05 (18m)', type: 'corredor' },
        { from: 'AMO-301', to: 'DEP-401', label: 'TAG-06 (14m)', type: 'corredor' },
        { from: 'CEL-101', to: 'DEP-401', label: 'TAG-07 (25m)', type: 'corredor' },
        { from: 'DEP-401', to: 'ST-01',   label: 'TAG-08 (30m)', type: 'corredor' },
      ]
    },

    'ordem-parcial': {
      title: 'Ordem Parcial (POSET) — Precedência de Missão AGV',
      subtitle: 'Relação de pré-requisito operacional (x ⪯ y): Tração (TRK-03) e Esterçamento (SRV-04) atuam em paralelo (incomparáveis), configurando Ordem Parcial estritamente não-total.',
      relationMeaning: 'x ⪯ y ⇔ a etapa operacional x precede ou coincide com a etapa y no protocolo seguro do AGV',
      nodes: [
        { id: 'CHK-01', label: 'Check Sensores',  cat: 'sensor',   x: 115, y: 240 },
        { id: 'BRK-02', label: 'Freio & ESD-200', cat: 'safety',   x: 280, y: 240 },
        { id: 'TRK-03', label: 'Tração M-301',    cat: 'actuator', x: 465, y: 120 },
        { id: 'SRV-04', label: 'Servo SRV-101',   cat: 'actuator', x: 465, y: 365 },
        { id: 'ARM-05', label: 'Coleta A-301',    cat: 'machine',  x: 650, y: 240 },
        { id: 'EXP-06', label: 'Despacho SCADA',  cat: 'station',  x: 790, y: 240 },
      ],
      edges: [
        { from: 'CHK-01', to: 'CHK-01', label: '⪯', type: 'permanencia' },
        { from: 'BRK-02', to: 'BRK-02', label: '⪯', type: 'permanencia' },
        { from: 'TRK-03', to: 'TRK-03', label: '⪯', type: 'permanencia' },
        { from: 'SRV-04', to: 'SRV-04', label: '⪯', type: 'permanencia' },
        { from: 'ARM-05', to: 'ARM-05', label: '⪯', type: 'permanencia' },
        { from: 'EXP-06', to: 'EXP-06', label: '⪯', type: 'permanencia' },
        { from: 'CHK-01', to: 'BRK-02', label: 'OK → Freio', type: 'precedencia' },
        { from: 'BRK-02', to: 'TRK-03', label: 'Libera Eixo Z', type: 'precedencia' },
        { from: 'BRK-02', to: 'SRV-04', label: 'Libera Eixo X', type: 'precedencia' },
        { from: 'TRK-03', to: 'ARM-05', label: 'Chegada', type: 'precedencia' },
        { from: 'SRV-04', to: 'ARM-05', label: 'Alinhado', type: 'precedencia' },
        { from: 'ARM-05', to: 'EXP-06', label: 'Lote Coletado', type: 'precedencia' },
        { from: 'CHK-01', to: 'TRK-03', label: 'trans.', type: 'precedencia' },
        { from: 'CHK-01', to: 'SRV-04', label: 'trans.', type: 'precedencia' },
        { from: 'CHK-01', to: 'ARM-05', label: 'trans.', type: 'precedencia' },
        { from: 'CHK-01', to: 'EXP-06', label: 'trans.', type: 'precedencia' },
        { from: 'BRK-02', to: 'ARM-05', label: 'trans.', type: 'precedencia' },
        { from: 'BRK-02', to: 'EXP-06', label: 'trans.', type: 'precedencia' },
        { from: 'TRK-03', to: 'EXP-06', label: 'trans.', type: 'precedencia' },
        { from: 'SRV-04', to: 'EXP-06', label: 'trans.', type: 'precedencia' },
      ]
    },

    'ordem-total': {
      title: 'Ordem Total — Sequência Linear de Partida Segura (Startup AGV)',
      subtitle: 'Todos os estados de inicialização do Visão-AGV são comparáveis em uma cadeia linear estrita (E0 ⪯ E1 ⪯ E2 ⪯ E3 ⪯ E4).',
      relationMeaning: 'x ⪯ y ⇔ o estado de partida x ocorre antes ou coincide com o estado y na sequência obrigatória',
      nodes: [
        { id: 'E0-OFF', label: 'Desenergizado',  cat: 'safety',  x: 110, y: 245 },
        { id: 'E1-BMS', label: 'Self-Test BMS',  cat: 'sensor',  x: 275, y: 155 },
        { id: 'E2-VIS', label: 'Calibra Visão',  cat: 'sensor',  x: 445, y: 280 },
        { id: 'E3-NAV', label: 'Modo Follow-Me', cat: 'state',   x: 615, y: 155 },
        { id: 'E4-DOC', label: 'Acopla ST-01',   cat: 'station', x: 770, y: 245 },
      ],
      edges: (() => {
        const ids = ['E0-OFF', 'E1-BMS', 'E2-VIS', 'E3-NAV', 'E4-DOC'];
        const list = [];
        for (let i = 0; i < ids.length; i++) {
          for (let j = i; j < ids.length; j++) {
            list.push({
              from: ids[i],
              to: ids[j],
              label: i === j ? '⪯' : (j === i + 1 ? `Passo ${i + 1}` : 'trans.'),
              type: i === j ? 'permanencia' : 'precedencia'
            });
          }
        }
        return list;
      })()
    },

    'equivalencia': {
      title: 'Relação de Equivalência — Zonas Bidirecionais de Patrulha AGV',
      subtitle: 'Partição do galpão em dois setores autônomos de comunicação e trânsito bidirecional (Zona A: Recebimento e Zona B: Manufatura/Expedição).',
      relationMeaning: 'x ~ y ⇔ as estações x e y pertencem à mesma zona de cobertura Wi-Fi / patrulha bidirecional',
      nodes: [
        { id: 'ST-01',   label: 'Base Recarga',   cat: 'station',  x: 145, y: 125 },
        { id: 'DOC-101', label: 'Doca Receb.',    cat: 'station',  x: 335, y: 125 },
        { id: 'ALM-201', label: 'Almoxarifado',   cat: 'station',  x: 240, y: 340 },
        { id: 'AMO-301', label: 'Inspeção A-301', cat: 'actuator', x: 545, y: 125 },
        { id: 'CEL-101', label: 'Célula CNC',     cat: 'machine',  x: 745, y: 125 },
        { id: 'DEP-401', label: 'Expedição',      cat: 'station',  x: 645, y: 340 },
      ],
      edges: (() => {
        const clusters = [
          ['ST-01', 'DOC-101', 'ALM-201'],
          ['AMO-301', 'CEL-101', 'DEP-401']
        ];
        const list = [];
        clusters.forEach((cl, idx) => {
          for (const u of cl) {
            for (const v of cl) {
              list.push({
                from: u,
                to: v,
                label: u === v ? `Zona ${idx === 0 ? 'A' : 'B'}` : 'Bidirecional',
                type: u === v ? 'permanencia' : 'scada'
              });
            }
          }
        });
        return list;
      })()
    },

    'estados-agv': {
      title: 'Máquina de Estados Operacionais do Visão-AGV (SFC)',
      subtitle: 'Estados de controle embarcado com transições operacionais reais (Follow-Me, Desvio RRT, Coleta e Parada de Emergência ESD-200).',
      relationMeaning: 'x R y ⇔ o controlador do AGV permite transição direta do estado x para o estado y',
      nodes: [
        { id: 'IDLE',   label: 'Standby ST-01', cat: 'state',    x: 135, y: 235 },
        { id: 'FOLLOW', label: 'Follow-Me IA',  cat: 'sensor',   x: 345, y: 115 },
        { id: 'ROTA',   label: 'Rota Dijkstra', cat: 'station',  x: 345, y: 365 },
        { id: 'RRT',    label: 'Desvio RRT',    cat: 'actuator', x: 565, y: 115 },
        { id: 'COLETA', label: 'Braço A-301',   cat: 'machine',  x: 565, y: 365 },
        { id: 'ESTOP',  label: 'Trip ESD-200',  cat: 'safety',   x: 755, y: 235 },
      ],
      edges: [
        { from: 'IDLE',   to: 'IDLE',   label: 'Espera', type: 'permanencia' },
        { from: 'FOLLOW', to: 'FOLLOW', label: 'Ciclo 50Hz', type: 'permanencia' },
        { from: 'ROTA',   to: 'ROTA',   label: 'Em curso', type: 'permanencia' },
        { from: 'ESTOP',  to: 'ESTOP',  label: 'Travado', type: 'permanencia' },
        { from: 'IDLE',   to: 'FOLLOW', label: 'Operador OK', type: 'transicao' },
        { from: 'FOLLOW', to: 'IDLE',   label: 'Fim turno', type: 'transicao' },
        { from: 'IDLE',   to: 'ROTA',   label: 'Ordem SCADA', type: 'transicao' },
        { from: 'FOLLOW', to: 'RRT',    label: 'LID-102 < 0.8m', type: 'transicao' },
        { from: 'RRT',    to: 'FOLLOW', label: 'Livre', type: 'transicao' },
        { from: 'ROTA',   to: 'COLETA', label: 'Na estação', type: 'transicao' },
        { from: 'COLETA', to: 'IDLE',   label: 'Retorno', type: 'transicao' },
        { from: 'FOLLOW', to: 'ESTOP',  label: 'ESD-200', type: 'transicao' },
        { from: 'ROTA',   to: 'ESTOP',  label: 'ESD-200', type: 'transicao' },
        { from: 'RRT',    to: 'ESTOP',  label: 'Colisão', type: 'transicao' },
        { from: 'COLETA', to: 'ESTOP',  label: 'Falha A-301', type: 'transicao' },
      ]
    },

    'vazio': {
      title: 'Galpão em Branco (Construção Livre)',
      subtitle: 'Adicione suas próprias estações, sensores, atuadores ou estados operacionais do AGV e teste as propriedades de relações em tempo real.',
      relationMeaning: 'Defina os vértices do processo e conecte as arestas direcionadas para análise instantânea',
      nodes: [
        { id: 'ST-01',   label: 'Base Recarga', cat: 'station', x: 250, y: 245 },
        { id: 'CEL-101', label: 'Célula CNC',   cat: 'machine', x: 610, y: 245 },
      ],
      edges: []
    }
  };

  App.AGV_QUIZ_BANK = [
    {
      title: 'Desafio 1 — Zona de Recarga Bidirecional',
      desc: 'Considere as estações A = {ST-01, DOC-101, ALM-201} onde cada estação possui auto-laço de espera e os corredores (ST-01 ↔ DOC-101) e (DOC-101 ↔ ALM-201) são bidirecionais, mas NÃO existe corredor direto entre ST-01 e ALM-201.',
      nodes: ['ST-01', 'DOC-101', 'ALM-201'],
      edges: [
        ['ST-01','ST-01'], ['DOC-101','DOC-101'], ['ALM-201','ALM-201'],
        ['ST-01','DOC-101'], ['DOC-101','ST-01'],
        ['DOC-101','ALM-201'], ['ALM-201','DOC-101']
      ],
      tip: 'Verifique se o caminho ST-01 → DOC-101 → ALM-201 possui atalho direto!'
    },
    {
      title: 'Desafio 2 — Sequência Estrita de Partida do AGV',
      desc: 'Estados A = {E0:OFF, E1:BMS, E2:NAV} com relação "precede ou coincide com" (todos os auto-laços + E0→E1, E1→E2 e E0→E2).',
      nodes: ['E0:OFF', 'E1:BMS', 'E2:NAV'],
      edges: [
        ['E0:OFF','E0:OFF'], ['E1:BMS','E1:BMS'], ['E2:NAV','E2:NAV'],
        ['E0:OFF','E1:BMS'], ['E1:BMS','E2:NAV'], ['E0:OFF','E2:NAV']
      ],
      tip: 'Observe que todos os pares distintos são comparáveis e não há setas de retorno.'
    },
    {
      title: 'Desafio 3 — Precedência com Ramais Paralelos (POSET)',
      desc: 'Etapas A = {CHK-01, TRK-03, SRV-04, ARM-05} com auto-laços e precedência CHK-01 → {TRK-03, SRV-04} → ARM-05 (incluindo o atalho CHK-01 → ARM-05). TRK-03 e SRV-04 rodam em paralelo.',
      nodes: ['CHK-01', 'TRK-03', 'SRV-04', 'ARM-05'],
      edges: [
        ['CHK-01','CHK-01'], ['TRK-03','TRK-03'], ['SRV-04','SRV-04'], ['ARM-05','ARM-05'],
        ['CHK-01','TRK-03'], ['CHK-01','SRV-04'], ['TRK-03','ARM-05'], ['SRV-04','ARM-05'], ['CHK-01','ARM-05']
      ],
      tip: 'TRK-03 e SRV-04 são comparáveis entre si? Isso diferencia Ordem Parcial de Ordem Total.'
    },
    {
      title: 'Desafio 4 — Sub-rede Wi-Fi Completa do Setor 300',
      desc: 'Sensores/Estações A = {ST-01, CEL-101, DEP-401} totalmente conectados entre si nos dois sentidos e com auto-laços de heartbeat.',
      nodes: ['ST-01', 'CEL-101', 'DEP-401'],
      edges: [
        ['ST-01','ST-01'], ['CEL-101','CEL-101'], ['DEP-401','DEP-401'],
        ['ST-01','CEL-101'], ['CEL-101','ST-01'],
        ['CEL-101','DEP-401'], ['DEP-401','CEL-101'],
        ['ST-01','DEP-401'], ['DEP-401','ST-01']
      ],
      tip: 'Reflexiva + Simétrica + Transitiva forma qual classificação clássica?'
    }
  ];

  App.edgeKey = function (u, v) {
    return `${u}→${v}`;
  };

  App.escapeHtml = function (s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  // Motor Matemático Formal de Análise de Relações Binárias R ⊆ A × A
  App.analyzeRelation = function (nodes, edges) {
    const ids = nodes.map(n => n.id);
    const n = ids.length;
    const edgeSet = new Set(edges.map(e => App.edgeKey(e.from, e.to)));
    const has = (u, v) => edgeSet.has(App.edgeKey(u, v));

    // 1. Reflexiva & Irreflexiva
    const missingLoops = [];
    const existingLoops = [];
    for (const id of ids) {
      if (has(id, id)) existingLoops.push(id);
      else missingLoops.push(id);
    }
    const reflexive = missingLoops.length === 0;
    const irreflexive = existingLoops.length === 0;

    // 2. Simétrica
    const missingSym = [];
    for (const e of edges) {
      if (e.from !== e.to && !has(e.to, e.from)) {
        missingSym.push({ from: e.to, to: e.from, witnessFrom: e.from, witnessTo: e.to });
      }
    }
    const symmetric = missingSym.length === 0;

    // 3. Antissimétrica
    const antiViolations = [];
    const seenAnti = new Set();
    for (const e of edges) {
      if (e.from !== e.to && has(e.to, e.from)) {
        const pairId = [e.from, e.to].sort().join('||');
        if (!seenAnti.has(pairId)) {
          seenAnti.add(pairId);
          antiViolations.push({ u: e.from, v: e.to });
        }
      }
    }
    const antisymmetric = antiViolations.length === 0;

    // 4. Assimétrica
    const asymmetric = antisymmetric && irreflexive;

    // 5. Transitiva
    const missingTrans = [];
    const seenTrans = new Set();
    for (const x of ids) {
      for (const y of ids) {
        if (!has(x, y)) continue;
        for (const z of ids) {
          if (has(y, z) && !has(x, z)) {
            const k = App.edgeKey(x, z);
            if (!seenTrans.has(k)) {
              seenTrans.add(k);
              missingTrans.push({ from: x, to: z, via: y });
            }
          }
        }
      }
    }
    const transitive = missingTrans.length === 0;

    // 6. Classificações Estruturais
    const isEquivalence = n > 0 && reflexive && symmetric && transitive;
    const isPartialOrder = n > 0 && reflexive && antisymmetric && transitive;

    // 7. Ordem Total (comparabilidade completa)
    const incomparablePairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const u = ids[i], v = ids[j];
        if (!has(u, v) && !has(v, u)) incomparablePairs.push([u, v]);
      }
    }
    const isTotalOrder = isPartialOrder && incomparablePairs.length === 0;

    const totalOrderChain = isTotalOrder
      ? [...ids].sort((a, b) => (a === b ? 0 : (has(a, b) ? -1 : 1)))
      : [];

    // 8. Elementos Minimais, Maximais e Cobertura de Hasse (POSET)
    const minimalElements = [];
    const maximalElements = [];
    const hasseEdgeKeys = new Set();
    if (isPartialOrder) {
      for (const x of ids) {
        if (!ids.some(y => y !== x && has(y, x))) minimalElements.push(x);
        if (!ids.some(y => y !== x && has(x, y))) maximalElements.push(x);
      }
      for (const e of edges) {
        if (e.from === e.to) continue;
        const hasMid = ids.some(z => z !== e.from && z !== e.to && has(e.from, z) && has(z, e.to));
        if (!hasMid) hasseEdgeKeys.add(App.edgeKey(e.from, e.to));
      }
    }

    // 9. Classes de Equivalência
    const equivalenceClasses = [];
    if (isEquivalence) {
      const visited = new Set();
      for (const x of ids) {
        if (visited.has(x)) continue;
        const cls = ids.filter(y => has(x, y));
        cls.forEach(y => visited.add(y));
        equivalenceClasses.push(cls);
      }
    }

    // 10. Algoritmo de Warshall (Fecho Transitivo M_R+ em O(|V|^3))
    const adj = ids.map(u => ids.map(v => (has(u, v) ? 1 : 0)));
    const warshall = adj.map(row => [...row]);
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        if (!warshall[i][k]) continue;
        for (let j = 0; j < n; j++) {
          if (warshall[k][j]) warshall[i][j] = 1;
        }
      }
    }
    const warshallNewPairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (warshall[i][j] === 1 && adj[i][j] === 0) {
          warshallNewPairs.push({ from: ids[i], to: ids[j] });
        }
      }
    }

    return {
      n, edgeCount: edges.length,
      reflexive, missingLoops,
      irreflexive, existingLoops,
      symmetric, missingSym,
      antisymmetric, antiViolations,
      asymmetric,
      transitive, missingTrans,
      isEquivalence, equivalenceClasses,
      isPartialOrder, minimalElements, maximalElements, hasseEdgeKeys,
      isTotalOrder, incomparablePairs, totalOrderChain,
      adj, warshall, warshallNewPairs
    };
  };
})(window);
