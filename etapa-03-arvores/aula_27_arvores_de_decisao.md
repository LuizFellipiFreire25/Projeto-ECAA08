# Aula 27: Árvores de Decisão (ID3 e CART) no Diagnóstico Preditivo do Ecossistema Visão-AGV / SCADA-Core

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Módulo de Manutenção Preditiva (PdM) do `Visão-AGV` e Supervisor `SCADA-Core` |
| **Aplicação** | Classificação Auditável de Saúde Eletromecânica (`NOMINAL`, `MODO_DEGRADADO`, `PARADA_MANUTENCAO`) |
| **Método Formulado** | Indução de Árvores de Decisão Clássicas via Ganho de Informação (ID3) e Impureza de Gini (CART) |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Contextualização: Inteligência Artificial Explicável (XAI) na Indústria

À medida que a frota **Visão-AGV** opera continuamente integrando os Setores 100 (`CEL-101`), 200 (`USIN-201`) e 300 (`SUB-301`/`ST-01`), o Historiador AVL do **SCADA-Core** (implementado na Aula 21) acumula séries temporais multivariadas do estado eletromecânico de cada veículo:
* **Temperatura do Estator do Motor de Tração (`M-301`, em $^\circ\text{C}$):** Medida por sensor PT100 embarcado.
* **Vibração Mecânica RMS do Eixo/Redutor ($v_{\text{rms}}$, em $\text{mm/s}$):** Medida pelo acelerômetro IMU triaxial segundo a norma ISO 10816.
* **Estado de Carga e Tensão da Bateria (`BT-201`, em $\%$):** Monitorado via barramento CAN do BMS.
* **Taxa de Perda de Pacotes RF Wi-Fi ($\text{PER}$, em $\%$):** Qualidade do enlace com os *switches* RSTP (Aula 23).

Diferente de modelos "caixa-preta" (como redes neurais profundas), cujos pesos internos não podem ser facilmente homologados em auditorias de segurança funcional (IEC 61508 / ISO 13849), os algoritmos clássicos de **Indução de Árvores de Decisão — ID3 (*Iterative Dichotomiser 3*) e CART (*Classification and Regression Trees*) —** extraem automaticamente a partir de dados históricos uma **árvore hierárquica de regras explícitas `SE-ENTÃO`**, $100\%$ transparente, determinística em tempo de inferência $\mathcal{O}(h)$ e diretamente exportável para código estruturado de CLPs (IEC 61131-3 *Structured Text*).

---

## 2. Formulação Matemática dos Critérios de Partição: Entropia (ID3) vs. Gini (CART)

Seja um conjunto de treinamento $S = \{(\mathbf{x}_1, y_1), \dots, (\mathbf{x}_N, y_N)\}$ contendo $N = |S|$ registros telemétricos rotulados em $C$ classes operacionais disjuntas $\{c_1, c_2, \dots, c_C\}$, onde $p_i = \frac{|S_{c_i}|}{|S|}$ é a proporção empírica da classe $c_i$ no nó $S$.

### 2.1 Algoritmo ID3 / C4.5: Entropia de Shannon e Ganho de Informação ($IG$)

1. **Entropia de Shannon do Nó ($H(S)$):** Quantifica a incerteza (impureza informacional) em bits do conjunto $S$:

$$H(S) = -\sum_{i=1}^{C} p_i \log_2(p_i) \quad \in [0, \; \log_2 C]$$

*(Por continuidade, $0 \log_2 0 = 0$. Um nó puro onde $p_k = 1$ possui $H(S) = 0$).*

2. **Ganho de Informação ($IG(S, A, \theta)$):** Ao dividir $S$ por um limiar de corte binário $x^{(A)} \le \theta$ gerando as partições esquerda $S_{\text{esq}}$ e direita $S_{\text{dir}}$, a redução esperada na entropia é:

$$IG(S, A, \theta) = H(S) - \left( \frac{|S_{\text{esq}}|}{|S|} H(S_{\text{esq}}) + \frac{|S_{\text{dir}}|}{|S|} H(S_{\text{dir}}) \right)$$

O critério ID3/C4.5 seleciona o par ótimo $(A^*, \theta^*) = \arg\max_{A, \theta} IG(S, A, \theta)$.

### 2.2 Algoritmo CART: Índice de Impureza de Gini ($\Delta\text{Gini}$)

1. **Impureza de Gini ($G(S)$):** Mede a probabilidade de um elemento sorteado aleatoriamente em $S$ ser classificado incorretamente se rotulado segundo a distribuição do próprio nó:

$$G(S) = 1 - \sum_{i=1}^{C} p_i^2 \quad \in \left[0, \; 1 - \frac{1}{C}\right]$$

2. **Redução de Impureza de Gini ($\Delta G(S, A, \theta)$):**

$$\Delta G(S, A, \theta) = G(S) - \left( \frac{|S_{\text{esq}}|}{|S|} G(S_{\text{esq}}) + \frac{|S_{\text{dir}}|}{|S|} G(S_{\text{dir}}) \right)$$

> [!TIP]
> **Comparativo Computacional ID3 vs. CART:**
> Enquanto o ID3 calcula logaritmos na base 2 ($\log_2 p_i$), o **CART** requer apenas operações quadráticas ($p_i^2$), sendo matematicamente a aproximação de Taylor de primeira ordem da entropia ($\ln p_i \approx p_i - 1$) e mais rápido durante o treinamento. Ambos convergem para árvores topologicamente idênticas ou equivalentes no diagnóstico do AGV!

---

## 3. Árvore Induzida para Diagnóstico Preditivo do Visão-AGV (Mermaid)

```mermaid
graph TD
    Root["Raiz: Vibração IMU (v_rms) ≤ 4.5 mm/s?<br/>H(S) = 1.530 bits | Gini(S) = 0.642"]

    Root -- "Não (v_rms > 4.5 mm/s: Desgaste/Desalinhamento)" --> NodeR["Temp. Motor M-301 ≤ 75.0 °C?"]
    Root -- "Sim (v_rms ≤ 4.5 mm/s: Mecânica Íntegra)" --> NodeL["Temp. Motor M-301 ≤ 80.0 °C?"]

    NodeR -- "Não (T > 75 °C)" --> LeafStop1["PARADA_MANUTENCAO<br/>(Risco de Travamento de Rolamento)"]
    NodeR -- "Sim (T ≤ 75 °C)" --> NodeRL["Perda RF ≤ 8.0%?"]
    NodeRL -- "Sim" --> LeafDeg1["MODO_DEGRADADO<br/>(Reduzir Velocidade p/ 0.5 m/s)"]
    NodeRL -- "Não" --> LeafStop2["PARADA_MANUTENCAO<br/>(Vibração + Falha de Link)"]

    NodeL -- "Não (T > 80 °C)" --> LeafStop3["PARADA_MANUTENCAO<br/>(Sobrecarga Térmica M-301)"]
    NodeL -- "Sim (T ≤ 80 °C)" --> NodeLL["Bateria BT-201 ≤ 20.0%?"]
    NodeLL -- "Sim (SoC ≤ 20%)" --> LeafDeg2["MODO_DEGRADADO<br/>(Economia de Energia / Recarga)"]
    NodeLL -- "Não (SoC > 20%)" --> LeafNom["OPERACAO_NOMINAL<br/>(Frota 100% Saudável)"]
```

---

## 4. Controle de Sobreajuste (*Overfitting*) via Pré-Poda (`max_depth`)

Em ambientes industriais sujeitos a ruído de medição (picos espúrios de vibração ao passar sobre juntas de dilatação do piso), uma árvore sem restrição de profundidade ($h \to \infty$) cria ramos específicos para memorizar amostras ruidosas isoladas (*Overfitting*), degradando a generalização em campo.

| Configuração do Classificador | Profundidade Efetiva ($h$) | Acurácia em Treino ($N=150$) | Acurácia em Teste c/ Ruído ($N=60$) | Diagnóstico de Engenharia |
| :--- | :---: | :---: | :---: | :--- |
| **Árvore Sem Poda (`max_depth = None`)** | $h = 7$ | $100,0\%$ | $88,3\%$ | **Sobreajuste (*Overfitting*)** às amostras ruidosas |
| **Árvore Podada ID3 (`max_depth = 3`)** | **$h = 3$** | $96,7\%$ | **$96,7\%$** | **Generalização Ótima e Regras Compactas** |
| **Árvore Podada CART (`max_depth = 3`)** | **$h = 3$** | $96,7\%$ | **$96,7\%$** | **Equivalência Exata com ID3 ($100\%$ de concordância)** |

---

## 5. Síntese Geral da Etapa 03 (Árvores) no Projeto Visão-AGV / SCADA-Core

Com a conclusão da Aula 27, consolidamos todas as famílias de **Árvores** aplicadas à Engenharia de Controle e Automação:
* **Infraestrutura Física e Redes (Aulas 19 e 23):** Árvores Geradoras Mínimas (Kruskal e Prim) para minimização de CAPEX em cabeamento/pipe racks ($72\text{ m}$ e $139\text{ m}$) e protocolo RSTP (IEEE 802.1w) para redundância em anel com *failover* $< 1\text{ s}$.
* **Comunicação e Compressão (Aula 20):** Árvores de Huffman com enquadramento CRC-16, reduzindo em **$76,30\%$** o tráfego de telemetria ISA-5.1 do Setor 100 e em **$41,57\%$** o link de rádio do AGV.
* **Segurança Funcional e Séries Temporais (Aula 21):** Árvore Binária de Decisão (BDT) SIL-3 em $\mathcal{O}(1)$ para intertravamento do Célula `CEL-101` + AGV e Árvore AVL Auto-Balanceada em $\mathcal{O}(\log_2 N)$ para o Historiador SCADA-Core.
* **Planejamento, Concorrência e Controle Reativo (Aulas 22, 24 e 25):** Planejador contínuo RRT com *Shortcutting*, verificação formal de exclusão mútua e ausência de *deadlock* via Árvores de Atingibilidade/Cobertura em Redes de Petri, e *Behavior Trees* a $50\text{ Hz}$.
* **Percepção Espacial e Diagnóstico Inteligente (Aulas 26 e 27):** Indexação geométrica LiDAR com KD-Trees (poda de $> 98\%$ dos nós) e manutenção preditiva auditável com Árvores de Decisão ID3 e CART.

---

## 6. Referências Técnicas

1. QUINLAN, J. R. Induction of decision trees. **Machine Learning**, v. 1, n. 1, p. 81–106, 1986.
2. BREIMAN, L.; FRIEDMAN, J.; STONE, C. J.; OLSHEN, R. A. **Classification and Regression Trees (CART)**. Belmont: Wadsworth, 1984.
3. ISO — INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. **ISO 10816-3: Mechanical vibration — Evaluation of machine vibration by measurements on non-rotating parts**. Geneva, 2009.
