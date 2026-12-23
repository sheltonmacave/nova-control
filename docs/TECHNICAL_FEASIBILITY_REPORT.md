# Nova Control — Technical Feasibility Report (Fase 1)

**Dispositivo alvo:** GameSir T4 Nova Lite  
**Sistema de teste:** Windows (PC local)  
**Estado:** Fase 1 concluída (cabo USB + dongle 2.4 GHz emparelhado)

---

## 1. Interfaces Descobertas no Hardware

### 1.1 Dongle 2.4 GHz (em repouso / sem comando emparelhado)
- **VID / PID:** `0x3537` / `0x2106`
- **Strings USB:** Manufacturer `'Zikway'`, Product `'HID zkm'`
- **Interface HID exposta:**
  - `UsagePage = 0xFF7A`, `Usage = 0x0001` (Vendor-defined)
  - Relatórios: `Input = 65 bytes`, `Output = 65 bytes`, `Feature = 0 bytes`
- **XInput:** Slots `0–3` devolvem código `1167` (`ERROR_DEVICE_NOT_CONNECTED`) enquanto o comando não está ativo.

### 1.2 Modo Ativo (Cabo USB e Dongle 2.4 GHz emparelhado)
- **VID / PID:** `0x3537` / `0x1040` (em ambos os modos, o dongle re-enumera de `0x2106` para `0x1040` ao emparelhar)
- **Strings USB:** Manufacturer `'2.4G'`, Product `'XBOX 360 For Windows'`
- **Dispositivo composto (`usbccgp`) com 3 interfaces:**
  1. **`MI_00`** — `Controlador Xbox 360 para Windows` (`XnaComposite` / `xusb22`, XInput Slot 0 ativo).
  2. **`MI_01`** — HID composto:
     - `COL01`: Teclado HID (`UsagePage = 0x0001`, `Usage = 0x0006`, `In = 9`, `Out = 2`)
     - `COL02`: Consumer Control (`UsagePage = 0x000C`, `Usage = 0x0001`, `In = 3`)
  3. **`MI_02`** — Interface HID proprietária (`UsagePage = 0xFF7A`, `Usage = 0x0001`, `In = 65`, `Out = 65`, `Feat = 0`).
     - Abertura com `GENERIC_READ | GENERIC_WRITE` **bem-sucedida sem privilégios de administrador**.

---

## 2. Testes Realizados (Evidência Empírica)

| Teste | API / Interface | Resultado observado |
| --- | --- | --- |
| Leitura de estado | `xinput1_4.dll` (`XInputGetState`) | **Sucesso** (Slot 0 conectado, botões/eixos/gatilhos lidos) |
| Capacidades | `xinput1_4.dll` (`XInputGetCapabilities`) | **Sucesso** (`Type=1`, `SubType=1`, `Flags=0x0010`, `VibSupport=(L=255, R=255)`) |
| Vibração | `xinput1_4.dll` (`XInputSetState`) | **Sucesso** (retorno `0`, controlo independente L/R) |
| Bateria (XInput) | `xinput1_4.dll` (`XInputGetBatteryInformation`) | **Limitado** (`Type=1 WIRED`, `Level=3 FULL` tanto por cabo como pelo dongle 2.4 GHz — o dongle emula comando com fios no Windows) |
| Leitura/Escrita `0xFF7A` | `MI_02` (`CreateFileW` + `WriteFile`/`ReadFile`) | Abre em R/W e aceita escrita de 65 bytes; sem resposta ao comando `[00 01 01 ...]` |
| Driver virtual | PnP (`Nefarius Virtual Gamepad Emulation Bus`) | **Já instalado** no sistema (`ViGEmBus`) |

---

## 3. Matriz de Viabilidade (MVP v0.1)

| Funcionalidade | Prioridade | Viabilidade | Estratégia Técnica |
| --- | --- | --- | --- |
| Deteção de dispositivo e overview | P0 | **Alta (Confirmada)** | XInput + enumeração HID/USB (`VID_3537`) |
| Monitorização de inputs em tempo real | P0 | **Alta (Confirmada)** | Polling `XInputGetState` (não intrusivo) |
| Controlo de vibração (teste / perfil) | P1 | **Alta (Confirmada)** | `XInputSetState` (motores L/R separados) |
| Deadzones e curvas de resposta | P1 | **Alta** | Leitura XInput + saída via **ViGEmBus** (já instalado) |
| Button remapping | P1 | **Alta** | Leitura XInput + mapeamento via **ViGEmBus** |
| Turbo e macros | P2 | **Alta** | Temporização em software + **ViGEmBus** |
| Perfis por jogo (automático) | P2 | **Alta** | Monitorização de processo ativo no Windows + JSON local |
| Bateria percentual exata | P3 | **Adiada (Protocolo desconhecido)** | Exige engenharia reversa da interface `0xFF7A` (não bloqueia v0.1) |
| Escrita/configuração interna no firmware | P3 | **Adiada (Protocolo desconhecido)** | Exige engenharia reversa da interface `0xFF7A` (não bloqueia v0.1) |

---

## 4. Riscos Reais e Decisão de Âmbito

1. **Protocolo `0xFF7A` não documentado:** Não bloquear o MVP em engenharia reversa. Manter bateria percentual e configuração persistente no firmware em **P3** (futuro).
2. **Camada virtual (`ViGEmBus`) e jogos online:** O ViGEmBus já está instalado. Para jogos competitivos com anti-cheat estrito, a app deve ter um **modo passivo (apenas monitorização/perfis sem emulação virtual)** selecionável pelo utilizador.
3. **Pré-requisitos para a Fase 2 (Tauri 2 + React + TypeScript + Rust):**
   - `git`, `node`, `npm` e `python` já estão instalados.
   - `rustc` / `cargo` ainda não estão presentes no `PATH` — será necessário instalar o Rust (`rustup`) para compilar Tauri 2.

---

## 5. Próximo Passo Recomendado

Avançar para a **Fase 2 — Foundation & Architecture**:
- Decidir se instalamos o Rust (`rustup`) para iniciar a estrutura **Tauri 2 + React + TypeScript + Rust** (como no roadmap), ou se preferes validar primeiro o comando também pelo **dongle 2.4 GHz ligado** antes de fechar a Fase 1.
