# 일차함수 알까기 설계 문서

> **문서 목적**: `pages/middleschool/1/gridgomoku.html`(좌표평면 오목)의 실시간 1:1 대전 구조를 바탕으로, **내 돌을 지나는 일차함수 식 `y = ax + b`를 세워 상대 돌을 좌표평면 밖으로 밀어내는 게임**을 만들기 위한 설계 문서입니다.
>
> **상태 (2027-01-01)**: 설계 단계입니다. 게임 페이지는 아직 없습니다. 배치·힘·돌 크기 값은 모의 실험으로 정했고(7장), 실제 수업에서는 시험하지 않았습니다.

---

## 1. 한눈에 보기

| 항목 | 내용 |
|---|---|
| 대상 단원 | 중2 일차함수: 기울기와 한 점, 또는 두 점을 알 때 일차함수의 식 구하기 |
| 인원 · 시간 | 1:1 자동 매칭, 한 판 약 5분 (차례 약 11번 × 30초로 계산한 값) |
| 입장 | 방 코드 4자리만 입력 (학번·PIN 없음, 오목과 같은 유형 D) |
| 승리 조건 | 상대 돌 5개를 모두 좌표평면 밖으로 밀어내기 |
| 기기 | 휴대폰 세로 화면 우선, PC는 2열 배치 |

**배우는 내용이 곧 조작이 되도록 합니다.** 직선이 내 돌을 정확히 지나야만 발사되므로, 학생은 매번 다음 과정을 거칩니다.

1. 내 돌과 상대 돌의 좌표를 읽는다.
2. 두 점을 보고 기울기 `a`를 정한다.
3. 내 돌의 좌표를 `y = ax + b`에 대입해 `b`를 구한다.

> 예: 내 돌 `(-4, -2)`로 상대 돌 `(0, 2)`를 맞히려면 `a = (2 − (−2)) / (0 − (−4)) = 1`이고, `-2 = -4 + b`에서 `b = 2`입니다. 시작 배치에서 `y = x + 2`를 입력하고 오른쪽, 힘 5로 쏘면, 맞은 돌이 같은 직선 위에 있는 상대 돌 `(2, 4)`를 쳐서 밖으로 내보냅니다.

---

## 2. 게임 규칙

### 2-1. 판과 돌

- 좌표평면은 오목과 같은 `-7 ~ 7`입니다. 돌의 중심이 `±7.5`를 벗어나면 아웃입니다.
- 돌은 각자 5개, 반지름은 0.4칸입니다.
- 시작 배치는 x축과 y축에 대해 모두 대칭이라 양쪽 조건이 같습니다.

| | 앞줄 | 뒷줄 |
|---|---|---|
| 흑 (선공) | `(-4, -2)`, `(0, -2)`, `(4, -2)` | `(-2, -4)`, `(2, -4)` |
| 백 (후공) | `(-4, 2)`, `(0, 2)`, `(4, 2)` | `(-2, 4)`, `(2, 4)` |

- 선공은 매칭할 때 무작위로 정합니다. 오목은 먼저 기다린 학생이 늘 흑이지만, 알까기는 잘하는 학생끼리 두면 선공이 유리하기 때문입니다(7장).

### 2-2. 한 차례

1. 내 돌 하나를 터치해 고릅니다.
2. 기울기 `a`를 룰렛으로 고르고, y절편 `b`를 키패드로 입력합니다.
3. 방향(`◀ 왼쪽` / `오른쪽 ▶`)과 힘(1~5)을 고릅니다.
4. `[발사]`를 누르면 식을 확인합니다.
   - **직선이 내 돌을 지나면** 돌이 직선을 따라 날아갑니다.
   - **지나지 않으면** 잘못된 직선을 빨간 점선으로 보여 주고, 대입한 결과를 알려 줍니다. 같은 차례에 **한 번 더** 입력할 수 있고, 또 틀리면 차례가 넘어갑니다.
5. 돌이 모두 멈추면 가장 가까운 격자점으로 옮긴 뒤 차례가 넘어갑니다.

> 틀렸을 때 안내 예: `x = -4를 대입하면 y = 1이에요. 내 돌의 y좌표는 -2예요.`

- 한 차례는 45초입니다. 시간이 지나면 차례가 넘어갑니다.
- 힘은 부딪히지 않았을 때 가는 거리입니다: 3, 6, 9, 12, 15칸. 기울기가 커도 같은 힘이면 같은 거리를 갑니다.
- 내 돌이 밖으로 나가도 아웃이므로, 힘 조절도 전략이 됩니다.

### 2-3. 수학적으로 지킬 것

- **기울기 0은 목록에 넣지 않습니다.** `a = 0`이면 일차함수가 아닙니다.
- **세로로는 쏠 수 없습니다.** `x = k`는 함수가 아닙니다. 시작 배치에서 상대 돌이 정면에 있는 것은 이를 알아차리게 하려는 의도입니다. 게임 방법 안내에 한 줄로 설명합니다.
- **돌이 멈추면 격자점으로 옮깁니다.** 돌의 좌표가 늘 정수여야 `b`를 손으로 계산할 수 있습니다.
- 식은 중학교 표기대로 보여 줍니다: `1x → x`, `-1x → -x`, `+ (-3) → - 3`, `b = 0`이면 생략, 분수는 세로 분수.

### 2-4. 난이도 (방을 만들 때 교사가 선택)

| 설정 | 선택지 | 기본값 |
|---|---|---|
| 기울기 범위 `slopeMode` | `integer`: ±1, ±2, ±3 / `fraction`: 정수 범위에 ±1/2, ±1/3, ±3/2, ±2/3 추가 | `integer` |
| 도움 `guide` | 끔 / 켬: 고른 돌의 좌표와 입력 중인 직선을 미리 보여 줌 | 끔 |

도움을 켜면 그림을 보며 숫자를 맞출 수 있어 연습 효과가 줄어듭니다. 처음 배우는 시간에만 켜는 것을 권합니다.

### 2-5. 승패

| 상황 | 결과 | `endReason` |
|---|---|---|
| 상대 돌이 모두 아웃 | 승리 | `clear` |
| 양쪽 마지막 돌이 한 번에 모두 아웃 | 무승부 | `clear` |
| 합계 30차례가 지남 | 남은 돌이 많은 쪽 승리, 같으면 무승부 | `turns` |
| 연속 4번 시간 초과 | 무승부 | `pass` |
| 연결 끊김 15초 초과, 자리 비움 65초 초과 | 몰수패 (오목과 같음) | `offline` |
| 강퇴 / 첫 차례 전 취소 / 통신 오류 | 오목과 같음 | `kick` / `abandoned` / `error` |

---

## 3. 화면

오목의 네 화면(입장, 관리자, 대기실, 게임)과 전환 방식을 그대로 씁니다. 바뀌는 곳은 게임 화면의 입력 영역입니다.

```
┌──────────────────────────────┐
│ ● 용감한 사자 5   ○ 파란 토끼 4 │  이름 + 남은 돌 수
│ ▓▓▓▓▓▓▓▓▓▓░░░░  (남은 시간)    │
│ ┌──────────────────────────┐ │
│ │        좌표평면 Canvas      │ │  내 돌 터치로 선택
│ └──────────────────────────┘ │
│        y = 2x − 3            │  입력 중인 식
│  기울기 a [◀ 2 ▶]  y절편 b [-3] │  b를 누르면 키패드
│  [◀ 왼쪽][오른쪽 ▶] 힘 ●●●○○   │
│  [          발사!          ]  │
└──────────────────────────────┘
```

- **휴대폰**: 위 순서대로 쌓습니다. 360×640에서도 좌표평면과 `[발사]`가 스크롤 없이 함께 보여야 합니다. 오목은 입력이 판보다 위에 있지만, 여기서는 돌을 먼저 고르므로 판을 위에 둡니다.
- **PC (992px 이상)**: 오목처럼 왼쪽에 좌표평면, 오른쪽에 나머지를 둡니다.
- **기울기 `a`**: 오목의 룰렛을 재사용합니다. 분수 항목 때문에 칸 너비를 넓힙니다.
- **y절편 `b`**: 키패드(`0~9`, `±`, `⌫`)를 씁니다. `a = 3`이면 `b`가 -28 ~ 28까지 나와 룰렛으로 고르기에는 깁니다. 분수 모드에서는 `/` 키가 추가됩니다. 휴대폰 자판이 올라와 판을 가리지 않도록 자체 키패드로 만듭니다.
- **돌 선택**: 휴대폰에서 한 칸이 약 23px이라, 터치한 곳에서 1.2칸 안에 있는 가장 가까운 내 돌을 고릅니다.
- **좌표평면**: 흑백 모두 같은 방향으로 봅니다. 상대 화면을 뒤집으면 좌표가 달라집니다.
- **발사 뒤**: 쏜 직선과 식을 다음 발사 때까지 옅게 남깁니다. 상대가 세운 식도 보고 배울 수 있습니다.

---

## 4. 오목에서 가져올 것과 바꿀 것

### 4-1. 거의 그대로 (경로 이름과 문구만 변경)

| 기능 | 오목의 함수 |
|---|---|
| 입장, 닉네임 충돌 처리 | `renderRoomEntrance()`의 `onJoin` |
| 접속 유지, 재연결 | `startHeartbeat`, `updateHeartbeat`, `armPlayerDisconnect`, `.info/connected` 구독, `handleVisibility` |
| 대기실, 매칭 | `enterWaitingRoom`, `joinQueue`, `rejoinQueue`, `isActiveWaiter`, `attemptSmartMatch` |
| 경기 종료, 몰수 | `finishMatchAtomic`, `triggerSelfForfeit`, `triggerOpponentForfeit`, `resolveMyMatch` |
| 방 관리, 강퇴 | `loadAdminRooms`, `startAdminMonitoring`, `bindDeleteRoomButton` |
| 정리 | `cleanupMatchSubs`, `cleanupWaiting`, `cleanupAdmin`, `cleanupAll` |

### 4-2. 고칠 함수

| 함수 | 바꿀 내용 |
|---|---|
| `attemptSmartMatch` | 선공을 무작위로 정하고, 새 경기에 시작 배치 `stones`를 넣음 |
| `settleMatch` | 승·패와 함께 식 정확도(`exact`, `miss`)를 `players`에 더함 |
| `submitMove` → `submitShot` | 5-3의 트랜잭션으로 교체 |
| `startGameSync` | 새 발사가 오면 재생하고, 재생이 끝난 뒤 화면을 갱신 |
| `checkTimer` | 재생 시간 동안은 남은 시간을 45초로 고정 (`turnStartAt`이 미래일 수 있음) |
| `updateGameUI` | 결과 화면은 마지막 발사의 재생이 끝난 뒤 표시 |
| `renderAdminBoard` | `식 정확도` 열 추가 |
| `initBoard`, `drawBoard` | 판 둘레 반 칸 여백, 실수 좌표의 돌, 직선, 선택 표시 |

차례 판정은 `moves.length` 대신 `turn` 숫자를 씁니다. 오목에서 `moves.length === 0`으로 확인하는 곳(경기 취소 버튼, 매칭 불일치 감지)은 `turn === 0 && misses === 0`으로 바꿉니다.

### 4-3. 새로 만들 함수

| 함수 | 역할 |
|---|---|
| `isLineThroughStone(a, b, stone)` | 정수 곱셈으로만 비교해 분수도 오차 없이 판정 |
| `formatLinearEquation(a, b)` | 2-3의 표기 규칙대로 식 만들기 |
| `simulateShot(stones, shot)` | 물리 계산. 결과 위치와 재생용 경로를 돌려줌 |
| `snapToGrid(stones)` | 멈춘 돌을 격자점으로 이동 |
| `playShotAnimation(shot)` | 경로 재생 |
| `renderKeypad()` | y절편 입력 |

오목의 `buildBoard`, `checkWin`, `trailingPassCount`는 쓰지 않습니다. 연속 시간 초과는 경기 데이터의 `passes`로 셉니다.

---

## 5. 핵심 로직

### 5-1. 설정 상수

```js
const HALF_N = 7;                          // 좌표 -7 ~ 7
const OUT_LIMIT = 7.5;                     // 중심이 이 값을 넘으면 아웃
const STONE_RADIUS = 0.4;                  // 칸 단위
const POWER_DISTANCES = [3, 6, 9, 12, 15]; // 힘 1~5의 이동 거리
const FRICTION = 10;                       // 감속도 (칸/초²)
const RESTITUTION = 0.95;                  // 반발 계수
const PHYSICS_DT = 1 / 120;                // 고정 시간 간격 (초)
const PLAYBACK_SLOWDOWN = 1.6;             // 재생을 느리게 하는 배율
const TURN_LIMIT_SEC = 45;
const MAX_TRIES = 2;                       // 한 차례에 식을 낼 수 있는 횟수
const MAX_TURNS = 30;                      // 양쪽 합계
const MAX_CONSECUTIVE_PASS = 4;
const SLOPES = {                           // [분자, 분모]. 음수는 자동으로 추가
    integer: [[1, 1], [2, 1], [3, 1]],
    fraction: [[1, 3], [1, 2], [2, 3], [1, 1], [3, 2], [2, 1], [3, 1]]
};
```

접속·매칭 관련 상수는 오목 값을 그대로 씁니다.

### 5-2. 식 판정과 물리 계산

- **판정**: `a = n/d`, `b = m/e`, 돌 `(p, q)`일 때 `q·d·e === n·p·e + m·d`이면 지납니다. 약분하지 않은 분수(`-4/2`)도 정답입니다. 분모 0은 입력을 막습니다.
- **처음 속도**: 방향은 `±(d, n) / √(d² + n²)`, 빠르기는 `√(2 × FRICTION × 거리)`입니다.
- **충돌**: 무게가 같은 원끼리의 충돌입니다. 겹친 만큼 밀어낸 뒤, 중심을 잇는 방향의 속도만 주고받습니다.
- **격자점 이동**: 격자점에 가까운 돌부터 가장 가까운 빈 격자점에 놓습니다. 거리가 같으면 돌 번호 순서로 정합니다. 결과는 `-7 ~ 7` 안으로 제한합니다.
- **기기마다 같은 결과**: 사칙연산과 `Math.sqrt`만 씁니다. `Math.sin` 같은 함수는 브라우저마다 끝자리가 다를 수 있습니다. 그래도 최종 위치는 늘 서버에 저장된 값을 따릅니다.

### 5-3. 발사 처리 순서

1. 쏜 학생의 기기가 `simulateShot()`으로 결과를 먼저 계산합니다.
2. `matches/{id}`에 `runTransaction`을 실행합니다. 경기 중인지, 내 차례인지, `turn`이 계산할 때와 같은지 확인합니다.
3. 식이 맞으면 `stones`, `last`, `turn + 1`, `misses = 0`, `passes = 0`을 한 번에 쓰고, 승패가 났으면 `status`와 `winner`도 함께 씁니다.
4. 식이 틀리면 `misses + 1`을 씁니다. 2가 되면 차례를 넘깁니다. 서버에 저장하므로 새로고침해도 기회가 다시 생기지 않습니다.
5. 다음 차례의 시작 시각 `turnStartAt`은 `서버 시각 + 재생 시간 + 0.5초`로 씁니다. 상대가 재생을 보는 동안 시간을 잃지 않게 하기 위해서입니다.
6. 두 기기는 `last.before`의 배치에서 같은 계산을 다시 해 재생하고, 끝나면 서버의 `stones`로 맞춥니다.

**재생을 건너뛰는 경우**: 새로고침이나 재접속 뒤 처음 받은 데이터, 다른 탭에 있다가 돌아왔을 때, 기기의 `동작 줄이기` 설정이 켜져 있을 때는 최종 위치를 바로 보여 줍니다.

---

## 6. 데이터와 연동

### 6-1. 저장 위치

기존 `gridgomoku` Realtime Database에 새 경로를 추가하는 방식을 권합니다. 가이드북 7장의 권장 방식이고, 교사 권한(`teacher_uids`)이 이미 등록되어 있어 **규칙만 추가**하면 됩니다. 대신 오목과 동시 접속 한도를 나누어 씁니다.

| 저장소 | 경로 | 내용 |
|---|---|---|
| RTDB `rtdbGridGomoku` | `linear_flick_rooms/{방}` | 방, 대기열, 참가자, 경기 |
| RTDB `rtdbGridGomoku` | `linear_flick_room_index/{방}` | 교사용 방 목록 |
| Firestore | `linear_flick_records/{방}/nicknames/{닉}` | 닉네임 중복 방지용 빈 문서 |

```js
const roomKit = rtdbRoom(db, {
    roomsPath: 'linear_flick_rooms', indexPath: 'linear_flick_room_index',
    linked: [{ fs: 'linear_flick_records', subs: ['nicknames'] }]
});
```

### 6-2. 방 구조

`waiting`과 `matchLock`은 오목과 같습니다.

```jsonc
{
  "status": "playing",
  "settings": { "slopeMode": "integer", "guide": false },
  "players": {
    "용감한 사자": {
      // 오목의 필드 + 식 정확도
      "wins": 2, "losses": 1, "exact": 14, "miss": 5
    }
  },
  "matches": {
    "matchId": {
      "player1": "용감한 사자",   // 흑, 선공
      "player2": "파란 토끼",     // 백, 후공
      "status": "playing",
      "turn": 7,                 // 짝수면 흑 차례
      "misses": 0,               // 이번 차례에 틀린 횟수
      "passes": 0,               // 연속 시간 초과 횟수
      "turnStartAt": 1700000000000,
      "stones": { "b1": { "x": -4, "y": -2 }, "w3": { "x": 4, "y": 2 } },   // 아웃된 돌은 삭제
      "last": {
        "turn": 6, "stone": "b1", "a": [1, 1], "b": [2, 1], "dir": 1, "power": 5,
        "before": { "b1": { "x": -4, "y": -2 } }   // 발사 직전의 모든 돌
      },
      "stats": { "black": { "exact": 3, "miss": 1 }, "white": { "exact": 3, "miss": 0 } }
      // 끝나면 winner, endReason, statsApplied 추가 (오목과 같음)
    }
  }
}
```

### 6-3. RTDB 규칙 초안

`gridgomoku` 규칙의 `"rules"` 안에 **추가**합니다. 기존 오목 규칙은 지우지 않습니다. 가이드북의 협동 디펜스 규칙을 바탕으로 쓴 초안이며 아직 시험하지 않았습니다. 게시하기 전에 지금 규칙을 백업하고, 콘솔에 있는 `gomoku_rooms` 규칙과 비교하세요.

```json
"linear_flick_room_index": {
  ".read": "auth != null && (auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2' || root.child('teacher_uids').child(auth.uid).val() === true)",
  "$room": { ".write": "auth != null && (auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2' || root.child('teacher_uids').child(auth.uid).val() === true)" }
},
"linear_flick_rooms": {
  ".read": "auth != null && (auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2' || root.child('teacher_uids').child(auth.uid).val() === true)",
  "$room": {
    ".write": "auth != null && (auth.uid === '81v0uN5YhFOFXtxn9xisGh5CTka2' || root.child('teacher_uids').child(auth.uid).val() === true)",
    "status": { ".read": true },
    "settings": { ".read": true },
    "matchLock": {
      ".read": true,
      ".write": "root.child('linear_flick_rooms').child($room).child('status').exists()",
      ".validate": "newData.hasChildren(['by', 'until']) && newData.child('until').isNumber() && newData.child('until').val() <= now + 60000"
    },
    "waiting": {
      ".read": true,
      ".indexOn": "joinedAt",
      "$nick": {
        ".write": "root.child('linear_flick_rooms').child($room).child('status').exists()",
        ".validate": "$nick.length <= 30 && newData.hasChildren(['joinedAt', 'alive']) && newData.parent().parent().child('players').child($nick).exists()"
      }
    },
    "players": {
      "$nick": {
        ".read": true,
        ".write": "root.child('linear_flick_rooms').child($room).child('status').exists()",
        ".validate": "$nick.length <= 30 && newData.hasChildren(['nickname', 'joinedAt']) && newData.child('nickname').val() === $nick",
        "studentId": { ".validate": false }
      }
    },
    "matches": {
      "$match": {
        ".read": true,
        ".write": "root.child('linear_flick_rooms').child($room).child('status').exists()",
        ".validate": "$match.length <= 40 && newData.hasChildren(['player1', 'player2', 'status', 'turn'])"
      }
    }
  }
}
```

학생은 로그인하지 않으므로, 개발자 도구로 경기 데이터를 고치는 것까지는 막지 못합니다. 오목과 같은 한계입니다.

### 6-4. 교사 대시보드

오목의 표에 `식 정확도` 열을 더합니다.

`닉네임 | 상태 | 대전 현황 | 승 | 패 | 승률 | 식 정확도 | 관리`

- 식 정확도 = 내 돌을 지난 식의 수 ÷ 제출한 식의 수. 예: `74% (14/19)`
- 시간 초과는 넣지 않고, 경기가 끝날 때 더합니다. 승률이 낮아도 식을 잘 세우는 학생, 식 세우기를 어려워하는 학생을 알아볼 수 있습니다.

### 6-5. 만들거나 고칠 파일

| 파일 | 내용 |
|---|---|
| `pages/middleschool/2/linear_flick.html` | 게임 페이지 (새 파일, HTML·CSS·JS 한 파일) |
| `js/navbar.js` | `중2 수학`에 `{ "name": "일차함수 알까기", "path": "pages/middleschool/2/linear_flick.html" }` 추가 |
| `sitemap.xml` | 새 주소 추가 |
| `assets/template/firebase/가이드북.md` | 활동별 현황표, 유형 D 목록, RTDB 표에 추가 |
| `assets/images/linear_flick/` | 게임 방법 안내 이미지 (완성 뒤 촬영) |

공용 모듈은 오목과 같은 버전을 불러옵니다: `room-auth.js?v=4.5`, `game-kit.js?v=4.8`, `dashboard-header.js?v=4.2`. `js/firebase-config.js`와 `account_manager.html`은 고치지 않습니다.

---

## 7. 모의 실험 결과

5장의 값으로 컴퓨터끼리 설정마다 400판씩 두게 했습니다. "최선"은 매번 가장 이득인 수를 고르고, "보통"은 40%만 그렇게 하고 나머지는 무작위로 쏩니다. 식을 틀리는 경우와 시간 초과는 넣지 않았습니다.

| 기울기 | 실력 | 평균 차례 수 | 선공 승률 |
|---|---|---|---|
| 정수 | 보통 | 11.4 | 51% |
| 정수 | 최선 | 13.3 | 66% |
| 분수 | 보통 | 10.6 | 52% |
| 분수 | 최선 | 9.9 | 71% |

- **첫 차례부터 성공할 수 있습니다.** 정수 모드의 첫 발사 300가지 중 26가지가 내 돌을 잃지 않고 상대 돌 하나를 내보냅니다. 한 번에 두 개를 내보내는 수는 없습니다.
- **교착이 없습니다.** 모든 판이 80차례 안에 끝났습니다.
- **재생이 짧습니다.** 실제 움직임은 보통 약 1초, 가장 길 때 1.7초입니다. 1.6배 느리게 재생하면 최대 약 2.8초입니다.
- **격자점 이동이 자연스럽습니다.** 최대 0.72칸 움직였습니다. 두 돌이 같은 격자점을 다툰 경우는 약 130만 번 중 6번이었습니다.
- **힘을 4, 6, 8, 10, 12칸으로 줄여도** 최선끼리의 선공 승률은 64%로 비슷하고, 차례 수만 16.1로 늘었습니다. 그래서 3~15칸을 유지합니다.

---

## 8. 구현 순서와 확인 목록

**순서**

1. 혼자 두는 화면: 좌표평면, 입력, 식 판정, 물리 계산, 재생
2. 오목의 입장·매칭·접속 코드를 옮기고 `submitShot` 연결
3. 대시보드, 방 설정
4. RTDB 규칙 게시 → 실제 기기 2대로 시험
5. 메뉴, 사이트맵, 가이드북, 게임 방법 이미지

**확인 목록**

- [ ] 식 판정: 음수, `b = 0`, 분수, 약분하지 않은 분수
- [ ] 식 표기: `y = x`, `y = -x + 3`, `y = 1/2x - 5/2`
- [ ] 두 기기에서 발사 뒤 돌 위치가 같음
- [ ] 두 번 틀리면 차례가 넘어가고, 새로고침해도 기회가 늘지 않음
- [ ] 재생하는 동안 다음 학생의 시간이 줄지 않음
- [ ] 마지막 돌이 나가는 장면을 본 뒤 결과가 나옴
- [ ] 재생 중 새로고침, 다른 탭, 와이파이 끊김 뒤 복귀
- [ ] 연타와 동시 발사에도 한 번만 처리됨
- [ ] 360×640에서 판과 `[발사]`가 한 화면에 보임
- [ ] 강퇴, 몰수, 취소, 방 삭제가 오목과 같게 동작
- [ ] 학생 화면 F12 콘솔에 `permission_denied` 없음

---

## 9. 구현 전에 정할 것

아래는 기본값으로 정해 두었습니다. 다르게 원하면 구현 전에 바꾸면 됩니다.

| 항목 | 지금 기본값 | 다른 방법 |
|---|---|---|
| 식을 틀렸을 때 | 한 번 더 기회 | 바로 차례 넘김 (긴장감은 높지만 어려워하는 학생에게 불리) |
| 학생 기록 | 익명 (유형 D) | 학번 인증 (유형 C): 평가에 쓸 수 있지만 입장이 길어짐 |
| 데이터베이스 | 오목 DB에 경로 추가 | 새 RTDB: 접속 한도가 따로지만 설정과 `[권한 동기화]`가 더 필요 |
| 제한 시간 | 45초 | 분수 모드는 60초로 늘리기 |
