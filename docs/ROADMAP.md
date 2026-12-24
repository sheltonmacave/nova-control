# Nova Control — Development Roadmap

**Objetivo:** MVP funcional (`v0.1`) para o **GameSir T4 Nova Lite** no Windows  
**Estimativa inicial:** 7–14 dias (tarefas pequenas e verificáveis)  
**Estado atual:** **v0.2 concluída!** (Fases 1–6 + melhorias inspiradas na análise técnica do `NovaHub`)

---

## 1. Âmbito Real do Projeto (Validado na Fase 1)

Com base no diagnóstico real ao **GameSir T4 Nova Lite** (por cabo USB e por dongle 2.4 GHz, documentado em [TECHNICAL_FEASIBILITY_REPORT.md](./TECHNICAL_FEASIBILITY_REPORT.md)):

### O que a app é capaz de fazer (v0.1)
- **Deteção automática e Device Explorer:** Identificar o comando (`VID_3537`, `PID_1040` ativo / `PID_2106` dongle em repouso) tanto por cabo USB como pelo dongle 2.4 GHz.
- **Monitorização de inputs em tempo real:** Leitura de botões, D-pad, gatilhos e analógicos via `xinput1_4.dll` (sem driver adicional).
- **Controlo de vibração:** Ajuste 0–100% e motores esquerdo/direito independentes via `XInputSetState`.
- **Deadzones, curvas de resposta, remapping e turbo:** Implementados por software usando a camada virtual **ViGEmBus** (já instalada no sistema).
- **Perfis automáticos por jogo:** Deteção do jogo em primeiro plano e aplicação automática de configurações guardadas localmente (JSON).

### O que a app NÃO é capaz de fazer (sem engenharia reversa da `0xFF7A`)
- **Percentagem exata da bateria:** Via XInput, mesmo pelo dongle 2.4 GHz, o comando reporta apenas `WIRED / FULL`. A interface proprietária `0xFF7A` não respondeu a pedidos genéricos e fica adiada para **P3**.
- **Gravar definições na memória do comando:** As alterações feitas na app não persistem no hardware; se a app fechar ou o comando for usado noutro dispositivo, volta ao padrão.
- **Alterar firmware ou polling rate:** Sem protocolo `0xFF7A` documentado, não é possível configurar o firmware nem fazer alterações de polling rate.

---

## 2. Riscos Reais e Mitigações

| Risco | Impacto | Mitigação no Projeto |
| --- | --- | --- |
| **App precisa de correr em segundo plano** | As personalizações só se aplicam com a app aberta no PC | Iniciar minimizada na bandeja do sistema (system tray) e recuperar automaticamente de desconexões |
| **Bloqueio por anti-cheat em jogos competitivos** | Jogos online podem bloquear ou sinalizar drivers virtuais (`ViGEmBus`) ou macros | Incluir um **Modo Passivo** (desativa a camada virtual e mantém apenas monitorização) |
| **Perda de tempo em engenharia reversa (`0xFF7A`)** | Atraso no lançamento do MVP | Bateria percentual e controlo de firmware movidos para **P3 (pós-v0.1)** |
| **Bloqueio/danos no comando (*brick*)** | Inutilização do hardware | **Nulo na v0.1** — a app não envia pacotes proprietários arbitrários nem altera firmware |

---

## 3. Fases de Desenvolvimento

### Fase 1 — Discovery & Feasibility *(Dia 1–2)* — **Concluída**
- [x] Identificar o comando e interfaces (cabo USB + dongle 2.4 GHz).
- [x] Investigar USB/HID (`0xFF7A`) e XInput (`xinput1_4.dll`).
- [x] Confirmar capacidades de leitura, vibração e presença do `ViGEmBus`.
- [x] Elaborar matriz de viabilidade.
- **Entrega:** [TECHNICAL_FEASIBILITY_REPORT.md](./TECHNICAL_FEASIBILITY_REPORT.md)

### Fase 2 — Foundation & Architecture *(Dia 2–3)* — **Concluída**
- [x] Verificar/instalar toolchain Rust (`rustup`, `rustc`, `cargo`) e Windows SDK (`10.0.19041.0` / `10.0.22621.0`).
- [x] Configurar projeto **Tauri 2 + React + TypeScript + Rust**.
- [x] Criar módulo modular de comunicação com dispositivos (`src-tauri/src/devices/` — XInput).
- [x] Preparar gestão de configurações locais (`src-tauri/src/config/` — JSON).
- [x] Verificar compilação frontend (`npm run build`) e backend (`cargo check` sem erros).
- **Entrega:** Aplicação desktop funcional no Windows.

### Fase 3 — Device Explorer *(Dia 3–5)* — **Concluída**
- [x] Deteção automática de ligação/desligação (cabo e dongle, ~500 ms).
- [x] Identificação do dispositivo (`VID:PID`, modo de ligação e presença da interface `0xFF7A` via SetupAPI).
- [x] Monitorização visual de inputs em tempo real (~60 Hz: botões, D-pad, gatilhos `LT/RT`, analógicos `LS/RS` com `L3/R3`).
- [x] Estado disponível (informação XInput reportada, bateria honesta e testes de vibração L/R).
- **Entrega:** Dashboard de dispositivo.

### Fase 4 — Control & Customisation *(Dia 5–9)* — **Concluída**
- [x] Controlo/teste de vibração (0–100%, intensidade master + motor esquerdo e direito).
- [x] Integração com `ViGEmBus` (`vigem-client 0.1.4`) com alternância segura entre Modo Passivo e Virtual Ativo.
- [x] Deadzones radiais e curvas de resposta para analógicos e deadzone de gatilhos.
- [x] Remapping de botões (com presets `Swap A↔B`, `Swap X↔Y`) e turbo por software (`4–25 Hz`).
- [x] Pré-visualização **Raw vs Processed** no visualizador do comando.
- **Entrega:** Primeiras funcionalidades de controlo operacionais.

### Fase 5 — Profiles & Automation *(Dia 9–11)* — **Concluída**
- [x] Criar, editar, duplicar, eliminar e guardar perfis localmente (`config.json`).
- [x] Associar perfis a executáveis de jogos no Windows (`executable`).
- [x] Deteção de janela em primeiro plano em Rust (`automation/mod.rs`) e aplicação automática (`autoSwitchEnabled`).
- **Entrega:** Profile Manager.

### Fase 6 — QA & Release *(Dia 11–14)* — **Concluída**
- [x] Testes unitários do motor de processamento (`cargo test --lib`: `6 passed; 0 failed`).
- [x] Build de produção frontend (`tsc && vite build`) e backend otimizado (`release` com LTO).
- [x] Empacotamento e instaladores Windows (`.exe` NSIS **1.45 MiB** e `.msi` WiX **2.12 MiB**).
- [x] Documentação e scripts de dev/release (`README.md`, `scripts/dev.ps1`, `scripts/build-release.ps1`).
- **Entrega:** **Nova Control v0.1**

---

## 4. Prioridades do Produto

| Prioridade | Funcionalidade | Estado / Nota |
| --- | --- | --- |
| **P0** | Device detection e overview | Viável — confirmado via XInput + `VID_3537` |
| **P0** | Input monitoring | Viável — confirmado via `XInputGetState` |
| **P1** | Vibration control | Viável — confirmado via `XInputSetState` |
| **P1** | Deadzones e response curves | Viável via `ViGEmBus` (já instalado) |
| **P1** | Button remapping | Viável via `ViGEmBus` |
| **P2** | Turbo e macros | Viável via `ViGEmBus` (usar com cautela online) |
| **P2** | Game profiles | Viável — monitorização de processo + JSON local |
| **P3** | Battery monitoring avançado | Adiado — requer protocolo `0xFF7A` |
| **P3** | Firmware-level control | Adiado — requer protocolo `0xFF7A` |

---

## 5. Critérios para Considerar o MVP (`v0.1`) Concluído

- Deteta corretamente o **GameSir T4 Nova Lite** (cabo USB e dongle 2.4 GHz).
- Apresenta informações reais do dispositivo sem inventar dados não suportados.
- Não interfere com o funcionamento normal do comando (e oferece Modo Passivo).
- Implementa todas as funcionalidades **P0**.
- Pelo menos parte das funcionalidades **P1** estão comprovadamente operacionais.
- Guarda configurações localmente.
- Recupera corretamente de desconexões.
- Possui instalador Windows.
