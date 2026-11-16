# Aula 20: Compressão de Telemetria via Algoritmo de Huffman no Ecossistema SCADA-Core / Visão-AGV

### Informações do Projeto

| Parâmetro | Detalhe |
| :--- | :--- |
| **Unidade Operacional** | Setor 100 (Célula `CEL-101`) & Frota de Veículos Autônomos `Visão-AGV` |
| **Aplicação** | Compressão Sem Perdas (*Lossless*) de Quadros de Telemetria CLP/AGV $\leftrightarrow$ SCADA-Core |
| **Método Formulado** | Codificação Entrópica de Huffman com Enquadramento Binário e Validação CRC-16 |
| **Código do Projeto** | `ECAA08-SISTEMA-SCADA / VISAO-AGV-G01` |

---

## 1. Escopo e Arquitetura do Sistema de Transmissão

O sistema **SCADA-Core** gerencia simultaneamente a telemetria contínua do Setor 100 (Síntese e Neutralização do Célula `CEL-101`, onde os AGVs realizam inspeção térmica/visual e entrega de insumos) e o fluxo de status operacional da frota **Visão-AGV**, transmitindo estados lógicos por redes industriais (Modbus-RTU, PROFIBUS-DP, Wi-Fi 6 Industrial e links seriais RS-485).

Em transmissões não comprimidas, o estado lógico da instrumentação de campo segundo a norma **ANSI/ISA-5.1** é empacotado em palavras binárias de tamanho fixo:
* **No Setor 100 (5 instrumentos primários de segurança funcional):** `LID-102` (Pressão), `TT-301` (Temperatura), `VIB-201` (Sensor de Vibração e Guia), `BT-201` (Nível Alto) e `ESD-200` (Parada de Emergência) exigem **5 bits fixos** por *frame*.
* **No Controlador Embarcado do Visão-AGV (8 estados operacionais):** `NAV_OK`, `FOLLOW_OP`, `WAIT_CROSS`, `RRT_DEV`, `LOW_BAT`, `OBST_WARN`, `PKT_RETRY` e `EMG_STOP` exigem **3 bits fixos** (ou 1 byte = 8 bits em alinhamento ASCII/Modbus).

Com altas taxas de varredura (*scan rates* de $10\text{ ms}$ a $50\text{ ms}$, isto é, $20\text{ Hz}$ a $100\text{ Hz}$) em links de telemetria com largura de banda restrita ou compartilhada (ex.: $9600\text{ bps}$ em rádio industrial UHF/RS-485), o envio constante de quadros redundantes causa saturação do barramento e aumento de *jitter*. Como plantas industriais e AGVs operam em regime nominal estável durante a maior parte do tempo ($> 60\%$ a $90\%$), a aplicação da **Codificação de Huffman** realiza a compressão sem perdas (*lossless*) dos dados antes do envio no meio físico.

---

## 2. Fundamentação Matemática e Limites da Teoria da Informação

Seja um alfabeto discreto de mensagens $S = \{s_1, s_2, \dots, s_k\}$ com probabilidades estacionárias de ocorrência $P(s_i)$ tais que $\sum_{i=1}^{k} P(s_i) = 1$.

1. **Entropia Teórica de Shannon ($H(S)$):** Define o limite inferior fundamental de bits por símbolo para compressão sem perdas:

$$H(S) = -\sum_{i=1}^{k} P(s_i) \log_2 P(s_i) \quad [\text{bits/símbolo}]$$

2. **Comprimento Médio da Palavra-Código ($L$):** Sendo $l(s_i)$ o comprimento em bits do código atribuído ao símbolo $s_i$ (igual à profundidade da folha correspondente na Árvore de Huffman):

$$L = \sum_{i=1}^{k} P(s_i) \cdot l(s_i) \quad [\text{bits/símbolo}]$$

3. **Teorema da Codificação de Fonte de Shannon (1º Teorema de Shannon):** O código ótimo de prefixo gerado pelo algoritmo de Huffman satisfaz garantidamente:

$$H(S) \le L < H(S) + 1$$

4. **Desigualdade de Kraft-McMillan:** Todo código binário instantaneamente decodificável (livre de prefixo, *prefix-free*) satisfaz:

$$\sum_{i=1}^{k} 2^{-l(s_i)} \le 1$$

Na árvore binária estrita de Huffman (onde todo nó interno possui exatamente 2 filhos), vale a igualdade exata $\sum_{i=1}^{k} 2^{-l(s_i)} = 1$.

---

## 3. Modelo Probabilístico 1: Instrumentação ISA-5.1 do Setor 100 (`CEL-101`)

O alfabeto discreto $S_{\text{ISA}} = \{s_1, \dots, s_6\}$ representa as combinações do vetor binário de estados `[LID-102, TT-301, VIB-201, BT-201, ESD-200]`:

| Código do Estado (Fixo: 5 bits) | Instrumentos em Nível Lógico 1 | Condição Operacional do Processo | Probabilidade $P(s_i)$ | Código de Huffman | Comprimento $l(s_i)$ |
| :---: | :---: | :--- | :---: | :---: | :---: |
| `00000` | Nenhum | Operação Nominal Estável | $0,900$ ($90,0\%$) | `0` (ou `1`) | $1\text{ bit}$ |
| `00010` | `BT-201` | Nível Alto Transitório ($\ge 90\%$) | $0,050$ ($5,0\%$) | `10` | $2\text{ bits}$ |
| `10000` | `LID-102` | Alarme de Sobrepressão ($\ge 180\text{ bar}$) | $0,025$ ($2,5\%$) | `110` | $3\text{ bits}$ |
| `01000` | `TT-301` | Alarme de Sobretemperatura ($\ge 200^\circ\text{C}$) | $0,015$ ($1,5\%$) | `1110` | $4\text{ bits}$ |
| `00100` | `VIB-201` | Detector de Vazamento de $V_{\text{rms}}$ ($\ge 25\text{ ppm}$) | $0,009$ ($0,9\%$) | `11110` | $5\text{ bits}$ |
| `00001` | `ESD-200` | Botão de Parada de Emergência Acionado | $0,001$ ($0,1\%$) | `11111` | $5\text{ bits}$ |

### 3.1 Construção da Árvore de Huffman (Passo a Passo)

1. **Combinação 1:** Os dois símbolos de menor probabilidade, `00100` ($0,009$) e `00001` ($0,001$), são unidos no nó interno $N_1$ com peso $0,010$.
2. **Combinação 2:** Une-se $N_1$ ($0,010$) ao símbolo `01000` ($0,015$), resultando no nó $N_2$ com peso $0,025$.
3. **Combinação 3:** Une-se $N_2$ ($0,025$) ao símbolo `10000` ($0,025$), gerando o nó $N_3$ com peso $0,050$.
4. **Combinação 4:** Une-se $N_3$ ($0,050$) ao símbolo `00010` ($0,050$), gerando o nó $N_4$ com peso $0,100$.
5. **Combinação 5:** Une-se $N_4$ ($0,100$) ao símbolo de maior frequência `00000` ($0,900$), formando a raiz da árvore binária com peso $1,000$.

![Figura 1](img/Algo_Huffman.jpeg)
*Figura 1: Árvore de Huffman, códigos de prefixo e ganho de compressão da telemetria no SCADA-Core.*

### 3.2 Avaliação de Desempenho e Economia de Banda (Setor 100)

* **Entropia Teórica de Shannon ($H(S_{\text{ISA}})$):**

$$H(S_{\text{ISA}}) = -\sum_{i=1}^{6} P(s_i) \log_2 P(s_i) \approx 0,6480 \text{ bits/símbolo}$$

* **Comprimento Médio da Palavra-Código ($L_{\text{ISA}}$):**

$$L_{\text{ISA}} = (0,90 \cdot 1) + (0,05 \cdot 2) + (0,025 \cdot 3) + (0,015 \cdot 4) + (0,009 \cdot 5) + (0,001 \cdot 5) = 1,1850 \text{ bits/símbolo}$$

* **Taxa de Economia de Banda (Compressão vs. 5 bits fixos):**

$$\text{Redução de Banda} = \left( 1 - \frac{L_{\text{ISA}}}{L_{\text{fixo}}} \right) \times 100\% = \left( 1 - \frac{1,1850}{5} \right) \times 100\% = 76,30\%$$

---

## 4. Modelo Probabilístico 2: Telemetria Embarcada do Visão-AGV (8 Estados)

No rádio sem fio do **Visão-AGV**, os 8 símbolos operacionais ($S_{\text{AGV}}$) apresentam a seguinte distribuição em um turno produtivo de $10.000$ pacotes:

| Símbolo AGV | Descrição Operacional e Tag Associada | Frequência ($N=10.000$) | Probabilidade $P(s_i)$ | Comprimento $l(s_i)$ |
| :--- | :--- | :---: | :---: | :---: |
| `NAV_OK` | Navegação Nominal sobre Trilha (`CAM-101`) | $6.200$ | $0,620$ | $1\text{ bit}$ |
| `FOLLOW_OP` | Modo *Follow-Me* Seguindo Operador (`CAM-102`) | $1.600$ | $0,160$ | $2\text{ bits}$ |
| `WAIT_CROSS` | Aguardando Semáforo em Cruzamento (Rede de Petri) | $900$ | $0,090$ | $3\text{ bits}$ |
| `RRT_DEV` | Desvio Local de Obstáculo Ativo (`RRT`) | $550$ | $0,055$ | $4\text{ bits}$ |
| `LOW_BAT` | Alerta de Bateria em Descarga (`BT-201`) | $350$ | $0,035$ | $5\text{ bits}$ |
| `OBST_WARN` | Obstáculo na Zona de Alerta LiDAR (`KD-Tree`) | $220$ | $0,022$ | $5\text{ bits}$ |
| `PKT_RETRY` | Retransmissão de Pacote RF Wi-Fi | $130$ | $0,013$ | $6\text{ bits}$ |
| `EMG_STOP` | Parada Crítica de Emergência (`ESD-200`) | $50$ | $0,005$ | $6\text{ bits}$ |

* **Entropia de Shannon ($H(S_{\text{AGV}})$):** $1,7119\text{ bits/símbolo}$
* **Comprimento Médio de Huffman ($L_{\text{AGV}}$):** $1,7530\text{ bits/símbolo}$
* **Economia de Banda:** **$41,57\%$** contra codificação fixa de $3\text{ bits}$ e **$78,09\%$** contra alinhamento de $1\text{ byte}$ ($8\text{ bits}$).

---

## 5. Protocolo de Enquadramento e Integração CLP/AGV $\leftrightarrow$ SCADA-Core

### 5.1 Estrutura do Pacote de Transmissão em Campo

Para transmissão via rede serial RS-485 ou soquete TCP/IP sem perda de sincronismo de bit, os dados comprimidos por Huffman são encapsulados no quadro determinístico abaixo:

```
+------------------+-------------------+--------------------+--------------------+
| Header (8 bits)  | Length (8 bits)   | Huffman Payload    | CRC-16 (16 bits)   |
| 0xA5 (Start Byte)| Tamanho (Bits/Sym)| Bits Codificados   | Verificação Erro   |
+------------------+-------------------+--------------------+--------------------+
```

### 5.2 Algoritmo de Processamento, Integridade CRC-16 e Redundância SIS

* **Codificação no CLP / Embarcado AGV:** A cada ciclo de varredura (*scan cycle*), o controlador lê as entradas digitais, mapeia o símbolo na tabela *hash* $\mathcal{O}(1)$ do dicionário de Huffman, empacota o *bitstream* com o cabeçalho `0xA5` e anexa o *checksum* polinomial **CRC-16/MODBUS** (polinômio gerador $G(x) = x^{16} + x^{15} + x^2 + 1$, reflexo `0xA001`).
* **Decodificação Determinística no Servidor SCADA:** O servidor percorre a árvore de Huffman em memória RAM bit a bit. Por ser um código livre de prefixo, a decodificação é determinística em $\mathcal{O}(B)$, onde $B$ é o total de bits do *payload*.
* **Integridade contra Ruído Eletromagnético (EMI) e Segurança Funcional:** Em códigos de comprimento variável, a inversão de um único bit (*bit-flip*) por interferência de inversores de frequência pode causar perda de sincronismo de símbolo. Se o quadro recebido falhar na verificação **CRC-16** ou não corresponder a uma folha válida no comprimento esperado, a rotina de segurança **descarta imediatamente o quadro corrompido**, incrementa o contador de diagnóstico de link e **mantém o último estado seguro conhecido (*Fail-Safe Hold*)** com alerta visual na IHM do operador.

---

## 6. Escopo e Limitações do Modelo

1. **Sensibilidade a Erros de Bit Sem Enquadramento:** Diferente de palavras fixas, um bit invertido no *payload* de Huffman propaga erro nos símbolos subsequentes do mesmo pacote. Por isso, o particionamento em quadros curtos protegidos por **CRC-16** é obrigatório em ambiente industrial.
2. **Estacionariedade das Probabilidades:** O dicionário estático assume que a distribuição $P(s_i)$ é conhecida a priori. Durante paradas programadas de manutenção ou comissionamento, a frequência de alarmes sobe, reduzindo a taxa de compressão (nunca excedendo $\max l(s_i) = 5\text{ a }6\text{ bits}$).

---

## 7. Referências Técnicas

1. HUFFMAN, D. A. A Method for the Construction of Minimum-Redundancy Codes. **Proceedings of the IRE**, v. 40, n. 9, p. 1098-1101, 1952.
2. COVER, T. M.; THOMAS, J. A. **Elements of Information Theory**. 2nd ed. Hoboken: Wiley-Interscience, 2006.
3. MODBUS ORGANIZATION. **MODBUS over Serial Line Specification and Implementation Guide V1.02** (CRC-16 Specification). 2006.
