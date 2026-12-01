# Aula 31: Composição de Relações Fuzzy (Max-Min e Max-Produto) no Controle do Visão-AGV

## 1. Contextualização e Motivação no Projeto Visão-AGV

Nas etapas anteriores, utilizamos relações booleanas clássicas (*crisp*), nas quais um evento é estritamente verdadeiro ($1$) ou falso ($0$). Contudo, no ambiente físico de operação do **Visão-AGV / SCADA-Core**, as leituras dos sensores embarcados e o estado das pistas intralogísticas carregam **incerteza e gradualidade**:

* A distância de um obstáculo medida pelo LiDAR não é simplesmente "longe" ou "perto", mas apresenta um **grau de pertinência** $\mu \in [0, 1]$ em conjuntos nebulosos como *Próximo*, *Médio* ou *Seguro*.
* A aderência do piso entre corredores e docas varia continuamente devido à poeira ou umidade, gerando escorregamento parcial nas rodas motrizes.

Para inferir qual **ação de controle** (velocidade alvo ou frenagem preventiva) o AGV deve adotar a partir das **leituras ruidosas dos sensores**, encadeamos duas relações nebulosas intermediadas por uma variável latente de diagnóstico usando a **Composição de Relações Fuzzy**.

## 2. Fundamentos Matemáticos: Relações Fuzzy e Composição

Sejam três universos de discurso discretos no sistema **Visão-AGV**:

* $X = \{x_1, x_2, \dots, x_m\}$: **Sintomas / Leituras de Sensores** (ex.: `Dist_LiDAR_Curta`, `Vibracao_Chassi_Alta`, `Deriva_Odometria`).
* $Y = \{y_1, y_2, \dots, y_p\}$: **Diagnósticos Operacionais Intermediários** (ex.: `Piso_Escorregadio`, `Obstaculo_Dinamico`, `Desgaste_Mecanico`).
* $Z = \{z_1, z_2, \dots, z_n\}$: **Ações de Controle do AGV** (ex.: `Reducao_Suave_Vel`, `Frenagem_Preventiva`, `Parada_Emergencia`).

Definimos duas matrizes de relações nebulosas com entradas no intervalo $[0, 1]$:

1. **Relação $R \subseteq X \times Y$** (Sensor $\to$ Diagnóstico), representada pela matriz $R = [r_{ik}]_{m \times p}$, onde $r_{ik} = \mu_R(x_i, y_k) \in [0, 1]$.
2. **Relação $S \subseteq Y \times Z$** (Diagnóstico $\to$ Ação de Controle), representada pela matriz $S = [s_{kj}]_{p \times n}$, onde $s_{kj} = \mu_S(y_k, z_j) \in [0, 1]$.

A **Composição Fuzzy** $T = R \circ S \subseteq X \times Z$ relaciona diretamente os sintomas dos sensores às ações de controle do veículo.

### 2.1. Composição Max-Min

A composição **Max-Min** utiliza o operador $\min$ (norma triangular $T_{\min}$, equivalente à conjunção lógica conservadora) para avaliar cada caminho intermediário $y_k$, e o operador $\max$ (conorma triangular $S_{\max}$, equivalente à disjunção otimista) para agregar todos os caminhos possíveis:

$$
\mu_{R \circ S}(x_i, z_j) = \max_{y_k \in Y} \Big[ \min\big( \mu_R(x_i, y_k),\ \mu_S(y_k, z_j) \big) \Big]
$$

* **Interpretação no AGV:** É um critério **não-compensatório (pessimista por caminho)** — a força de uma inferência é limitada pelo elo mais fraco ($\min$) entre o sintoma e o diagnóstico, prevalecendo a hipótese mais crítica ($\max$).

### 2.2. Composição Max-Produto (Max-Product)

A composição **Max-Produto** substitui o operador $\min$ pelo produto algébrico ($\cdot$), preservando a proporcionalidade entre ambos os graus de pertinência ao longo da cadeia causal:

$$
\mu_{R \bullet S}(x_i, z_j) = \max_{y_k \in Y} \Big[ \mu_R(x_i, y_k) \cdot \mu_S(y_k, z_j) \Big]
$$

* **Interpretação no AGV:** É um critério **compensatório / proporcional** — atenua inferências quando ambos os graus de pertinência são moderados (ex.: $0,6 \times 0,5 = 0,30$, enquanto no Max-Min seria $\min(0,6, 0,5) = 0,50$), evitando falsos alarmes bruscos em controle contínuo de velocidade.

## 3. Propriedades Algébricas das Composições Fuzzy

Para quaisquer relações fuzzy compatíveis $R, S, Q$:

1. **Associatividade:** $(R \circ S) \circ Q = R \circ (S \circ Q)$ — permite encadear múltiplos estágios de inferência no **SCADA-Core** (Sensor $\to$ Estado Físico $\to$ Risco de Missão $\to$ Comando de Atuador).
2. **Distributividade sobre a União ($\max$):** $R \circ (S \cup Q) = (R \circ S) \cup (R \circ Q)$.
3. **Monotonicidade:** Se $S_1 \subseteq S_2$, então $(R \circ S_1) \subseteq (R \circ S_2)$.
4. **Ordenação entre Operadores:** Como $a \cdot b \le \min(a, b)$ para todo $a, b \in [0, 1]$, verifica-se sempre que:

$$
\mu_{R \bullet S}(x_i, z_j) \le \mu_{R \circ S}(x_i, z_j)
$$

## 4. Exemplo Numérico no Diagnóstico do Visão-AGV

Considere o sintoma $x_1 = \text{Deriva\_Odometria}$ avaliado sobre dois diagnósticos $Y = \{y_1: \text{Piso\_Escorregadio},\ y_2: \text{Desgaste\_Mecanico}\}$ e a ação $z_1 = \text{Reducao\_Suave\_Vel}$:

* Grau de associação sensor-diagnóstico: $R[x_1] = [0,80;\ 0,50]$
* Grau de associação diagnóstico-ação: $S[:, z_1] = [0,70;\ 0,90]^T$

Calculando a pertinência da ação $z_1$ para o sintoma $x_1$:

* **Via Max-Min:**
  $$\mu_{R \circ S}(x_1, z_1) = \max\big(\min(0,80;\ 0,70),\ \min(0,50;\ 0,90)\big) = \max(0,70;\ 0,50) = 0,70$$

* **Via Max-Produto:**
  $$\mu_{R \bullet S}(x_1, z_1) = \max\big(0,80 \times 0,70,\ 0,50 \times 0,90\big) = \max(0,56;\ 0,45) = 0,56$$

## 5. Comparativo Técnico para Engenharia de Controle

| Critério | Composição Max-Min | Composição Max-Produto | Aplicação no Visão-AGV |
| :--- | :--- | :--- | :--- |
| **Operador Interno** | $\min(a, b)$ | $a \cdot b$ | Max-Min é conservador; Max-Produto é suave. |
| **Sensibilidade a Ruído** | Alta (governada pelo mínimo) | Moderada (atenua valores médios) | Max-Produto reduz oscilações no setpoint de velocidade. |
| **Complexidade de Tempo** | $O(m \cdot p \cdot n)$ | $O(m \cdot p \cdot n)$ | Execução em microssegundos no controlador embarcado. |
| **Uso Recomendado** | Intertravamento preventivo e alertas | Controle contínuo de tração e velocidade | Híbrido no módulo de controle adaptativo do SCADA. |

## 6. Conclusão para o Ecossistema Visão-AGV / SCADA-Core

A **Composição de Relações Fuzzy** permite que o **Visão-AGV** tome decisões graduais e robustas diante de incertezas reais do piso industrial sem depender exclusivamente de limiares binários rígidos, complementando o controle determinístico das etapas anteriores.