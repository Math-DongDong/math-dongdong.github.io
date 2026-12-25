# 정수 할리갈리 (익명 실시간 대전형) 설계 및 구현 초안

> **문서 목적**: 다른 AI 또는 개발자가 이 문서만 읽고 `math-dongdong.github.io` 저장소 규칙과 Firebase 구조에 맞춰 **정수 할리갈리(합이 0일 때 종 치기)** 익명 실시간 대전 게임(**유형 D**)을 즉시 구현할 수 있도록 **2인용(중앙 기준 카드 포함 · 방식 B) / 3인용(중앙 카드 없음 · 방식 A) 규칙**, 덱 구성, DB 스키마, 교사 대시보드 기록 항목, 파일 구조 및 모듈 임포트 경로를 정의한 초안입니다.

---

## 1. 구현 파일 및 프로젝트 전체 파일 지도

### 1-1. 신규 생성 대상 파일

- **메인 게임 페이지 (단일 HTML 파일 권장)**:
  - `pages/middleschool/1/integer_halligalli.html`
  - **기준 템플릿**: `assets/template/firebase/유형D-익명대전형.html` 복사 후 수정
  - **유형 D 특징**: 학번·PIN 인증 및 게스트 승인 없이 **방 코드 4자리만으로 즉시 입장**하며, Firestore는 오직 **닉네임 중복 방지용 빈 문서(`nicknames/{닉}`)** 로만 사용합니다.
  - **작성 규칙 준수**: `.agents/rules/html-guide.md` (HTML5 표준, `<meta name="viewport">`, `#FFFFFF` 배경, Bootstrap 5 CDN, 커스텀 CSS는 `<head>` 내 `<style>`, JS는 `<body>` 최하단 `<script type="module">`)

### 1-2. 수정 또는 연동이 필요한 기존 파일

| 파일 경로                            | 용도 / 수정 내용                                                                                                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `js/firebase-config.js`            | 전용 RTDB 인스턴스 `rtdbIntHalligalli` (`https://inthalligalli.asia-southeast1.firebasedatabase.app/`) 선언 및 `export` 추가                                                      |
| `pages/admin/account_manager.html` | `rtdbIntHalligalli` import 및 `RTDBS` 배열에 `{ name: '정수 할리갈리', db: rtdbIntHalligalli }` 추가 후 관리자 `[권한 동기화]` 실행                                             |
| `js/navbar.js`                     | `NAVBAR_DATA.middleschool.menu` 중 `"중1 수학"`(또는 `"보드게임"`) `items`에 `{ "name": "정수 할리갈리", "path": "pages/middleschool/1/integer_halligalli.html" }` 추가 |
| `sitemap.xml`                      | 신규 URL `https://math-dongdong.github.io/pages/middleschool/1/integer_halligalli.html` 등록 (선택)                                                                             |

### 1-3. 게임 페이지(`pages/middleschool/1/integer_halligalli.html`)에서 불러올 공용 모듈 및 경로

> **상대 경로 기준**: `pages/middleschool/1/integer_halligalli.html` 위치에서 루트까지는 `../../../` 입니다.
> **모듈 버전(`?v=`) 주의**: `assets/template/firebase/가이드북.md` 원칙에 따라 공용 모듈의 `?v=` 쿼리를 기존 파일들과 반드시 일치시켜야 모듈이 중복 로드되지 않습니다.

#### (1) 스타일시트 (`<head>`)

- 파비콘: `../../../assets/images/mainPage/동동이.jpg`
- Bootstrap 5.3.2 CSS: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css`
- Bootstrap Icons 1.11.1: `https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css`
- 공용 네비바 CSS: `../../../css/navbar.css`
- 공용 대시보드 CSS: `../../../css/dashboard.css` (`.admin-card`, `.dash-stat-box` 활용)
- `<style>` 내부: `.status-dot`, `.status-online`, `.status-away`, `.status-offline`, `.status-idle` 및 게임 전용 카드/벨 UI 스타일 (`유형D`는 학번 열이 없으므로 `.col-studentid` 불필요)

#### (2) 일반 스크립트 (`<head>` / `<body>`)

- Bootstrap Bundle JS: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js` (`<head>`)
- 공용 네비게이션바: `../../../js/navbar.js` (`<div id="navbar-placeholder"></div>` 아래)
  - 내부적으로 `js/teacher-auth.js`를 로드하여 `window.currentTeacherUid`, `window.currentTeacherName`, `window.currentTeacherSchool`, `window.isApprovedTeacher`, `window.isAdmin`, `teacherAuthChanged` 이벤트를 제공합니다.
- 공용 대시보드 헤더: `../../../js/dashboard-header.js?v=4.2` (`#dash-header-placeholder` 아래)
  - 필수 속성: `data-title="정수 할리갈리 대시보드"`, `data-export="false"`, **`data-pin-reset="false"`** (유형 D는 학생 인증을 쓰지 않으므로 PIN 초기화 버튼 숨김), `data-select-id="admin-room-select"`
  - 내부적으로 `js/qr-modal.js`를 자동 로드하여 QR 입장 버튼을 제공합니다.

#### (3) ES Module Imports (`<script type="module">`)

1. **Firebase SDK (v12.16.0 CDN 통일)**:
   - `https://www.gstatic.com/firebasejs/12.16.0/firebase-database.js`
     - `ref, set, get, update, remove, onValue, serverTimestamp, increment, runTransaction, onDisconnect`
   - `https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js`
     - `collection, getDocs, deleteDoc` *(유형 D는 닉네임 이름표 조회/삭제만 사용하므로 `doc`, `getDoc`, `setDoc` 등 불필요)*
2. **Firebase Config (`../../../js/firebase-config.js`)**:
   - `db as fsdb` (Firestore 인스턴스 — `nicknames` 이름표 전용)
   - `rtdbIntHalligalli as db` (신규 전용 RTDB 인스턴스: `https://inthalligalli.asia-southeast1.firebasedatabase.app/`)
3. **입장·모달 (`../../../js/room-auth.js?v=4.5`)**:
   - `renderRoomEntrance`: 방 코드 입력 UI 렌더링 (`showGuestToggle: false`, `getRoomData` 생략 → 항상 빠른 입장)
   - `customAlert`, `customConfirm`, `customPrompt`: 공용 모달 (`js/ui-dialog.js` 자동 사용, HTML에 `#customModal` 별도 작성 불필요)
   - `isValidRtdbKey`, `rememberEntrance`, `getRoomDeviceTag`, `rerollRoomNickname`: 닉네임 키 검증, 방별 기기 태그 생성, 충돌 시 닉네임 재추첨
   - *(주의: `promptRoomMode`, `showPinResetModal`은 유형 D에서 사용하지 않음)*
4. **게임 공통 부품 (`../../../js/game-kit.js?v=4.7`)**:
   - `rtdbRoom`: 방 코드 생성(`newCode`), 방 존재 확인(`exists`), 생성/삭제(`createRoom`, `deleteRoom` — 내부적으로 `js/room-registry.js` 자동 호출), 방 목록 로드(`loadRooms`, 관리자 학교 필터 포함)
   - `bindDeleteRoomButton`: 방 삭제 버튼 연결
   - `statusBadge`, `heartbeatStatus`: RTDB 하트비트 기반 접속 상태 판정 및 뱃지 (`online`, `away`, `offline`, `idle`)
   - `escapeHtml`, `safeNumber`: XSS 방지 및 숫자 타입 안전 변환
   - *(주의: `renderGuestApproval`, `bindStudentIdToggle`, `buildSidMap`은 유형 D에서 사용하지 않음)*

---

## 2. 게임패(카드 덱) 구성 및 인원별 규칙 (2인용 방식 B vs 3인용 방식 A)

### 2-1. 핵심 콘셉트: "테이블 위 3장 카드의 합이 0이 될 때!"

- **공통 목표**: 어느 인원 모드든 테이블 위에 공개된 카드 **3장의 총합이 `0`이 되는 순간** `[🔔 할리갈리!]` 버튼을 가장 먼저 누르는 플레이어가 오픈 더미의 모든 카드를 가져갑니다.
- **인원별 규칙 분기**: 방 생성 시 교사가 `playerMode`를 **`'2p'`(2인용)** 또는 **`'3p'`(3인용)** 중 하나로 선택합니다.

| 구분                        | 2인용 (`playerMode: '2p'`) — **방식 B**                                                                        | 3인용 (`playerMode: '3p'`) — **방식 A**                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **오픈 카드 구성**          | `P1 오픈 카드` + `P2 오픈 카드` + **`중앙 기준 카드`** (총 3장)                                               | `P1 오픈 카드` + `P2 오픈 카드` + `P3 오픈 카드` (중앙 카드 없음, 총 3장)                                           |
| **합 `0` 조건**             | `P1 + P2 + centerCard === 0`                                                                                   | `P1 + P2 + P3 === 0`                                                                                                |
| **중앙 기준 카드**          | **사용함**                                                                                                     | **사용 안 함** (`null`)                                                                                             |
| **중앙 기준 카드 교체**     | ① **라운드 종료(종 치기 성공)마다 교체**<br>② **연속 10턴 동안 종이 안 울리면 자동 교체** (`noBellTurns >= 10`) | 해당 없음                                                                                                           |
| **탈락자 발생 시 예외**     | 1명 카드 소진 시 즉시 나머지 1명 최종 우승                                                                     | 1명 완전 탈락(덱+더미 0장) 시 남은 2명이 이어서 진행하며 **이 시점부터 중앙 기준 카드 활성화(방식 B 자동 전환)** |
| **초기 카드 배분 (총 72장)** | 중앙 카드 덱 `12장` + 각 플레이어 `30장` (총 72장)                                                             | 각 플레이어 `24장` × 3명 (총 72장)                                                                                  |

### 2-2. 카드 덱 상세 구성 (총 72장, 범위 `-5 ~ +5`)

`72`는 `2`와 `3` 모두로 나누어떨어지므로 2인용과 3인용에서 동일한 덱 구성을 그대로 사용할 수 있습니다.

| 카드 값    | 장수          | 구성 비율 | 설계 의도                                            |
| ---------- | ------------- | --------- | ---------------------------------------------------- |
| `0`        | 6장           | 8.3%      | `(-a) + (+a) + 0 = 0` 및 `0 + 0 + 0 = 0` 상황 연출   |
| `+1`, `-1` | 각 8장 (16장) | 22.2%     | 작은 수 조합으로 합 `0` 빈도 확보                    |
| `+2`, `-2` | 각 8장 (16장) | 22.2%     | 가장 빈번하게 나오는 핵심 조합 수                    |
| `+3`, `-3` | 각 7장 (14장) | 19.4%     | 중간 난이도 덧셈 암산                                |
| `+4`, `-4` | 각 6장 (12장) | 16.7%     | 부호 혼동 및 함정 유도                               |
| `+5`, `-5` | 각 4장 (8장)  | 11.1%     | 고난도 세 수 조합 (`+5 + (-2) + (-3) = 0`)           |
| **합계**   | **72장**      | **100%**  | **양수 33장 + 음수 33장 + 0 6장 (완벽한 부호 대칭)** |

- **시각 디자인 가이드**:
  - **양수(`+1 ~ +5`)**: 파란색 카드 테두리 + `+` 기호 명시 (`+3`)
  - **음수(`-1 ~ -5`)**: 빨간색 카드 테두리 + `-` 기호 명시 (`-3`)
  - **영(`0`)**: 초록색/회색 중립 카드 테두리 + `0` 표시
  - **무종 카운터 표시 (2인용 전용)**: 중앙 기준 카드 아래에 `교체까지 남은 턴: 7 / 10` 배지 표시

### 2-3. 턴 진행, 종 치기 판정, 패널티 및 승패 규칙

1. **턴 진행 (카드 뒤집기)**:
   - `playerOrder` 배열 순서대로 `turnIndex` (`0 → 1` 또는 `0 → 1 → 2`)를 순환합니다. (이미 탈락했거나 `decks[nick]`이 빈 플레이어는 자동 스킵).
   - 자기 차례인 플레이어가 `[🃏 카드 뒤집기]` 버튼을 누르면 `decks[nick]` 맨 앞 카드를 꺼내 `piles[nick]` 맨 위에 올립니다.
   - **연속 무종 카운터(`noBellTurns`) 갱신 (2인용/방식 B 활성 시)**:
     - 카드를 뒤집을 때마다 `noBellTurns += 1`.
     - **`noBellTurns >= 10` 도달 시**: 즉시 `centerDeck`에서 새 카드를 뽑아 `centerCard`를 교체하고 `noBellTurns = 0`으로 리셋하며 `lastEvent = { type: 'center_reroll', reason: '10_turns', newCard, ts }` 기록 (`centerDeck` 소진 시 `usedCenterCards` 재셔플 보충).
   - **잠수 방지 타임아웃**: 턴 제한 시간(`8초`) 초과 시 자동 뒤집기 진행.

2. **종 치기 (`🔔 할리갈리!`) 판정**:
   - **판정 조건**: 생존자 전원이 최소 1장 이상 오픈되어 있어야 함 (2인용은 `P1`, `P2` 모두 오픈 + `centerCard` 존재 / 3인용은 생존자 3명 모두 오픈).
   - **성공 (`sum === 0`)**:
     - `runTransaction` 선점자가 테이블의 모든 `piles` 카드를 셔플해 본인 `decks[winner]` 바닥에 추가.
     - 모든 `piles`를 비우고 `noBellTurns = 0`으로 리셋.
     - **2인용(또는 3인용에서 2인 전환 후)**: 라운드가 끝났으므로 `centerDeck`에서 **새 `centerCard`로 즉시 교체**.
     - 카드가 `0장`(덱+더미 모두 0)이 된 플레이어는 `eliminated[nick] = true` 처리.
     - 통계 기록: 성공자 `players/{nick}`에 `bellSuccess: increment(1)`, `cardsWonTotal: increment(wonCount)`.
   - **실패 (`sum !== 0`) — 헛종 패널티**:
     - 현재 생존 중인 다른 모든 플레이어에게 본인 덱(부족하면 더미)에서 **1장씩** 전달. 전달 중 0장이 되면 즉시 탈락.
     - 본인 할리갈리 버튼 **3초간 잠금 + `.shake` 애니메이션**.
     - 통계 기록: 실수한 플레이어 `players/{nick}`에 `bellFail: increment(1)`.

3. **경기 종료 및 승패 기록 (`유형 D` `settleMatch` 패턴)**:
   - **종료 조건**: 생존자가 `1명`만 남거나, 제한 시간(`180초`) / 최대 턴(`60턴`) 도달 시 총 보유 카드 최다자 1위.
   - **승패 1회 반영**: `유형D-익명대전형.html`의 `finishMatchAtomic(matchId, winner, reason)` + `settleMatch(matchId, data)`(`matches/{matchId}/statsApplied` 트랜잭션 선점) 패턴을 사용하되, 템플릿의 `[p1, p2]` 고정 배열 대신 **`data.playerOrder` 배열을 순회**하여 **1위만 `wins: increment(1)`, 나머지 참여자는 `losses: increment(1)`**을 한 번만 반영합니다. (유형 D는 `myScore = { wins, losses }` 구조 사용)

---

## 3. Firebase 데이터베이스 구조 및 보안 규칙 전략

### 3-1. Firestore 구조 (닉네임 이름표 전용 — 유형 D)

- **컬렉션 이름**: `FS_COLL = "integer_halligalli_records"` (`_records` 패턴으로 기존 보안 규칙 자동 적용)
- **사용 경로**: 방 문서나 `students`, `guests` 문서는 생성하지 않고 오직 **닉네임 중복 방지용 빈 문서**만 사용합니다.
  ```
  integer_halligalli_records/{roomCode}/nicknames/{nickname}   ← 필드가 하나도 없는 빈 문서
  ```
- **연결 방식**: `renderRoomEntrance`에 `studentsCollectionRef: studentsRef`를 넘기면 `room-auth.js`가 자동으로 `nicknames` 형제 컬렉션을 찾아 중복 없는 닉네임을 선점합니다.
- **방 삭제 연동**: `linked: [{ fs: FS_COLL, subs: ['nicknames'] }]`를 `rtdbRoom`에 지정하고, `doDelete`에서 `nicknamesRef(code)` 문서를 비웁니다.

### 3-2. Realtime Database (RTDB) 연결 및 설정 (`inthalligalli` 전용 DB)

- **RTDB URL**: `https://inthalligalli.asia-southeast1.firebasedatabase.app/`
- **전용 DB 사용**: `유형D-익명대전형.html` 템플릿의 기본 경로(`roomsPath: 'rooms'`, `indexPath: 'room_index'`)를 그대로 유지할 수 있습니다.

#### 필수 선행 작업 3단계 (가이드북 7장 기준)

1. **`js/firebase-config.js` 수정**:
   ```js
   const rtdbIntHalligalli = getDatabase(app, "https://inthalligalli.asia-southeast1.firebasedatabase.app/");
   export { app, appCheck, db, rtdbBlotto, rtdbSentiment, rtdbGridGomoku, rtdbRelativeFrequency, rtdbIntHalligalli, rtdbPresence, rtdbLive, auth, googleProvider };
   ```
2. **`pages/admin/account_manager.html` 수정**:
   - `import { ..., rtdbIntHalligalli } from '../../js/firebase-config.js';` 추가
   - `RTDBS` 배열에 `{ name: '정수 할리갈리', db: rtdbIntHalligalli }` 추가
3. **Firebase Console 보안 규칙 배포 & 권한 동기화**:
   - Firebase Console → `inthalligalli` RTDB → `[규칙]`에 아래 전용 규칙을 게시하고 App Check 적용:
     ```json
     {
       "rules": {
         ".read": false,
         ".write": false,
         "teacher_uids": {
           ".read": "auth != null && auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2'",
           ".write": "auth != null && auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2'",
           "$uid": { ".validate": "newData.isBoolean()" }
         },
         "room_index": {
           ".read": "auth != null && root.child('teacher_uids').child(auth.uid).val() === true",
           "$code": {
             ".write": "auth != null && root.child('teacher_uids').child(auth.uid).val() === true"
           }
         },
         "rooms": {
           "$code": {
             ".read": "auth != null && root.child('teacher_uids').child(auth.uid).val() === true",
             ".write": "auth != null && root.child('teacher_uids').child(auth.uid).val() === true",
             "status": { ".read": true },
             "settings": { ".read": true },
             "players": {
               "$nick": {
                 ".read": true,
                 ".write": "root.child('rooms').child($code).child('status').exists()"
               }
             },
             "waiting": {
               ".read": true,
               "$nick": {
                 ".write": "root.child('rooms').child($code).child('status').exists()"
               }
             },
             "matchLock": {
               ".read": true,
               ".write": "root.child('rooms').child($code).child('status').exists()"
             },
             "matches": {
               "$matchId": {
                 ".read": true,
                 ".write": "root.child('rooms').child($code).child('status').exists()"
               }
             }
           }
         }
       }
     }
     ```
   - 규칙 게시 후 관리자 계정으로 `pages/admin/account_manager.html` 접속 → **`[권한 동기화]`** 버튼 클릭

> **주의 (원칙 3 준수)**: 방 노드를 통째로 읽지 말고, 입장 시 `room.exists(code, 'status')`로 방 존재만 확인한 뒤 `get(ref(db, 'rooms/' + code + '/settings/playerMode'))` 한 칸만 읽어 `2p`/`3p` 모드를 판별하세요.

### 3-3. RTDB 데이터 상세 스키마 (`rooms/{roomCode}`)

```json
{
  "status": "playing",
  "settings": { "playerMode": "2p" },
  "createdAt": 1700000000000,
  "createdBy": "teacherUid",
  "creatorName": "홍길동",
  "creatorSchool": "OO중학교",
  "memo": "1학년 2반",
  "matchLock": { "by": "닉네임", "until": 1700000003000 },
  "waiting": {
    "닉네임": { "ts": 1700000000000, "alive": 1700000000000, "visible": true, "last": "직전상대" }
  },
  "players": {
    "닉네임": {
      "nickname": "닉네임",
      "wins": 0,
      "losses": 0,
      "bellSuccess": 0,
      "bellFail": 0,
      "cardsWonTotal": 0,
      "status": "online",
      "lastHeartbeat": 1700000000000,
      "joinedAt": 1700000000000,
      "sessionId": "...",
      "deviceId": "방별기기태그",
      "currentMatch": "matchId 또는 null",
      "currentOpponent": "상대표시문자열 또는 null",
      "lastOpponent": "직전상대닉네임"
    }
  },
  "matches": {
    "{matchId}": {
      "playerMode": "2p",
      "playerCount": 2,
      "playerOrder": ["닉네임1", "닉네임2"],
      "status": "playing",
      "createdAt": 1700000000000,
      "turnIndex": 0,
      "turnSeq": 1,
      "turnStartedAt": 1700000000000,
      "noBellTurns": 0,
      "useCenterCard": true,
      "centerCard": 2,
      "centerDeck": [-4, 1, 0],
      "usedCenterCards": [3],
      "decks": {
        "닉네임1": [-3, 2, 0, 5],
        "닉네임2": [3, -1, 4, -2]
      },
      "piles": {
        "닉네임1": [1, -3],
        "닉네임2": [1]
      },
      "eliminated": {
        "닉네임1": false,
        "닉네임2": false
      },
      "lastEvent": {
        "type": "bell_success",
        "by": "닉네임1",
        "sum": 0,
        "cardsWon": 3,
        "ts": 1700000010000
      },
      "winner": null,
      "endReason": null,
      "statsApplied": false
    }
  }
}
```

- `room_index/{roomCode}`에도 `{ createdAt, createdBy, creatorName, creatorSchool, memo, playerMode }`를 저장해 방 목록 드롭다운에서 `[2인]` / `[3인]`을 즉시 표시합니다.

---

## 4. 핵심 실시간 동기화 및 트랜잭션 로직 설계

> **절대 삭제 금지 4요소 (`유형D-익명대전형.html` 유지)**:
> ① `beat()`의 `runTransaction` 하트비트 (강퇴 학생 부활 방지)
> ② `cleanupAll()`의 `onDisconnect(...).cancel()` (새로고침 시 몰수패 방지)
> ③ `attemptMatch()`의 `matchLock` 트랜잭션 (시계 오차로 인한 동시 매칭 경합 방지)
> ④ `active` 필터링의 `visible === true` 및 `alive` 신선도(`WAITER_STALE_MS`) 판정

### 4-1. 2인 / 3인 매칭 로직 (`attemptMatch`)

- 방의 `roomPlayerMode` (`'2p'` / `'3p'`)에 따라 `needCount = (roomPlayerMode === '3p') ? 3 : 2`.
- `if (active.length < needCount || active[0] !== currentUser) return;`
- 리더(`active[0]`)가 나머지 대기자 중 `needCount - 1`명을 무작위 선발 → `selected = [currentUser, ...picked]`.
- `matchLock` 트랜잭션 획득 후 `waiting` 재검증 → 원자적 `update()`로:
  - `selected` 전원의 `waiting/{nick} = null`
  - `selected` 전원의 `players/{nick}/currentMatch = matchId`, `players/{nick}/currentOpponent = "2인 대전"` 또는 `"3인 대전"` (또는 상대 닉네임 나열)
  - `matches/${matchId}` 생성: `playerMode`, `playerCount: needCount`, `playerOrder: shuffle(selected)`, `useCenterCard: roomPlayerMode === '2p'`, 72장 분배 (`2p`: 중앙 `12장`+각 `30장`, `3p`: 각 `24장`).

### 4-2. 3인전 이탈(`onDisconnect`) 보호 규칙 (필수!)

- `유형D-익명대전형.html` 기본 템플릿의 `onDisconnect(matchRef(matchId)).update({ status: 'finished', ... })`를 그대로 쓰면 **3인전에서 1명이 튕겼을 때 남은 2명의 게임까지 강제 종료**됩니다.
- **올바른 처리**:
  - `onDisconnect(ref(db, 'rooms/' + currentRoom + '/matches/' + matchId + '/eliminated/' + currentUser)).set(true)` 로 **본인 탈락 플래그만** 예약합니다. (`cleanupAll()` 시 동일 경로 `onDisconnect(...).cancel()` 호출 필수!)
  - `onValue(matchRef(matchId))`에서 생존자(`!eliminated[nick]`)를 체크해:
    - **생존자가 1명 이하**이면 `finishMatchAtomic(matchId, survivors[0], 'offline')` 호출.
    - **3인전에서 1명이 이탈해 2명만 남으면** 트랜잭션으로 `useCenterCard: true` 활성화 및 `centerCard` 오픈 후 2인용 방식 B로 계속 진행합니다.

### 4-3. 카드 뒤집기 & 중앙 카드 교체 트랜잭션 (`flipCard()`)

1. `m.status !== 'playing'`이거나 `m.playerOrder[m.turnIndex] !== currentUser`면 abort.
2. `myDeck = Array.isArray(m.decks?.[currentUser]) ? m.decks[currentUser] : []`.
3. `myDeck.length > 0`이면 `card = myDeck.shift()`, `myPile.push(card)` 저장.
4. `if (m.useCenterCard)`:
   - `m.noBellTurns = (m.noBellTurns || 0) + 1`
   - **`if (m.noBellTurns >= 10)`**:
     - 기존 `m.centerCard`를 `usedCenterCards`에 추가하고, `centerDeck`에서 새 카드 교체 (`centerDeck` 소진 시 `shuffle(usedCenterCards)` 보충).
     - `m.noBellTurns = 0`, `m.lastEvent = { type: 'center_reroll', by: currentUser, newCard: m.centerCard, ts: serverNow() }`.
5. 다음 생존자 인덱스로 `m.turnIndex` 이동. 모든 생존자의 `deck.length === 0`이면 `status = 'finished'`, 보유 카드 최다자를 `winner`로 설정.

### 4-4. 할리갈리 종 누르기 트랜잭션 (`ringBell()`)

1. `if (!m || m.status !== 'playing' || m.eliminated?.[currentUser]) return;`
2. 생존자 전원이 최소 1장 이상 오픈했는지 확인 (`survivors.every(n => piles[n]?.length > 0)`).
3. 합계 계산: `sum = survivors.reduce((acc, n) => acc + piles[n][piles[n].length - 1], 0) + (m.useCenterCard ? Number(m.centerCard ?? 0) : 0)`.
4. **성공 (`sum === 0`)**:
   - 모든 `piles` 카드를 셔플해 `decks[currentUser]` 바닥에 추가, `m.piles = {}`, `m.noBellTurns = 0`.
   - **`if (m.useCenterCard)`**: 라운드 종료이므로 `centerDeck`에서 **새 `centerCard`로 즉시 교체**.
   - 카드 `0장`(덱+더미 모두 0)이 된 플레이어 `eliminated[n] = true` 처리.
   - 생존자가 1명이면 `m.status = 'finished'`, `m.winner = survivors[0]`, `m.endReason = 'all_cards'`.
   - 3인전에서 생존자가 2명이 되었고 `!m.useCenterCard`라면 `m.useCenterCard = true` 활성화 후 첫 `centerCard` 오픈.
   - `m.turnIndex`를 승자 순서로 설정, `m.lastEvent = { type: 'bell_success', by: currentUser, sum: 0, cardsWon, ts: serverNow() }`.
5. **실패 (`sum !== 0`) — 헛종 패널티**:
   - 본인 제외 생존자에게 본인 `decks[currentUser]`(부족 시 `piles[currentUser]`)에서 **1장씩** 전달. 본인이 0장이 되면 `eliminated[currentUser] = true` (생존자 1명 남으면 즉시 종료).
   - `m.lastEvent = { type: 'bell_fail', by: currentUser, sum, ts: serverNow() }`.

> **RTDB 배열 주의사항**: RTDB는 빈 배열 `[]`을 저장하면 노드 자체를 삭제(`undefined`)합니다. 트랜잭션 및 UI 렌더링에서는 항상 `Array.isArray(x) ? x : []` 방어 코드를 사용하세요.

---

## 5. 교사용 대시보드 상세 설계 (유형 D · 기록 항목 및 2인/3인 구분)

교사 대시보드(`#admin-section`)는 **익명 닉네임 기반**으로 동작하며(학번·게스트 승인·PIN 초기화 없음), 방의 **인원 모드(2인/3인) 구분**, **실시간 학생별 수학 학습 통계**, **실시간 매치 현황**, **오프라인 학생 강퇴**를 제공합니다.

### 5-1. 방 생성 및 2인용/3인용 구분 표시

1. **방 생성 시 선택 흐름 (`#btn-create-room`)**:
   - ① **인원 모드 선택 모달** (`2인 대전 [중앙카드 · 방식B]` vs `3인 대전 [3인오픈 · 방식A]`) — *유형 D이므로 입장 모드(`quick`/`auth`) 선택 단계 없음*
   - ② `customPrompt`로 방 메모 입력 (예: `1학년 2반`)
   - ③ `room.createRoom(code, { status: 'playing', settings: { playerMode } }, { memo, playerMode })` 저장
2. **방 선택 드롭다운 & 상단 배지**:
   - `room.loadRooms()` 호출 시 커스텀 `labelFn`을 전달하여 드롭다운(`#admin-room-select`)에 `[2인] ABCD | 1반` 또는 `[3인] EFGH | 2반` 형태로 표시:
     ```js
     await room.loadRooms($('admin-room-select'), (code, r) => {
         const tag = r?.playerMode === '3p' ? '[3인]' : '[2인]';
         return r?.memo ? `${tag} ${code} | ${r.memo}` : `${tag} ${code}`;
     });
     ```
   - 방 정보 배지 영역:
     - `#admin-player-count`: `N명 접속` (`heartbeatStatus(p, { now }).key === 'online'` 기준)
     - `#admin-room-player-mode`: `👥 2인 대전 (중앙카드 · 방식B)` (파란 배지) / `👥 3인 대전 (3인오픈 · 방식A)` (초록 배지)

### 5-2. 교사 대시보드에 기록·표시되는 데이터

#### (1) 학급 요약 카드 (`.dash-stat-box` 4칸)
| 카드 항목 | 계산 방식 / 출처 | 교육적 활용 |
|---|---|---|
| **방 인원/매치 현황** | `playerMode` + `matches` 중 `playing` / `finished` 수 | 현재 몇 팀이 대전 중이고 몇 판이 끝났는지 파악 |
| **학급 종 정확도** | `∑bellSuccess / (∑bellSuccess + ∑bellFail) × 100%` | 반 전체 학생의 정수 덧셈 암산 정확도 확인 |
| **총 종 성공 / 헛종** | `∑bellSuccess` 회 / `∑bellFail` 회 | 무작위 연타(찍기) 학생 비율 즉시 확인 |
| **평균 승리 수** | `∑wins / 참가자 수` | 학급 전반의 경기 참여도 확인 |

#### (2) 참가자 현황 테이블 (`#admin-players-table`)
| 열 이름 | 데이터 출처 | 설명 |
|---|---|---|
| **상태** | `statusBadge(p, { now: serverNow() })` | 🟢 접속중 / 🟡 다른화면 / 🔴 접속 끊김 / ⚪ 미접속 |
| **닉네임** | `p.nickname` (`escapeHtml`) | 자동 발급된 익명 닉네임 |
| **대전 현황** | `p.currentMatch` + `matches[id].playerCount` | `대기 중` / `2인 대전중` / `3인 대전중` (또는 `vs 상대`) |
| **승** | `safeNumber(p.wins)` | 경기 1위(최종 승리) 횟수 |
| **패** | `safeNumber(p.losses)` | 패배(탈락 및 2·3위) 횟수 |
| **종 성공** | `safeNumber(p.bellSuccess)` | 합이 0일 때 정확히 종을 친 누적 횟수 |
| **헛종(오답)** | `safeNumber(p.bellFail)` | 합이 0이 아닌데 눌러 패널티를 받은 횟수 |
| **정확도** | `bellSuccess / (bellSuccess + bellFail)` | 개인별 암산 정확도(%) — 시도가 없으면 `-` |
| **획득 카드** | `safeNumber(p.cardsWonTotal)` | 종 성공으로 획득한 누적 카드 수 |
| **관리** | `유형D` 기본 강퇴 버튼 | 오프라인(`!isOnline`) 상태일 때 `[강퇴]` 버튼 표시 |

#### (3) 실시간 매치 현황 리스트 (`#admin-matches-tbody`, 하단 카드)
`onValue(ref(db, 'rooms/' + adminRoom + '/matches'))`를 구독하여 조별 대전을 실시간 표시합니다.
- **매치 모드 배지**: `[2인 · 방식B]` 또는 `[3인 · 방식A]` (3인전 중 2인 전환 시 `[3인 → 2인전환]`)
- **참가자 & 남은 카드**: `닉1 (28장) vs 닉2 (19장)` (+ 3인 시 `vs 닉3 (탈락)`)
- **진행 상태**:
  - 진행 중: 현재 차례 + (2인용일 때 `중앙 카드: +2` · `무종 4/10턴`)
  - 종료됨: 우승자 닉네임 + 종료 사유 (`전부 획득` / `시간·턴 종료` / `이탈 승`)

---

## 6. 학생 대전 화면(`#game-section`) UI 구성 요약

1. **상단 바**: 현재 모드 배지(`2인 대전 · 중앙카드` / `3인 대전`), 내 차례/상대 차례 배지, 전체 턴 또는 남은 시간
2. **상대방 카드 영역** (2인용은 상단 1칸, 3인용은 상단 2칸 나란히 배치):
   - 상대 닉네임, 남은 덱 장수(`🃏 24장`), 오픈 더미 최상단 카드(큰 정수 카드), 탈락 시 `탈락` 오버레이
3. **중앙 영역**:
   - **(2인용 또는 2인 전환 시 노출)** `중앙 기준 카드` 슬롯 + `무종 카운터 (N / 10)` 표시
   - **이벤트 토스트**: `"용감한 사자님이 합 0 성공! (+4장)"`, `"연속 10턴 무종 → 중앙 카드 교체!"`, `"앗! 합이 -2였습니다 (-1장 패널티)"`
   - **대형 `[🔔 할리갈리! (합 = 0)]` 버튼** (`min-height: 80px`, 오답 시 3초 쿨다운 타이머 표시)
4. **내 카드 영역**:
   - 내 오픈 카드 슬롯, 내 남은 덱 장수, **`[🃏 카드 뒤집기]` 버튼** (내 차례에만 활성화, 8초 카운트다운)
5. **하단 탈출구 & 전적 카드**: `#btn-abandon-match` (매칭 직후 첫 수 전 응답 없음 시에만 노출), 내 `승 / 패` + `종 성공 / 헛종` 카드
6. **모바일 터치 최적화**:
   - `#game-section`은 스마트폰 세로 화면에서 스크롤 없이 한눈에 들어오도록 컴팩트하게 배치 (`touch-action: manipulation`, `user-select: none`).
   - `[🔔 할리갈리!]` 버튼과 `[🃏 카드 뒤집기]` 버튼은 하단 엄지 영역에 배치하고 최소 높이 `56px ~ 80px` 확보.

---

## 7. 구현 체크리스트 (개발 AI용)

- [ ] `js/firebase-config.js`에 `rtdbIntHalligalli` (`https://inthalligalli.asia-southeast1.firebasedatabase.app/`)를 추가·export 했는가?
- [ ] `pages/admin/account_manager.html`의 `RTDBS` 목록에 `rtdbIntHalligalli`를 추가하고 `[권한 동기화]`를 안내했는가?
- [ ] `assets/template/firebase/유형D-익명대전형.html`을 `pages/middleschool/1/integer_halligalli.html`로 복사했는가?
- [ ] `dashboard-header.js?v=4.2`에 `data-pin-reset="false"`를 설정했는가?
- [ ] `FS_COLL = "integer_halligalli_records"` 및 `rtdbRoom(db, { roomsPath: 'rooms', indexPath: 'room_index', linked: [{ fs: FS_COLL, subs: ['nicknames'] }] })`를 설정했는가?
- [ ] `renderRoomEntrance`에서 `showGuestToggle: false`, `studentsCollectionRef: studentsRef`로 닉네임 이름표만 사용하고 `getRoomData`는 생략했는가?
- [ ] 방 생성 시 `playerMode` (`'2p'` / `'3p'`)를 선택받아 RTDB `settings`와 `room_index`에 저장했는가?
- [ ] 2인용은 방식 B(`centerCard` 포함, 라운드 종료 또는 `noBellTurns >= 10` 시 교체), 3인용은 방식 A(중앙 카드 없음, 1명 탈락 시 2인 방식 B 전환)로 구현했는가?
- [ ] 3인전 `onDisconnect`가 경기 전체를 폭파하지 않고 `eliminated/{currentUser}`만 표시하도록 수정했는가?
- [ ] 대시보드에 방 모드 배지(`[2인용]`/`[3인용]`), 학급 정확도 요약 카드, 참가자별 `종 성공`/`헛종`/`정확도`/`획득 카드`/`강퇴` 열, 실시간 매치 목록을 구현했는가?
- [ ] 템플릿의 ① 하트비트 트랜잭션, ② `onDisconnect` 해제, ③ `matchLock` 트랜잭션, ④ 활성 대기자 판정을 보존했는가?
- [ ] RTDB 빈 배열 `undefined` 방어(`Array.isArray`), `finishMatchAtomic` + `settleMatch`(`statsApplied` 트랜잭션), `escapeHtml`, `safeNumber`를 빠짐없이 적용했는가?
- [ ] `js/navbar.js` 메뉴에 `"정수 할리갈리"` 링크를 추가했는가?
