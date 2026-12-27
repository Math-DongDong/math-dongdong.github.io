# 정수와 유리수 협동 디펜스 (모바일 최적화 실시간 협동형) 설계 및 구현 초안

> **문서 목적**: [plus_minus.html](file:///c:/Users/jjes0/OneDrive/Desktop/VibeCoding/math-dongdong.github.io/pages/middleschool/1/plus_minus.html) (덧셈·뺄셈 4단계)과 [multiply_divide.html](file:///c:/Users/jjes0/OneDrive/Desktop/VibeCoding/math-dongdong.github.io/pages/middleschool/1/multiply_divide.html) (곱셈·나눗셈 6단계)의 문제 생성 및 난이도 체계를 결합하여, **랜덤으로 만난 3인(부족하면 2인) 팀이 계산 문제를 풀어 모은 포인트로 영웅을 소환·강화하고 스킬을 써서, 길을 도는 몬스터가 쌓이지 않게 막는 모바일 최적화 협동 디펜스 게임**을 구현하기 위한 설계 초안입니다.

---

## 1. 구현 파일 및 프로젝트 전체 파일 지도

### 1-1. 신규 생성 대상 파일
- **메인 게임 페이지 (단일 HTML 파일)**:
  - `pages/middleschool/1/rational_coop_defense.html`
  - **참고 원본**:
    - 문제 생성·분수 렌더링·힌트·키패드 로직: `pages/middleschool/1/plus_minus.html`, `pages/middleschool/1/multiply_divide.html`
    - 랜덤 팀 배정·재접속 유예: `pages/middleschool/game/integer_halligalli.html` (`attemptMatch`, `isActiveWaiter`, `matchLock`, `applyAbsences`)
    - 실시간 방 제어·진행 구조: `assets/template/firebase/유형B-빠른입장형.html` + `assets/template/firebase/유형C-실시간대전형.html` (학생 인증 및 대시보드 결합)
  - **작성 규칙 준수**: `.agents/rules/html-guide.md` (HTML5 표준, `<meta name="viewport">`, `#FFFFFF` 기반 깔끔한 UI, Bootstrap 5 CDN, 커스텀 CSS는 `<head>` 내 `<style>`, JS는 `<body>` 최하단 `<script type="module">`)

### 1-2. 수정 또는 연동이 필요한 기존 파일
| 파일 경로 | 용도 / 수정 내용 |
|---|---|
| `js/firebase-config.js` | 실시간 전투용 RTDB 인스턴스 연결 (전용 RTDB 추가 시 `export` 추가, 또는 기존 RTDB 경로 분리 사용) |
| `pages/admin/account_manager.html` | 신규 RTDB를 쓰는 경우 `RTDBS` 배열에 추가 후 관리자 `[권한 동기화]` 실행 |
| `js/navbar.js` | `NAVBAR_DATA.middleschool.menu` 중 `"중1 수학"` `items`에 `{ "name": "유리수 협동 디펜스", "path": "pages/middleschool/1/rational_coop_defense.html" }` 추가 |
| `sitemap.xml` | 신규 URL 등록 (선택) |

### 1-3. 게임 페이지(`pages/middleschool/1/rational_coop_defense.html`)에서 불러올 공용 모듈 및 경로

> **상대 경로 기준**: `pages/middleschool/1/rational_coop_defense.html`에서 루트까지는 `../../../` 입니다.

1. **스타일시트 (`<head>`)**:
   - 파비콘: `../../../assets/images/mainPage/동동이.jpg`
   - Bootstrap 5.3.2 CSS + Bootstrap Icons 1.11.1 CDN
   - 공용 CSS: `../../../css/navbar.css`, `../../../css/dashboard.css`
2. **일반 스크립트 (`<head>` / `<body>`)**:
   - Bootstrap Bundle JS (5.3.2)
   - SheetJS (엑셀 다운로드용, `plus_minus.html`과 동일): `https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js`
   - 네비게이션바: `../../../js/navbar.js`
   - 대시보드 헤더: `../../../js/dashboard-header.js?v=4.2` (`data-title="유리수 협동 디펜스 대시보드"`, `data-export="true"`, `data-select-id="admin-room-select"`)
3. **ES Module Imports (`<script type="module">`)**:
   - `../../../js/firebase-config.js` → `db as fsdb`, 실시간 전투용 RTDB 인스턴스(`db`)
   - `../../../js/room-auth.js?v=4.5` → `renderRoomEntrance`, `customAlert`, `customConfirm`, `customPrompt`, `promptRoomMode`, `showPinResetModal`, `isValidRtdbKey`, `rememberEntrance`, `getRoomDeviceTag`, `rerollRoomNickname`, `escapeHtml`, `safeNumber`
   - `../../../js/game-kit.js?v=4.7` → `rtdbRoom`, `renderGuestApproval`, `bindDeleteRoomButton`, `bindStudentIdToggle`, `statusBadge`, `buildSidMap`, `heartbeatStatus`
   - Firebase SDK `12.16.0` (`firebase-database.js`, `firebase-firestore.js`)

---

## 2. 난이도 연계 및 협동 디펜스 게임 메커니즘

### 2-1. 기존 두 게임의 난이도 그대로 이식 (총 10단계 → 웨이브 매핑)

방 생성 시 교사가 **출제 범위(`topicMode`)**를 선택할 수 있게 하여 수업 진도에 맞춰 활용합니다.
- **모드 1: 덧셈·뺄셈 디펜스** (`plus_minus.html` Lv.1~4 기반 — 총 4웨이브 + 최종 보스)
- **모드 2: 곱셈·나눗셈 디펜스** (`multiply_divide.html` Lv.1~6 기반 — 총 6웨이브 + 최종 보스)
- **모드 3: 정수와 유리수 총력전** (모드 1 + 모드 2 통합 — 총 10웨이브)

| 웨이브 | 원본 출처 & 레벨 | 출제 내용 (원본 코드 그대로 활용) | 등장 몬스터 (컨셉) | 정답 포인트 / 특수 효과 |
|---|---|---|---|---|
| **Wave 1** | `plus_minus` Lv.1 | 정수의 덧셈 (`a + b`) | 슬라임 부대 | `10P` |
| **Wave 2** | `plus_minus` Lv.2 | 덧셈과 뺄셈 (`a - (+b)`) | 고블린 척후병 | `12P` |
| **Wave 3** | `plus_minus` Lv.3 | 음수의 덧셈·뺄셈 (`a - (-b)`) | 뼈다귀 전사 | `15P` |
| **Wave 4** | `plus_minus` Lv.4 | 유리수(분수) 덧셈·뺄셈 | **부호 마법사 (중간보스)** | `20P` (분수 보너스 포함) |
| **Wave 5** | `multiply_divide` Lv.1 | 정수의 곱셈 (`a × (-b)`) | 오크 돌격대 | `15P` |
| **Wave 6** | `multiply_divide` Lv.2 | 유리수(분수) 곱셈 | 그림자 궁수 | `18P` |
| **Wave 7** | `multiply_divide` Lv.3 | 거듭제곱 (`(-2)³` vs `-2³`) | **거듭제곱 골렘** | `20P`, 부호 함정 문제는 **포인트 2배** |
| **Wave 8** | `multiply_divide` Lv.4 | 나눗셈과 역수 (`÷` → `× 역수`) | 역수 드레이크 | `22P` |
| **Wave 9** | `multiply_divide` Lv.5 | 곱셈·나눗셈 혼합 계산 | 다크 나이트 | `25P` |
| **Wave 10** | `multiply_divide` Lv.6 | 사칙연산 종합 | **마왕 (최종 보스)** | `30P`, 합동 메테오로 실드 파괴 (제한 시간 내 처치) |

> **복습 문제 혼합 규칙 (원본 유지)**: `plus_minus.html`과 `multiply_divide.html`의 `if (level > 1 && Math.random() < 0.4)` 로직처럼, 현재 웨이브 난이도(60%)와 이전 웨이브 복습 문제(40%)를 섞어 출제해 하위권 학생도 팀에 기여할 수 있게 합니다.

### 2-2. 팀 구성 — 기본 3인, 부족하면 2인 랜덤 배정

`integer_halligalli.html`의 대기열 매칭을 이식합니다. 교사가 `[▶ 디펜스 시작]`을 누르면 대기 중인 학생부터 자동으로 팀이 만들어집니다.

**활성 대기자**는 화면을 보고 있고(`visible`) 생존 신호가 25초 이내인 학생입니다.

| 활성 대기자 | 처리 |
|---|---|
| 5명 이상 | 즉시 랜덤 3인 팀 생성 |
| 4명 | 5번째 학생을 30초 기다린 뒤 **2인 + 2인**으로 편성 (3인 + 1인이 되지 않게 함) |
| 3명 | 즉시 3인 팀 생성 |
| 2명 | 30초 기다린 뒤 2인 팀 생성 |
| 1명 · **혼자하기 허용 꺼짐** (기본값) | 다른 학생이 올 때까지 계속 대기 |
| 1명 · **혼자하기 허용 켜짐** | 먼저 30초 동안 팀원을 탐색하고, 아무도 없으면 자동으로 혼자 시작 |

- **중간 합류 없음**: 한 번 시작한 팀에는 새 팀원을 넣지 않습니다. 모든 학생은 Wave 1부터 시작합니다. 연결이 끊긴 **원래 팀원**의 재접속만 허용합니다.
- **혼자하기 허용**: 교사 대시보드 스위치(`settings.allowSolo`)로 진행 중에도 켜고 끌 수 있습니다. 이미 30초 넘게 기다린 학생이 있을 때 켜면 바로 혼자 시작하고, 꺼도 진행 중인 1인 게임은 유지됩니다.
- 혼자 시작한 뒤 다른 학생이 와도 합치지 않습니다. 팀원이 모두 나가 1명만 남은 팀은 이 설정과 관계없이 끝까지 진행합니다.
- 대기 화면에 `팀원을 찾는 중… 18초`처럼 남은 탐색 시간을 표시합니다.
- **할리갈리와 다른 점**: 4명·1명 처리는 새로 추가합니다. 협동전은 한 판이 길어 혼자 남은 학생이 오래 기다리게 되기 때문입니다.
- **그대로 쓰는 것**: 가장 오래 기다린 활성 대기자가 리더로 매칭, `matchLock` 트랜잭션, 매칭 직전 대기열 재확인, 직전 팀원 되도록 피하기(`lastTeammates`).
- 한 판이 끝나면 대기실로 돌아가 다시 랜덤 배정됩니다.

### 2-3. 접속 중인 팀원 수 비례

- `activeCount` = 현재 팀에 접속 중인 인원 (1~3).
- **일반 몬스터·보스 HP = 1인 기준 HP × `activeCount`**. 예: 1인 기준 100이면 3인 300, 2인 200.
- HP는 **몬스터가 등장하는 순간**의 인원으로 정합니다. 인원이 바뀌면 다음에 등장하는 몬스터부터 적용합니다.
- 보스는 전투가 길므로 예외로, 인원이 바뀌면 `남은 HP`와 `최대 HP`에 같은 비율(`새 인원 / 이전 인원`)을 곱해 남은 비율을 유지합니다.
- 끊긴 학생은 **15초 유예** 뒤 인원에서 제외하고, 돌아오면 다시 포함합니다. 제외된 학생의 영웅은 필드에 남습니다.
- 몬스터 수, 등장 간격, 패배 기준(40마리)은 인원과 관계없이 같습니다.

### 2-4. 전장 규칙 — 운빨 디펜스 방식

- 가운데 **사각형 필드 1개**(6×3칸)에 팀 공용으로 영웅을 배치하고, 몬스터는 필드 둘레 길을 계속 돕니다.
- 성벽은 없습니다. **필드에 몬스터가 40마리 쌓이면 패배**, 마지막 웨이브 보스를 잡으면 승리입니다.
- 캐릭터·배경은 직접 만든 SVG를 사용합니다 (기존 상용 게임의 이미지 사용 금지).

1. **정답 → 포인트 획득**
   - **획득량**: `출제된 문제 단계의 포인트 × 콤보 배율(1 + min(combo, 10) × 0.1)`을 반올림하고, 3초 이내 정답이면 `+5P`. 복습 문제는 그 문제 단계의 포인트를 받습니다.
   - 포인트는 **개인 소유**이고, 시작할 때 `30P`를 지급해 바로 1회 소환할 수 있습니다.
   - 정답이 몬스터를 직접 공격하지는 않습니다. 공격은 영웅과 스킬이 맡습니다.
   - 정답 즉시 `+12P`가 포인트 표시로 날아가는 효과를 보여줍니다.
2. **포인트 사용처**

   | 버튼 | 비용 | 효과 |
   |---|---|---|
   | 🎲 소환 | `30P` | 빈칸에 랜덤 영웅 등장 (일반 70% / 희귀 22% / 영웅 7% / 전설 1%) |
   | ⬆️ 강화 | `50P` | 팀 전체 영웅 공격력 +10% (팀 공용, 최대 10회) |
   | ☄️ 합동 메테오 | 1인당 `40P` | 접속 중인 팀원이 모두 내면 발동 |
   | 🧹 긴급 제거 | `60P` | 몬스터 28마리(70%) 이상일 때 `강화` 자리에 표시, 일반 몬스터 3마리 제거 (보스 제외) |

   - 같은 등급·같은 종류 3명이 모이면 자동으로 합쳐져 다음 등급의 랜덤 영웅이 됩니다. 팀원이 뽑은 영웅과도 합쳐집니다.
   - 포인트가 부족하거나 빈칸이 없으면 버튼을 비활성화하고 포인트를 쓰지 않습니다.
3. **합동 메테오 (협동 핵심)**
   - 각자 자기 몫 `40P`를 한 번씩만 낼 수 있어, 한 명이 다른 팀원 몫을 대신 낼 수 없습니다.
   - **누가 냈는지 표시**:
     - 상단 팀원 이름표: 낸 사람은 자기 색으로 채워지고 `☄️`가 붙으며, 안 낸 사람은 테두리만 보입니다.
     - 누군가 내는 순간 전장에 `☄️ 사자 준비 완료! 토끼를 기다리는 중` 알림을 약 2초간 띄웁니다.
     - 아직 안 낸 사람: 다른 팀원이 내면 메테오 버튼이 깜빡입니다. 포인트가 모자라면 `15P 부족`으로 표시합니다.
     - 이미 낸 사람: 버튼이 `✔ 준비 완료 2/3`으로 바뀌고 다시 누를 수 없습니다.
     - 발동하면 `☄️ 합동 메테오!`와 함께 팀원 이름을 모두 보여주고 이름표를 초기화합니다.
   - 낸 포인트는 웨이브가 바뀌어도 발동할 때까지 유지되며 취소할 수 없습니다. 본인이 끊겼다 돌아와도 유지됩니다.
   - 필드의 모든 몬스터에게 현재 HP의 20% 피해를 줍니다. 보스 실드는 합동 메테오로만 깎입니다.
   - 포인트를 내지 않은 팀원이 이탈해 인원에서 빠지면, 남은 팀원이 모두 냈는지 다시 확인합니다. 혼자하기에서는 본인의 `40P`만으로 발동합니다.
4. **오답 → 페널티 + 힌트**
   - 개인 탈락은 없습니다. 콤보 초기화 + **몬스터 1마리 추가 등장** + 1.5초 입력 잠금. 모은 포인트는 깎지 않습니다.
   - `currentHint` / `currentSignHint` / `currentPowerHint`를 정답을 맞힐 때까지 전장 하단에 겹쳐 표시합니다.

> 위 수치(획득·사용 포인트, 40마리, 소환 확률 등)는 시작값입니다. 1인·2인·3인으로 시험한 뒤 조정합니다.

### 2-5. 캐릭터·효과 에셋 (제작 완료)

위치: `assets/images/rational_coop_defense/` (게임 페이지 기준 `../../../assets/images/rational_coop_defense/`). 배경이 투명한 정사각형 SVG이며 `<img>`로 불러옵니다. 외부 글꼴이나 이미지는 쓰지 않습니다.

**영웅 (`heroes/`)** — 파일 이름의 앞부분이 등급입니다. `heroes.*.kind`에는 등급을 뺀 이름(`plus_swordsman`)을 저장합니다.

| 등급 | `grade` | 파일 |
|---|---|---|
| 일반 | 0 | `common_plus_swordsman` 덧셈 검사 · `common_minus_archer` 뺄셈 궁수 · `common_number_mage` 숫자 마법사 |
| 희귀 | 1 | `rare_times_dualblade` 곱셈 쌍검사 · `rare_divide_lancer` 나눗셈 창기사 · `rare_fraction_alchemist` 분수 연금술사 |
| 영웅 | 2 | `epic_power_pyromancer` 거듭제곱 화염술사 · `epic_reciprocal_ninja` 역수 닌자 |
| 전설 | 3 | `legend_absolute_guardian` 절댓값 수호기사 · `legend_zero_archmage` 영(0)의 대마법사 |

- 전설은 최고 등급이므로 더 합쳐지지 않습니다.
- 종류를 8종(전설 제외)으로 제한해, 합성 대기 영웅은 최대 16명(종류별 2명)입니다. 18칸 필드가 합성할 수 없는 영웅으로 쉽게 막히지 않습니다.
- 소유한 팀원의 색은 그림에 넣지 않았으므로 게임에서 CSS로 발밑에 표시합니다.

**몬스터 (`monsters/`)** — `w01_slime` · `w02_goblin` · `w03_skeleton` · `w04_sign_wizard`(중간보스) · `w05_orc` · `w06_shadow_archer` · `w07_power_golem`(중간보스) · `w08_reciprocal_drake` · `w09_dark_knight` · `w10_demon_king`(최종 보스)

- 일반 몬스터는 약 28px, 중간보스는 44px, 최종 보스는 56px로 표시합니다. 길 폭이 36px이므로 보스는 화면 밖으로 잘리지 않게 필드 쪽으로 겹쳐 배치합니다.

**효과 (`effects/`)** — 움직임이 없는 그림입니다. 이동·확대·사라짐은 CSS `transform`, `opacity`로 넣습니다.

| 파일 | 쓰는 때 | 크기 |
|---|---|---|
| `shot_{영웅 kind}` (10종) | 영웅 자동 공격. 예: `shot_minus_archer` | 26px |
| `hit_spark` / `defeat_puff` | 몬스터 피격 / 처치 | 30 / 34px |
| `spawn_portal` | 오답으로 몬스터 1마리 추가 등장 | 34px |
| `summon_common` · `summon_rare` · `summon_epic` · `summon_legend` | 등급별 소환 (영웅 뒤에 배치) | 64px, 전설 96px |
| `merge_star` / `upgrade_arrow` | 3명 합성 / 팀 강화 | 56 / 40px |
| `sweep_wind` | 긴급 제거 | 64px |
| `meteor` → `meteor_impact` | 합동 메테오 낙하 → 폭발 | 50~80 / 54px |
| `boss_shield` → `boss_shield_crack` | 보스 실드 → 절반 이하로 깎였을 때 | 보스의 1.5배 |
| `point_coin` | 포인트 획득·잔액 표시 | 24px |

- 발사체는 모두 오른쪽 방향으로 그렸습니다. 몬스터 쪽으로 회전하되, 숫자나 기호가 뒤집히는 `number_mage`, `fraction_alchemist`, `absolute_guardian`, `zero_archmage`는 회전하지 않습니다.
- `meteor`는 오른쪽 위에서 왼쪽 아래로 떨어집니다.
- 효과가 많을 때를 대비해 화면에 동시에 띄우는 발사체는 12개까지로 제한하고, `prefers-reduced-motion`이면 이동 효과를 생략합니다.

---

## 3. 모바일 최적화 UI/UX 설계 (핵심 요구사항)

중학교 교실에서 학생들이 스마트폰(세로 화면)으로 플레이할 때 **스크롤 없이 한 손/양손 엄지로 즉시 계산하고 공격**할 수 있도록 설계합니다.

### 3-1. `100dvh` 고정 레이아웃 (스크롤 Zero)

`height: 100dvh; overflow: hidden; display: flex; flex-direction: column;` 구조입니다. **전장만 `flex: 1 1 0; min-height: 170px; max-height: 380px`로 늘고 줄며**, 나머지 영역은 고정 높이입니다.

```
┌───────────────────────────────────┐
│ 4/10 0:28 [나☄️][사자☄️][토끼] 👾13/40 │  38px
├───────────────────────────────────┤
│ 👾 👾 👾 👾  → 몬스터가 도는 길      │
│ 👾 ┌───────────────────────────┐ │
│ 👾 │  🧙 ⚔️ ·  🏹 ·  ·           │ │  남는 높이 전부
│ 👾 │  ·  🧙 👑 ·  ⚔️ ·           │ │  (170~380px)
│ 👾 │  ·  🏹 ·  ·  ·  ·           │ │
│    └───────────────────────────┘ │
├───────────────────────────────────┤
│ 85P [🎲소환][⬆️강화][☄️메테오 2/3] │  46px
├───────────────────────────────────┤
│       (-2/3) + (+1/2) = ?         │
│       [ -1/6                  ]   │  106px
├───────────────────────────────────┤
│  [1]  [2]  [3]  [4]  [5]          │
│  [6]  [7]  [8]  [9]  [0]          │  176px (5×3)
│  [-]  [/]  [⌫]  [  확인    ]      │
└───────────────────────────────────┘
```

- 키패드를 4×4에서 **5×3**으로 바꿔 버튼 높이 48px를 지키면서 한 줄을 줄였습니다. `초기화`는 `⌫` 길게 누르기로 대신합니다.
- 상단 이름표는 접속 중인 팀원이며 영웅 발밑 색과 같습니다. `☄️`는 메테오 포인트를 낸 표시이고, 버튼의 `2/3`은 낸 인원입니다.
- 이름표에는 닉네임의 마지막 단어(최대 3글자)만 표시하고, 본인은 `나`로 표시합니다. 이름이 겹치면 색으로 구분합니다.
- **정지 목업 렌더링 결과** (스크롤·문제 잘림 없음, 실제 기기 확인은 구현 후 필요):

| 보이는 화면 크기 | 전장 높이 |
|---|---|
| 390×750 | 377px |
| 360×640 | 271px |
| 375×553 | 184px |

### 3-2. 모바일 터치 & 성능 최적화 세부 규칙
1. **시스템 키보드 차단**: `<input>` 태그를 쓰지 않고 `plus_minus.html`과 동일한 `div#input-box` + 커스텀 버튼 키패드를 사용해 모바일 OS 가상 키보드가 올라와 화면을 가리는 현상을 원천 차단합니다.
2. **엄지 터치 영역 확보**:
   - 키패드 버튼 최소 높이 `48px ~ 56px`, 버튼 간 간격 `gap: 6px`, `touch-action: manipulation` (더블탭 줌 방지), `user-select: none` 적용.
   - 하단 아이폰 홈 바 영역 침범 방지를 위해 키패드 컨테이너에 `padding-bottom: max(12px, env(safe-area-inset-bottom))` 적용.
3. **경량 GPU 애니메이션**:
   - 몬스터 위치는 DB에 쓰지 않고 `등장 시각(spawnAt)`과 서버 시각의 차이로 각 화면에서 계산합니다.
   - 무거운 `<canvas>` 루프 대신 SVG/이모지 몬스터 + CSS `@keyframes` (`transform`, `opacity`만 사용)로 타격 흔들림, 데미지 플로팅 텍스트, 투사체를 구현해 저사양 학생 폰에서도 60fps 유지 및 발열 방지.
4. **네비바 공간 절약**: 게임 진행 중(`#game-section` 활성 시)에는 네비바를 숨기고 38px 상태 바만 노출해 전장과 키패드 공간을 최대한 확보합니다.

---

## 4. Firebase 데이터베이스 구조 및 실시간 동기화 전략

학생별 성취도(정답률, 레벨별 정오답)는 **Firestore**에 남기고, 대기열과 팀별 몬스터·영웅·웨이브 상태는 **Realtime Database(RTDB)**에서 처리하는 하이브리드 구조(가이드북 **유형 C** 기반, 필요 시 빠른 입장 전용 `유형 D` 전환 가능)를 권장합니다.

### 4-1. Firestore 구조 (교사 대시보드 기록 · 인증 · 닉네임)
- **컬렉션 이름**: `FS_COLL = "rational_defense_records"` (`_records` 패턴으로 기존 Firestore 규칙 자동 적용)
- **하위 구조**:
  - `students/{nickname}`: 학번, 학교, 게스트 여부 (교사만 열람)
  - `nicknames/{nickname}`: 닉네임 중복 방지 빈 문서
  - `guests/{nickname}`: 게스트 승인 상태
  - `records/{nickname}` (게임 종료 또는 주기적 저장): 획득 포인트, 정답 수, 오답 수, 최대 콤보, `levelBreakdown` (Lv.1~10별 맞은/틀린 횟수) — **학번 키 금지(원칙 1)**

### 4-2. Realtime Database (RTDB) 구조 (`rooms/{roomCode}`)
> **연결 안내**: `js/firebase-config.js`에 디펜스용 RTDB 인스턴스를 연결하고 `rtdbRoom(db, { roomsPath: 'rooms', indexPath: 'room_index', linked: [{ fs: FS_COLL, subs: ['students', 'nicknames', 'guests', 'records'] }] })`로 관리합니다.

```json
{
  "status": "playing",
  "settings": { "topicMode": "all", "roomMode": "quick", "allowSolo": false },
  "matchLock": { "by": "용감한 사자", "until": 1700000003000 },
  "waiting": {
    "닉네임": { "ts": 1700000000000, "alive": 1700000000000, "visible": true, "last": ["파란 토끼"] }
  },
  "teams": {
    "teamId": {
      "createdAt": 1700000000000,
      "members": { "용감한 사자": { "color": 0 }, "파란 토끼": { "color": 1 }, "빠른 여우": { "color": 2 } },
      "away": { "빠른 여우": 1700000004000 },
      "battle": {
        "phase": "playing",
        "wave": 3,
        "maxWaves": 10,
        "waveEndsAt": 1700000045000,
        "activeCount": 3,
        "lastTickAt": 1700000002000,
        "monsters": { "m12": { "type": "skeleton", "hp": 145, "maxHp": 300, "spawnAt": 1700000000000 } },
        "heroes": { "c4": { "kind": "times_dualblade", "grade": 1, "owner": "용감한 사자" } },
        "points": { "용감한 사자": 85, "파란 토끼": 40, "빠른 여우": 12 },
        "upgrade": 2,
        "meteorPaid": { "용감한 사자": true },
        "recentActions": { "a1": { "nick": "용감한 사자", "type": "summon", "grade": 1, "ts": 1700000005000 } }
      }
    }
  },
  "players": {
    "닉네임": {
      "status": "online",
      "lastHeartbeat": 1700000000000,
      "currentTeam": "teamId",
      "lastTeammates": ["파란 토끼"],
      "earnedPoints": 340, "solved": 18, "wrong": 3, "maxCombo": 7
    }
  }
}
```

### 4-3. 동시 공격 충돌 방지 및 트래픽 최적화
1. **팀 단위 트랜잭션**: 포인트 적립·사용, 소환·합성, 메테오는 `rooms/{code}/teams/{teamId}/battle`에 `runTransaction`으로 처리합니다. 팀별로 나뉘어 한 곳을 동시에 고치는 인원은 최대 3명입니다. 포인트 차감과 효과 적용은 **같은 트랜잭션**에서 잔액을 확인한 뒤 처리해 이중 사용을 막습니다.
2. **웨이브 전환 1회 보장**: 트랜잭션 안에서 현재 `wave`를 확인한 뒤 다음 웨이브 또는 `victory`/`defeat`로 바꿉니다.
3. **전투 틱은 팀 리더 1명만**: 접속 중인 첫 번째 팀원이 `2초`마다 몬스터 등장과 영웅 자동 공격을 한 번에 처리합니다. `lastTickAt`이 5초 이상 멈추면 다음 팀원이 이어받고, 트랜잭션에서 `lastTickAt`을 다시 확인해 중복 처리를 막습니다.
4. **접속 인원 갱신**: `onDisconnect`로 `away`에 끊긴 시각을 남기고, 15초가 지나면 틱에서 `activeCount`를 줄입니다. 끊긴 학생은 메테오 조건에서도 제외합니다.
5. **일시정지**: 재개할 때 멈춘 시간만큼 `spawnAt`, `waveEndsAt`, `lastTickAt`을 뒤로 밀어 몬스터 위치와 남은 시간을 유지합니다.
6. **정리**: 끝난 팀은 개인 기록을 저장한 뒤 삭제하고, 랜덤 결과(소환·합성)는 트랜잭션 재실행 때 바뀌지 않도록 호출 전에 뽑아 둡니다.

---

## 5. 교사 대시보드 설계

기존 `plus_minus.html` / `multiply_divide.html`의 대시보드 장점을 그대로 살려 **실시간 전투 관제 + 수학 성취도 분석**을 동시에 제공합니다.

1. **상단 전투 관제판 (교실 TV/프로젝터 투사 최적화)**:
   - 팀별 카드로 팀원, 현재 웨이브, 몬스터 수(`13/40`), 접속 인원을 실시간 표시하고 위험한 팀(28마리 이상)을 강조
   - 대기 중인 학생 수와 진행 중인 팀 수 표시
   - 교사 제어 버튼: `[▶ 디펜스 시작]`, `[⏸️ 일시정지]`, `[⏹️ 전체 종료]`, **`혼자하기 허용` 스위치** (기본 꺼짐)
   - 실시간 활동 피드 (예: `"🎲 용감한 사자님이 희귀 영웅 소환!"`)
2. **학급 요약 카드 (`.dash-stat-box`)**:
   - 총 획득 포인트 / 학급 평균 정답률 / **취약 단원 TOP 1** (예: `Lv.3 음수 뺄셈` 또는 `Lv.3 거듭제곱` 정답률 최저 구간 자동 강조)
3. **참가자 기여도 및 성취도 표**:
   - `상태(접속중/다른화면/끊김)` | `학번(토글)` | `닉네임` | `획득 포인트(MVP 순 정렬)` | `정답/시도(정답률%)` | `최대 콤보`
   - 행 클릭 시 학생 상세 모달: 10단계(또는 선택 모드별) 레벨별 정오답 막대 그래프 확인 (기존 `plus_minus.html`의 `#dashLevelAcc` UI 재사용)
   - `[엑셀 다운로드]` 버튼으로 학생별 점수, 정답률, 레벨별 정오답 결과 내려받기 지원

---

## 6. 구현 체크리스트 (개발 AI용)

- [ ] `plus_minus.html`(4단계)과 `multiply_divide.html`(6단계)의 `generateQuestion()`, `createFractionHTML()`, `simplify()`, `gcd()` 함수를 통합 모듈 형태로 이식했는가?
- [ ] 방 생성 시 교사가 `topicMode` (`addsub` / `muldiv` / `all`)와 `roomMode` (`quick` / `auth`)를 선택할 수 있는가?
- [ ] 대기자 2·3·4·5·7명에서 각각 `2` / `3` / `2+2` / `3+2` / `3+2+2`로 편성되고, 진행 중인 팀에 새 학생이 합류하지 않는가?
- [ ] `혼자하기 허용`이 꺼져 있으면 1명은 계속 대기하고, 켜져 있으면 30초 탐색 후에만 혼자 시작하는가?
- [ ] 정답 포인트가 1회만 적립되고, 버튼을 연달아 눌러도 잔액보다 많이 쓰거나 중복 차감되지 않는가?
- [ ] 새 몬스터의 HP가 접속 인원에 비례하고, 이탈(15초 유예)·복귀 시 `activeCount`와 메테오 조건이 갱신되는가?
- [ ] 팀 리더가 나가도 다음 팀원이 전투 틱을 이어받고, 틱이 중복 처리되지 않는가?
- [ ] 메테오 포인트를 낸 팀원과 안 낸 팀원이 모든 팀원 화면에 똑같이 표시되고, 발동 후 초기화되는가?
- [ ] 소환 확률, 3명 자동 합성, 필드가 가득 찬 경우가 올바르게 동작하는가?
- [ ] 375×553 화면에서도 `100dvh` 고정 레이아웃에 스크롤 없이 전장·문제·5×3 키패드가 한 화면에 들어오는가?
- [ ] 시스템 키보드가 뜨지 않도록 `div` 입력창 + 커스텀 키패드(`touch-action: manipulation`, `min-height: 48px`)를 적용했는가?
- [ ] 정답 시 즉시 로컬 포인트 획득 효과 출력 + 팀별 RTDB `battle` 트랜잭션으로 몬스터 HP 차감 및 웨이브 전환이 1회만 일어나는가?
- [ ] 오답 시 원본의 `currentHint` / `currentSignHint` / `currentPowerHint`가 화면에 표시되어 교정 학습이 이루어지는가?
- [ ] 교사 대시보드에서 실시간 전투 현황 제어(시작/일시정지)와 학급/개인별 레벨별 정답률 분석, 엑셀 다운로드가 동작하는가?
- [ ] `room-auth.js?v=4.5`, `game-kit.js?v=4.7`, `dashboard-header.js?v=4.2` 버전을 일치시키고, `escapeHtml` / `safeNumber` / 하트비트 트랜잭션을 준수했는가?
