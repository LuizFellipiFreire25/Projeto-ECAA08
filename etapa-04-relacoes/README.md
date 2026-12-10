# 🔄 Etapa 04: Simulador Gráfico de Relações da Planta Visão-AGV

**Disciplina:** ECAA08 — Automática (2026.2) — UNIFEI  
**Projeto:** SCADA-Core Automática: Sistema de Controle **Visão-AGV** (Galpão Logístico & Manufatura Automatizada)  
**Equipe (Grupo 1):** Luiz Fellipi Daniel Freire • Daniel de Souza Melo • Vinicius Kody Murakami • Vinicius Resende  

---

## 🌐 Acesso ao Simulador (GitHub Pages & Local)

* **Simulador Online (GitHub Pages — com publicação na raiz `/ (root)`):**  
  [https://luizfellipifreire25.github.io/Projeto-ECAA08/etapa-04-relacoes/](https://luizfellipifreire25.github.io/Projeto-ECAA08/etapa-04-relacoes/)
* **Execução Local:** basta abrir o arquivo [`etapa-04-relacoes/index.html`](./index.html) diretamente no navegador (estrutura 100% autocontida dentro da pasta `etapa-04-relacoes/`).

> **Importante (Configuração do GitHub Pages):** para que a pasta `etapa-04-relacoes/` seja servida pelo GitHub Pages, o repositório deve estar configurado em **Settings → Pages → Branch: `main` → Folder: `/ (root)`**.

---

## 📂 Estrutura Autocontida da Pasta `etapa-04-relacoes/`

Todos os arquivos da Etapa 04 estão concentrados exclusivamente dentro desta pasta, divididos em **4 partes equilibradas** para commits individuais no GitHub:

```text
etapa-04-relacoes/
├── index.html                      # Página HTML principal do simulador (Parte 1)
├── css/
│   └── simulador-relacoes.css      # Estilos SCADA-Core autocontidos (Parte 1)
├── js/
│   ├── 01-modelos-e-motor.js       # 6 cenários AGV + Motor Matemático Formal + Warshall/Hasse (Parte 2)
│   ├── 02-renderizador-svg.js      # Renderizador SVG, Curvas Bézier, Auto-laços e Drag-and-Drop (Parte 3)
│   ├── 03-controlador-e-fechos.js  # Controlador de Estado, Undo, Edição Dinâmica e Fechos (Parte 4)
│   └── 04-paineis-e-matriz.js      # Painel ao Vivo, Matriz Booleana M_R, Warshall M_R+ e Quiz (Parte 4)
└── README.md                       # Documentação técnica do Módulo 4 (Parte 2)
```

---

## 🤝 Divisão Equitativa de Commits entre os 4 Integrantes

| Integrante | Responsabilidade Técnica | Arquivos Exclusivos em `etapa-04-relacoes/` | Mensagem de Commit Sugerida |
| :--- | :--- | :--- | :--- |
| **1. Luiz Fellipi Daniel Freire** | Interface HTML & Folha de Estilos SCADA Autocontida | `etapa-04-relacoes/index.html`<br>`etapa-04-relacoes/css/simulador-relacoes.css` | `feat(etapa-04): cria interface HTML e estilos autocontidos do simulador AGV` |
| **2. Daniel de Souza Melo** | Cenários AGV, Motor Matemático Formal (Warshall/Hasse) & Documentação | `etapa-04-relacoes/js/01-modelos-e-motor.js`<br>`etapa-04-relacoes/README.md` | `feat(etapa-04): implementa modelos AGV, motor formal de relacoes e README` |
| **3. Vinicius Kody Murakami** | Renderizador SVG (Setas, Curvas Bézier, Auto-laços, Contraexemplos e Drag-and-Drop) | `etapa-04-relacoes/js/02-renderizador-svg.js` | `feat(etapa-04): implementa renderizador SVG interativo e drag-and-drop` |
| **4. Vinicius Resende** | Controlador Dinâmico, Undo, Fechos Automáticos, Matriz Booleana $M_R$ & Autoavaliação | `etapa-04-relacoes/js/03-controlador-e-fechos.js`<br>`etapa-04-relacoes/js/04-paineis-e-matriz.js` | `feat(etapa-04): adiciona controlador dinamico, fechos e matriz booleana` |

---

## 🎯 Atendimento aos Critérios de Avaliação do Módulo 4

| Critério da Disciplina | Peso | Implementação no Simulador Visão-AGV |
| :--- | :---: | :--- |
| **1. Aderência ao contexto Visão-AGV** | **30%** | Vértices representam estações reais (`ST-01`, `DOC-101`, `ALM-201`, `AMO-301`, `CEL-101`, `DEP-401`), etapas de missão (`CHK-01`..`EXP-06`), estados de startup (`E0-OFF`..`E4-DOC`) e estados SFC (`IDLE`, `FOLLOW`, `ROTA`, `RRT`, `COLETA`, `ESTOP`). Arestas representam corredores `TAG-01`..`TAG-08`, precedências ($\preceq$), enlaces SCADA e transições. |
| **2. Inclusão dinâmica de vértices e arestas** | **30%** | Adição por formulário ou clique no mapa, arraste livre (*drag & drop*), conexão clique-a-clique, **auto-laços reflexivos**, **pares bidirecionais**, edição direta pela **Matriz Booleana $M_R$**, pilha de desfazer (`↩ Desfazer`) e fechos automáticos (**Reflexivo**, **Simétrico** e **Transitivo via Warshall**). |
| **3. Visualização e legibilidade do grafo** | **40%** | Dígrafo SVG de alto contraste com setas nítidas, **curvatura de Bézier separando pares bidirecionais**, auto-laços orientados radialmente para fora, destaque de entrada/saída no *hover*, inspetor de graus e **sobreposição visual de contraexemplos** (tracejado âmbar para faltantes e rosa para violações). |

---

## 🧠 Propriedades e Classificações Verificadas em Tempo Real

1. **Reflexiva:** $\forall x \in A,\ (x, x) \in R$
2. **Simétrica:** $\forall x, y \in A,\ (x, y) \in R \implies (y, x) \in R$
3. **Antissimétrica:** $\forall x, y \in A,\ (x, y) \in R \land (y, x) \in R \implies x = y$
4. **Transitiva:** $\forall x, y, z \in A,\ (x, y) \in R \land (y, z) \in R \implies (x, z) \in R$
5. **Ordem Parcial (POSET):** `Reflexiva ∧ Antissimétrica ∧ Transitiva` (com elementos minimais/maximais e **Vista Diagrama de Hasse**)
6. **Ordem Total:** `Ordem Parcial` com todos os pares comparáveis (exibe a cadeia linear completa $v_1 \preceq v_2 \preceq \dots \preceq v_n$)
7. **Bônus:** **Relação de Equivalência** (classes de equivalência), **Irreflexiva**, **Assimétrica**, **Matriz Booleana interativa $M_R$** e **Fecho Transitivo de Warshall ($M_R^+$)**.
