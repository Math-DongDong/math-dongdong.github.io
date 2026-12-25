# 정수와 유리수 협동 디펜스 (모바일 최적화 실시간 협동형) 설계 및 구현 초안

> **문서 목적**: [plus_minus.html](file:///c:/Users/jjes0/OneDrive/Desktop/VibeCoding/math-dongdong.github.io/pages/middleschool/1/plus_minus.html) (덧셈·뺄셈 4단계)과 [multiply_divide.html](file:///c:/Users/jjes0/OneDrive/Desktop/VibeCoding/math-dongdong.github.io/pages/middleschool/1/multiply_divide.html) (곱셈·나눗셈 6단계)의 문제 생성 및 난이도 체계를 결합하여, **계산 정답을 맞힐 때마다 실시간으로 몬스터를 공격해 성(기지)을 지키는 모바일 최적화 협동 디펜스 게임**을 구현하기 위한 설계 초안입니다.

---

## 1. 구현 파일 및 프로젝트 전체 파일 지도

### 1-1. 신규 생성 대상 파일
- **메인 게임 페이지 (단일 HTML 파일)**:
  - `pages/middleschool/1/rational_coop_defense.html`
  - **참고 원본**:
    - 문제 생성·분수 렌더링·힌트·키패드 로직: `pages/middleschool/1/plus_minus.html`, `pages/middleschool/1/multiply_divide.html`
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

| 웨이브 | 원본 출처 & 레벨 | 출제 내용 (원본 코드 그대로 활용) | 등장 몬스터 (컨셉) | 기본 공격력 / 특수 효과 |
|---|---|---|---|---|
| **Wave 1** | `plus_minus` Lv.1 | 정수의 덧셈 (`a + b`) | 슬라임 부대 | 기본 공격 (`10 dmg`) |
| **Wave 2** | `plus_minus` Lv.2 | 덧셈과 뺄셈 (`a - (+b)`) | 고블린 척후병 | 기본 공격 (`12 dmg`) |
| **Wave 3** | `plus_minus` Lv.3 | 음수의 덧셈·뺄셈 (`a - (-b)`) | 뼈다귀 전사 | 기본 공격 (`15 dmg`) |
| **Wave 4** | `plus_minus` Lv.4 | 유리수(분수) 덧셈·뺄셈 | **부호 마법사 (중간보스)** | 정답 시 **성벽 HP +5 회복** 보너스 |
| **Wave 5** | `multiply_divide` Lv.1 | 정수의 곱셈 (`a × (-b)`) | 오크 돌격대 | 기본 공격 (`15 dmg`) |
| **Wave 6** | `multiply_divide` Lv.2 | 유리수(분수) 곱셈 | 그림자 궁수 | 기본 공격 (`18 dmg`) |
| **Wave 7** | `multiply_divide` Lv.3 | 거듭제곱 (`(-2)³` vs `-2³`) | **거듭제곱 골렘** | 부호 함정 문제 돌파 시 **크리티컬 2배** |
| **Wave 8** | `multiply_divide` Lv.4 | 나눗셈과 역수 (`÷` → `× 역수`) | 역수 드레이크 | 기본 공격 (`22 dmg`) |
| **Wave 9** | `multiply_divide` Lv.5 | 곱셈·나눗셈 혼합 계산 | 다크 나이트 | 기본 공격 (`25 dmg`) |
| **Wave 10** | `multiply_divide` Lv.6 | 사칙연산 종합 | **마왕 (최종 보스)** | 전 학급 협동 총공격 (제한 시간 내 실드 파괴) |

> **복습 문제 혼합 규칙 (원본 유지)**: `plus_minus.html`과 `multiply_divide.html`의 `if (level > 1 && Math.random() < 0.4)` 로직처럼, 현재 웨이브 난이도(60%)와 이전 웨이브 복습 문제(40%)를 섞어 출제해 하위권 학생도 팀에 기여할 수 있게 합니다.

### 2-2. 계산 → 실시간 공격 & 협동 루프

1. **정답 시 즉시 공격 (`onAnswerCorrect`)**:
   - **데미지 계산**: `기본 데미지 × 콤보 배율(1 + min(combo, 10) × 0.1)` + 빠른 풀이 보너스(3초 이내 정답 시 `+5`).
   - **즉시 로컬 피드백 (0ms 지연)**: 내 화면 상단 몬스터에 타격 이펙트(`.hit-shake`), 투사체 애니메이션, 데미지 숫자 팝업을 즉시 띄워 손맛을 극대화합니다.
   - **서버 반영**: `runTransaction`으로 `rooms/{code}/battle`의 몬스터 HP를 차감하고, `recentFeed`에 최근 공격자 닉네임과 데미지를 기록합니다.
2. **오답 시 페널티 & 학습 힌트 (`onAnswerWrong`)**:
   - 기존 개인전처럼 하트 5개로 바로 탈락(게임오버)시키지 않습니다! (협동전이므로 탈락 대신 **팀 페널티 + 학습 유도**)
   - **페널티**: 콤보 초기화 + **몬스터의 반격**으로 우리 기지(성벽) HP가 소량(`-3`) 감소 + **1.5초 경직(입력 잠금)**.
   - **학습 힌트 재활용**: `plus_minus.html`의 `currentHint` (`a-(-b)는 a+b와 같습니다`), `multiply_divide.html`의 `currentSignHint` (`(-) × (-) = (+)`), `currentPowerHint` (`(-2)³ vs -2³`)를 입력창 바로 아래에 즉시 출력해 교정 학습을 돕습니다.
3. **협동 기믹 (단순 계산의 지루함 해소)**:
   - **협동 콤보 / 필살기 게이지**: 방 전체 학생들이 정답을 맞힐 때마다 `teamGauge`가 차오르고, `100%`가 되면 **"학급 전체 메테오(현재 몬스터 HP 20% 추가 피해 + 성벽 HP 10% 회복)"** 자동 발동!
   - **몬스터 자동 진격(타이머)**: 웨이브마다 일정 주기(예: `5초`마다)로 살아있는 몬스터가 성벽을 공격합니다. 학생들이 빠르게 문제를 풀수록 몬스터를 빨리 처치해 성벽 피해를 줄일 수 있습니다.
   - **긴급 수리 버튼 (서포트 역할)**: 성벽 HP가 `40%` 이하로 떨어지면 `[🛠️ 성벽 수리 문제]` 버튼이 활성화되며, 현재 웨이브보다 1단계 높은(또는 분수) 문제를 맞히면 공격 대신 **성벽 HP를 크게 회복**합니다.

---

## 3. 모바일 최적화 UI/UX 설계 (핵심 요구사항)

중학교 교실에서 학생들이 스마트폰(세로 화면)으로 플레이할 때 **스크롤 없이 한 손/양손 엄지로 즉시 계산하고 공격**할 수 있도록 설계합니다.

### 3-1. `100dvh` 3단 고정 레이아웃 (스크롤 Zero)
모바일 브라우저 주소창 높이를 고려해 `height: 100dvh; overflow: hidden; display: flex; flex-direction: column;` 구조를 사용합니다. (단, 랜드스케이프/작은 화면 대응을 위해 `min-height` fallback 적용)

```
┌─────────────────────────────────────────┐
│ [상단 헤더] Wave 4 | 🏰 성벽 85/100     │  ← 약 8%
├─────────────────────────────────────────┤
│ [전장 영역 - Battle Arena]              │
│   👾 부호 마법사  HP [██████░░] 180/300 │  ← 약 24%
│   ⚡ 콤보 x4!  |  🔥 팀 게이지 70%     │
│   💬 "용감한 사자 -24! / 파란 토끼 -18!"│
├─────────────────────────────────────────┤
│ [문제 & 입력 영역]                      │
│       (-2/3) + (1/2) = ?                │  ← 약 26%
│       입력: [ -1/6        ]             │
│   💡 힌트: 분수는 1/2 형식 기약분수     │
├─────────────────────────────────────────┤
│ [하단 엄지 커스텀 키패드 (4×4)]         │
│   [ 1 ]  [ 2 ]  [ 3 ]  [ 지움 ]         │
│   [ 4 ]  [ 5 ]  [ 6 ]  [  -   ]         │  ← 약 42%
│   [ 7 ]  [ 8 ]  [ 9 ]  [  /   ]         │
│   [초기화] [ 0 ] [   ⚔️ 공격 (Enter)  ] │
└─────────────────────────────────────────┘
```

### 3-2. 모바일 터치 & 성능 최적화 세부 규칙
1. **시스템 키보드 차단**: `<input>` 태그를 쓰지 않고 `plus_minus.html`과 동일한 `div#input-box` + 커스텀 버튼 키패드를 사용해 모바일 OS 가상 키보드가 올라와 화면을 가리는 현상을 원천 차단합니다.
2. **엄지 터치 영역 확보**:
   - 키패드 버튼 최소 높이 `48px ~ 56px`, 버튼 간 간격 `gap: 6px`, `touch-action: manipulation` (더블탭 줌 방지), `user-select: none` 적용.
   - 하단 아이폰 홈 바 영역 침범 방지를 위해 키패드 컨테이너에 `padding-bottom: max(12px, env(safe-area-inset-bottom))` 적용.
3. **경량 GPU 애니메이션**:
   - 무거운 `<canvas>` 루프 대신 SVG/이모지 몬스터 + CSS `@keyframes` (`transform`, `opacity`만 사용)로 타격 흔들림, 데미지 플로팅 텍스트, 투사체를 구현해 저사양 학생 폰에서도 60fps 유지 및 발열 방지.
4. **네비바 공간 절약**: 게임 진행 중(`#game-section` 활성 시)에는 상단 여백을 최소화하고 컴팩트한 상태 바만 노출해 전장과 키패드 공간을 최대한 확보합니다.

---

## 4. Firebase 데이터베이스 구조 및 실시간 동기화 전략

학생별 성취도(정답률, 레벨별 정오답)는 **Firestore**에 남기고, 실시간 몬스터 HP/성벽 HP/웨이브 상태는 **Realtime Database(RTDB)**에서 처리하는 하이브리드 구조(가이드북 **유형 C** 기반, 필요 시 빠른 입장 전용 `유형 D` 전환 가능)를 권장합니다.

### 4-1. Firestore 구조 (교사 대시보드 기록 · 인증 · 닉네임)
- **컬렉션 이름**: `FS_COLL = "rational_defense_records"` (`_records` 패턴으로 기존 Firestore 규칙 자동 적용)
- **하위 구조**:
  - `students/{nickname}`: 학번, 학교, 게스트 여부 (교사만 열람)
  - `nicknames/{nickname}`: 닉네임 중복 방지 빈 문서
  - `guests/{nickname}`: 게스트 승인 상태
  - `records/{nickname}` (게임 종료 또는 주기적 저장): 총 데미지, 정답 수, 오답 수, 최대 콤보, `levelBreakdown` (Lv.1~10별 맞은/틀린 횟수) — **학번 키 금지(원칙 1)**

### 4-2. Realtime Database (RTDB) 구조 (`rooms/{roomCode}`)
> **연결 안내**: `js/firebase-config.js`에 디펜스용 RTDB 인스턴스를 연결하고 `rtdbRoom(db, { roomsPath: 'rooms', indexPath: 'room_index', linked: [{ fs: FS_COLL, subs: ['students', 'nicknames', 'guests', 'records'] }] })`로 관리합니다.

```json
{
  "status": "waiting", 
  "settings": {
    "topicMode": "all",
    "baseMaxHp": 100
  },
  "battle": {
    "phase": "playing",
    "wave": 3,
    "maxWaves": 10,
    "baseHp": 85,
    "monsterName": "뼈다귀 전사",
    "monsterMaxHp": 300,
    "monsterHp": 145,
    "teamGauge": 70,
    "lastTickAt": 1700000000000,
    "recentHits": {
      "hit1": { "nick": "용감한 사자", "dmg": 24, "crit": true, "ts": 1700000005000 }
    }
  },
  "players": {
    "닉네임": {
      "nickname": "닉네임",
      "status": "online",
      "lastHeartbeat": 1700000000000,
      "totalDamage": 340,
      "solved": 18,
      "wrong": 3,
      "maxCombo": 7
    }
  }
}
```

### 4-3. 동시 공격 충돌 방지 및 트래픽 최적화
1. **원자적 데미지 차감**: 여러 학생이 동시에 정답을 맞혀도 데미지가 누락되지 않도록 `runTransaction(ref(db, 'rooms/' + code + '/battle'), ...)`를 사용해 `monsterHp = Math.max(0, monsterHp - dmg)`를 계산합니다.
2. **웨이브 클리어 선점**: 트랜잭션 안에서 `monsterHp === 0`이 되는 순간 즉시 `wave += 1` 및 다음 웨이브 몬스터 스폰(또는 `wave === maxWaves`면 `phase = 'victory'`)을 한 번에 처리해 웨이브가 두 번 넘어가는 버그를 막습니다.
3. **몬스터 자동 공격(틱) 경합 방지**: 교사 대시보드(열려 있을 때) 또는 1명의 리더 클라이언트만 `5초` 간격으로 `lastTickAt`을 확인한 뒤 트랜잭션으로 성벽 HP를 차감합니다.

---

## 5. 교사 대시보드 설계

기존 `plus_minus.html` / `multiply_divide.html`의 대시보드 장점을 그대로 살려 **실시간 전투 관제 + 수학 성취도 분석**을 동시에 제공합니다.

1. **상단 전투 관제판 (교실 TV/프로젝터 투사 최적화)**:
   - 현재 웨이브, 몬스터 HP 게이지, 성벽 HP 게이지, 학급 필살기 게이지를 큰 프로그레스 바로 실시간 표시
   - 교사 제어 버튼: `[▶ 디펜스 시작]`, `[⏸️ 일시정지]`, `[🔄 웨이브 재시작]`
   - 실시간 타격 피드 (예: `"🔥 용감한 사자님이 32 데미지 공격!"`)
2. **학급 요약 카드 (`.dash-stat-box`)**:
   - 총 누적 데미지 / 학급 평균 정답률 / **취약 단원 TOP 1** (예: `Lv.3 음수 뺄셈` 또는 `Lv.3 거듭제곱` 정답률 최저 구간 자동 강조)
3. **참가자 기여도 및 성취도 표**:
   - `상태(접속중/다른화면/끊김)` | `학번(토글)` | `닉네임` | `누적 데미지(MVP 순 정렬)` | `정답/시도(정답률%)` | `최대 콤보`
   - 행 클릭 시 학생 상세 모달: 10단계(또는 선택 모드별) 레벨별 정오답 막대 그래프 확인 (기존 `plus_minus.html`의 `#dashLevelAcc` UI 재사용)
   - `[엑셀 다운로드]` 버튼으로 학생별 점수, 정답률, 레벨별 정오답 결과 내려받기 지원

---

## 6. 구현 체크리스트 (개발 AI용)

- [ ] `plus_minus.html`(4단계)과 `multiply_divide.html`(6단계)의 `generateQuestion()`, `createFractionHTML()`, `simplify()`, `gcd()` 함수를 통합 모듈 형태로 이식했는가?
- [ ] 방 생성 시 교사가 `topicMode` (`addsub` / `muldiv` / `all`)와 `roomMode` (`quick` / `auth`)를 선택할 수 있는가?
- [ ] 모바일 `100dvh` 3단 고정 레이아웃에서 스크롤 없이 상단 전장·문제·커스텀 키패드가 한 화면에 들어오는가?
- [ ] 시스템 키보드가 뜨지 않도록 `div` 입력창 + 커스텀 키패드(`touch-action: manipulation`, `min-height: 48px`)를 적용했는가?
- [ ] 정답 시 즉시 로컬 타격 이펙트 출력 + RTDB `battle` 트랜잭션으로 몬스터 HP 차감 및 웨이브 전환이 1회만 일어나는가?
- [ ] 오답 시 원본의 `currentHint` / `currentSignHint` / `currentPowerHint`가 화면에 표시되어 교정 학습이 이루어지는가?
- [ ] 교사 대시보드에서 실시간 전투 현황 제어(시작/일시정지)와 학급/개인별 레벨별 정답률 분석, 엑셀 다운로드가 동작하는가?
- [ ] `room-auth.js?v=4.5`, `game-kit.js?v=4.7`, `dashboard-header.js?v=4.2` 버전을 일치시키고, `escapeHtml` / `safeNumber` / 하트비트 트랜잭션을 준수했는가?
