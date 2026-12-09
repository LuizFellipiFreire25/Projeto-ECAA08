# 🔄 Etapa 04: Simulador Gráfico de Relações da Planta Visão-AGV

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática: Sistema de Controle **Visão-AGV** (Galpão Logístico & Manufatura Automatizada)  
**Equipe (Grupo 1):** Luiz Fellipi Daniel Freire • Daniel de Souza Melo • Vinicius Kody Murakami • Vinicius Resende  

---

## 🌐 Acesso Direto ao Simulador (GitHub Pages & Local)

* **Portal Integrado (GitHub Pages):** [https://luizfellipifreire25.github.io/Projeto-ECAA08/docs/etapa-04-relacoes.html](https://luizfellipifreire25.github.io/Projeto-ECAA08/docs/etapa-04-relacoes.html)
* **Arquivo Standalone da Pasta (GitHub Pages):** [https://luizfellipifreire25.github.io/Projeto-ECAA08/etapa-04-relacoes/simulador-relacoes-agv.html](https://luizfellipifreire25.github.io/Projeto-ECAA08/etapa-04-relacoes/simulador-relacoes-agv.html)
* **Arquivos Modulares no Repositório (divididos em 4 partes equilibradas para commits individuais):**
  * **Parte 1 (Interface HTML & CSS):** [`docs/etapa-04-relacoes.html`](../docs/etapa-04-relacoes.html) e [`docs/css/etapa-04-relacoes.css`](../docs/css/etapa-04-relacoes.css)
  * **Parte 2 (Modelos AGV, Motor Matemático & Documentação):** [`docs/js/etapa-04/01-modelos-e-motor.js`](../docs/js/etapa-04/01-modelos-e-motor.js), [`etapa-04-relacoes/README.md`](./README.md), [`etapa-04-relacoes/simulador-relacoes-agv.html`](./simulador-relacoes-agv.html) e [`README.md`](../README.md)
  * **Parte 3 (Renderizador SVG, Drag-and-Drop & Integração Portal):** [`docs/js/etapa-04/02-renderizador-svg.js`](../docs/js/etapa-04/02-renderizador-svg.js), [`index.html`](../index.html), [`docs/index.html`](../docs/index.html) e barras de navegação em `docs/*.html`
  * **Parte 4 (Controlador, Fechos, Painéis em Tempo Real & Matriz Booleana):** [`docs/js/etapa-04/03-controlador-e-fechos.js`](../docs/js/etapa-04/03-controlador-e-fechos.js) e [`docs/js/etapa-04/04-paineis-e-matriz.js`](../docs/js/etapa-04/04-paineis-e-matriz.js)

---

## 🤝 Divisão Equitativa de Commits (Auditoria Git Individual)

Cada integrante é responsável por realizar o *commit* de seus arquivos exclusivos, sem conflitos de *merge*:

| Integrante | Responsabilidade Técnica | Arquivos para Commit Individual | Mensagem de Commit Sugerida |
| :--- | :--- | :--- | :--- |
| **1. Luiz Fellipi Daniel Freire** | Estrutura HTML do Simulador & Folha de Estilos SCADA | `docs/etapa-04-relacoes.html`<br>`docs/css/etapa-04-relacoes.css` | `feat(etapa-04): cria pagina HTML e estilos SCADA do simulador de relacoes AGV` |
| **2. Daniel de Souza Melo** | Modelos do Domínio AGV, Motor Matemático (Warshall/Hasse) & Documentação | `docs/js/etapa-04/01-modelos-e-motor.js`<br>`etapa-04-relacoes/README.md`<br>`etapa-04-relacoes/simulador-relacoes-agv.html`<br>`README.md` | `feat(etapa-04): implementa motor formal de relacoes AGV, Warshall e documentacao` |
| **3. Vinicius Kody Murakami** | Renderizador SVG (Curvas Bézier, Auto-laços, Contraexemplos, Drag-and-Drop) & Navegação do Portal | `docs/js/etapa-04/02-renderizador-svg.js`<br>`index.html`<br>`docs/index.html`<br>`docs/etapa-01-logica.html` .. `docs/diretrizes-github.html` | `feat(etapa-04): implementa renderizador SVG interativo e integra links no portal` |
| **4. Vinicius Resende** | Controlador de Estado/Undo, Edição Dinâmica, Fechos Automáticos, Painel em Tempo Real & Matriz Booleana $M_R$ | `docs/js/etapa-04/03-controlador-e-fechos.js`<br>`docs/js/etapa-04/04-paineis-e-matriz.js` | `feat(etapa-04): adiciona controlador dinamico, fechos, matriz booleana e autoavaliacao` |

---

## 🎯 Entregável do Módulo 4 e Atendimento aos Critérios de Avaliação

O simulador gráfico interativo modela a operação do **Sistema Visão-AGV** como uma relação binária $R \subseteq A \times A$ representada em dígrafo SVG interativo:

| Critério da Disciplina | Peso | Implementação no Simulador Visão-AGV |
| :--- | :---: | :--- |
| **1. Aderência à empresa/atividade escolhida** | **30%** | Vértices representam elementos reais do ecossistema **Visão-AGV**: estações físicas (`ST-01`, `DOC-101`, `ALM-201`, `AMO-301`, `CEL-101`, `DEP-401`), etapas de missão (`CHK-01`, `BRK-02`, `TRK-03`, `SRV-04`, `ARM-05`, `EXP-06`), estados de inicialização (`E0-OFF` a `E4-DOC`) e estados SFC (`IDLE`, `FOLLOW`, `ROTA`, `RRT`, `COLETA`, `ESTOP`). Arestas representam corredores direcionados (`TAG-01` a `TAG-08`), precedências ($\preceq$), enlaces SCADA e transições de controle. |
| **2. Inclusão dinâmica de vértices e arestas** | **30%** | Permite criar novos vértices via formulário ou clique direto no mapa, arrastar nós livremente, conectar pares direcionados `(u → v)`, criar **auto-laços reflexivos `(u, u)`** (clicando 2× no mesmo nó ou pelo botão `↺ Laço`), criar **pares bidirecionais `(u ↔ v)`**, editar a **Matriz Booleana $M_R$** por clique em qualquer célula, desfazer alterações (`↩ Desfazer`) e aplicar fechos automáticos sem perda de estado. |
| **3. Visualização e legibilidade do grafo** | **40%** | Dígrafo SVG de alto contraste com setas direcionadas nítidas, **curvatura automática de Bézier** separando pares bidirecionais (`u → v` e `v → u`), auto-laços orientados radialmente para fora, rótulos legíveis em badges, destaque de arestas de saída/entrada ao passar o mouse (`hover`), inspetor de grau de entrada/saída e **sobreposição visual de contraexemplos** (tracejado âmbar para arestas faltantes e vermelho pulsante para violações). |

---

## 🧠 Verificação Formal em Tempo Real

A cada modificação nos vértices ou arestas, o motor matemático verifica instantaneamente:

1. **Reflexiva:** $\forall x \in A,\ (x, x) \in R$ — indica exatamente quais estações/estados estão sem auto-laço.
2. **Simétrica:** $\forall x, y \in A,\ (x, y) \in R \implies (y, x) \in R$ — indica qual seta de retorno $(y, x)$ está ausente.
3. **Antissimétrica:** $\forall x, y \in A,\ (x, y) \in R \land (y, x) \in R \implies x = y$ — destaca pares mútuos $(x, y)$ e $(y, x)$ com $x \neq y$.
4. **Transitiva:** $\forall x, y, z \in A,\ (x, y) \in R \land (y, z) \in R \implies (x, z) \in R$ — exibe o caminho intermediário $x \to y \to z$ e o atalho faltante $(x, z)$.
5. **Classificações Estruturais Automáticas:**
   * **Ordem Parcial (POSET):** `Reflexiva ∧ Antissimétrica ∧ Transitiva` — exibe elementos minimais/maximais e habilita a **Vista Diagrama de Hasse** (redução reflexiva e transitiva).
   * **Ordem Total:** `Ordem Parcial` com todos os pares comparáveis — exibe a cadeia linear completa $v_1 \preceq v_2 \preceq \dots \preceq v_n$ (ou destaca um par incomparável quando a ordem é apenas parcial).
   * **Relação de Equivalência (Bônus):** `Reflexiva ∧ Simétrica ∧ Transitiva` — calcula e exibe as classes de equivalência que particionam o galpão.
6. **Recursos Complementares:** Matriz Booleana interativa $M_R$, Fecho Transitivo via **Algoritmo de Warshall** ($M_R^+$ em $\mathcal{O}(|V|^3)$), exportação em JSON e painel de autoavaliação com 4 desafios práticos do Visão-AGV.

---

## 🏭 Cenários Predefinidos Incluídos no Simulador

1. **Malha Logística do Galpão AGV:** Estaçōes `ST-01` a `DEP-401` e corredores `TAG-01` a `TAG-08` (ideal para testar propriedades e aplicar fechos).
2. **Ordem Parcial (POSET) — Precedência de Missão AGV:** Etapas `CHK-01` a `EXP-06` com ramos paralelos (`TRK-03` e `SRV-04` incomparáveis) e redução para Diagrama de Hasse.
3. **Ordem Total — Sequência de Partida Segura (Startup AGV):** Cadeia linear estrita `E0-OFF ⪯ E1-BMS ⪯ E2-VIS ⪯ E3-NAV ⪯ E4-DOC`.
4. **Relação de Equivalência — Zonas Bidirecionais de Patrulha:** Partição do galpão em duas zonas bidirecionais (`Zona A` e `Zona B`).
5. **Estados Operacionais do Controlador AGV (SFC):** Máquina de estados `IDLE`, `FOLLOW`, `ROTA`, `RRT`, `COLETA` e `ESTOP`.
6. **Galpão em Branco:** Ambiente limpo para construção livre de qualquer topologia do AGV.
