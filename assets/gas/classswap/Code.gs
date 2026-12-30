/**
 * ============================================================
 *  반편성 맞교환 도우미  -  code.gs (서버)
 * ============================================================
 *  - 현재 스크립트가 연결된 구글 시트를 데이터베이스로 사용합니다.
 *  - 같은 학년 · 다른 반 · 같은 성별 · 기준성적 차이 100점 이내의 학생끼리만
 *    1:1로 맞교환하므로 학급 인원과 성비는 항상 그대로 유지됩니다.
 */

// ▼ 맞교환 후보로 보여줄 기준성적 최대 차이 (이 숫자만 바꾸면 화면과 검사에 모두 적용됩니다)
const SCORE_GAP = 100;

// ▼ 시트 이름
const SHEET_STUDENT = '학생명단';
const SHEET_CONDITION = '배정조건';
const SHEET_HISTORY = '교체이력';
const SHEET_KEY = '주요학생';
const SHEET_ORIGINAL = '학생명단_원본'; // 첫 변경 직전에 자동으로 만들어지는 원본 사본

// ▼ 시트별 헤더(1행) 정의
const SHEET_SCHEMA = [
  {
    name: SHEET_STUDENT,
    headers: ['학년', '반', '번호', '성명', '생년월일', '성별', '기준성적',
              '이전학년', '이전반', '이전번호', '특이사항', '학생ID']
  },
  {
    name: SHEET_CONDITION,
    headers: ['조건ID', '유형', '사유', '처리수준', '학생ID목록', '학생이름', '메모', '등록일']
  },
  {
    name: SHEET_HISTORY,
    headers: ['이력ID', '일시', '학생A_ID', '학생A', 'A변경전', 'A변경후',
              '학생B_ID', '학생B', 'B변경전', 'B변경후', '상태', '처리자']
  },
  {
    name: SHEET_KEY, // 명단에서 강조해서 보여줄 학생
    headers: ['학생ID', '성명', '등록일']
  }
];

// ▼ 배정 조건 종류
//   types : 선택할 수 있는 유형 (분리 = 서로 다른 반, 동반 = 같은 반)
//   level : 어기는 교체를 하려 할 때의 처리 (차단 = 교체 불가, 경고 = 확인 후 가능)
const CONDITION_RULES = [
  { reason: '분리 배치', types: ['분리'],        level: '경고', desc: '다른 반' },
  { reason: '함께 배치', types: ['동반'],        level: '경고', desc: '같은 반' },
  { reason: '쌍둥이',   types: ['분리', '동반'], level: '경고', desc: '보호자 희망에 따라 선택' },
  { reason: '동명이인', types: ['분리'],         level: '경고', desc: '비슷한 이름은 다른 반' }
];

// ▼ 예전 이름으로 이미 등록된 조건을 새 이름으로 바꿔 읽기 위한 표
const OLD_REASONS = {
  '학교폭력': '분리 배치', '갈등관계': '분리 배치', '분리 배치 필요': '분리 배치',
  '도우미': '함께 배치', '함께 배치 필요': '함께 배치'
};


/* ============================================================
 *  1. 웹 앱 진입점 / 시트 메뉴 / 시트 직접 수정 감지
 * ============================================================ */

/** 웹 앱 주소로 접속하면 index.html 화면을 보여줍니다. */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('반편성 맞교환 도우미')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/** 구글 시트를 열면 상단에 커스텀 메뉴를 만듭니다. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏫 반편성 도우미')
    .addItem('DB 세팅 및 초기화', 'openSetupDialog')
    .addToUi();
}

/** 시트에서 셀을 직접 고쳐도 웹 앱 화면에 동기화되도록 '데이터 버전'을 올립니다. */
function onEdit(e) {
  const name = e && e.range ? e.range.getSheet().getName() : '';
  if (SHEET_SCHEMA.some(function (s) { return s.name === name; })) touchVersion_();
}


/* ============================================================
 *  2. 실시간 동기화용 데이터 버전
 *     - 데이터가 바뀔 때마다 버전 숫자가 커집니다.
 *     - 각 선생님의 화면은 몇 초마다 이 숫자만 확인하고,
 *       숫자가 바뀌었을 때만 전체 데이터를 다시 받아옵니다.
 * ============================================================ */

/** 현재 데이터 버전을 돌려줍니다. (화면에서 주기적으로 호출) */
function getVersion() {
  const cache = CacheService.getScriptCache();
  let v = cache.get('DATA_VERSION');
  if (!v) {
    // 캐시는 일정 시간이 지나면 사라지므로, 없으면 저장소에서 읽어 다시 채웁니다.
    v = PropertiesService.getScriptProperties().getProperty('DATA_VERSION') || '1';
    cache.put('DATA_VERSION', v, 21600);
  }
  return Number(v);
}

/** 데이터가 바뀌었음을 표시합니다. */
function touchVersion_() {
  const next = String(Math.max(Date.now(), getVersion() + 1));
  PropertiesService.getScriptProperties().setProperty('DATA_VERSION', next);
  CacheService.getScriptCache().put('DATA_VERSION', next, 21600);
}


/* ============================================================
 *  3. 공통 도우미 함수
 * ============================================================ */

/** 사용자에게 그대로 보여줄 안내 메시지용 오류를 만듭니다. */
function notice_(message) {
  const err = new Error(message);
  err.isNotice = true;
  return err;
}

/** 안내 메시지는 {ok:false}로 바꿔 돌려주고, 예상하지 못한 오류는 그대로 던집니다. */
function respond_(fn) {
  try {
    const result = fn() || {};
    result.ok = true;
    return result;
  } catch (err) {
    if (err && err.isNotice) return { ok: false, message: err.message };
    throw err;
  }
}

/** 여러 선생님이 동시에 저장해도 데이터가 꼬이지 않도록 한 번에 하나씩 처리합니다. */
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw notice_('다른 선생님의 변경을 저장하고 있습니다. 잠시 후 다시 시도해 주세요.');
  }
  try {
    return fn();
  } finally {
    SpreadsheetApp.flush(); // 시트에 완전히 기록한 뒤 잠금을 풉니다.
    lock.releaseLock();
  }
}

/** 시트를 찾습니다. 없으면 친절한 안내 메시지를 냅니다. */
function getSheet_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) {
    throw notice_('[' + name + '] 시트가 없습니다. 구글 시트 상단 [반편성 도우미] > [DB 세팅 및 초기화]를 먼저 실행해 주세요.');
  }
  return sheet;
}

/** 시트 전체를 읽어 { sheet, col(헤더→열 번호), rows } 형태로 돌려줍니다. */
function readTable_(name) {
  const sheet = getSheet_(name);
  const values = sheet.getDataRange().getValues();
  const col = {};
  values[0].forEach(function (h, i) {
    const key = String(h).replace(/\s/g, '');
    if (key && col[key] === undefined) col[key] = i;
  });
  const schema = SHEET_SCHEMA.filter(function (s) { return s.name === name; })[0];
  const missing = schema.headers.filter(function (h) { return col[h] === undefined; });
  if (missing.length) {
    throw notice_('[' + name + '] 시트 1행에 다음 항목이 없습니다: ' + missing.join(', ') +
      '\n[DB 세팅 및 초기화] > [안전 세팅]을 실행하면 빠진 항목이 추가됩니다.');
  }
  return { sheet: sheet, col: col, rows: values.slice(1) };
}

/** { 헤더: 값 } 형태의 한 줄을 헤더 위치에 맞춰 시트 맨 아래에 추가합니다. */
function appendByHeader_(table, row) {
  const width = Math.max.apply(null, Object.keys(table.col).map(function (h) { return table.col[h]; })) + 1;
  const line = [];
  for (let i = 0; i < width; i++) line.push('');
  Object.keys(row).forEach(function (h) { if (table.col[h] !== undefined) line[table.col[h]] = row[h]; });
  table.sheet.appendRow(line);
}

/** '4학년', '2반', '15번'처럼 입력해도 숫자 부분만 비교하도록 정리합니다. */
function cleanUnit_(value, unit) {
  return String(value === null || value === undefined ? '' : value)
    .trim().replace(new RegExp('\\s*' + unit + '$'), '');
}

/** 성별 표기(남/남자/M, 여/여자/F)를 '남' 또는 '여'로 통일합니다. */
function cleanGender_(value) {
  const s = String(value || '').trim().toUpperCase();
  if (/^(남|M)/.test(s)) return '남';
  if (/^(여|F|W)/.test(s)) return '여';
  return '';
}

/** 기준성적을 숫자로 바꿉니다. 비어 있거나 숫자가 아니면 null입니다. */
function cleanScore_(value) {
  if (typeof value === 'number') return value;
  const s = String(value || '').replace(/[,\s점]/g, '');
  return s !== '' && !isNaN(Number(s)) ? Number(s) : null;
}

/** 메모 등이 '='로 시작할 때 시트 수식으로 실행되지 않도록 막습니다. */
function safeText_(value, maxLength) {
  const s = String(value || '').trim().slice(0, maxLength || 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** 동명이인 비교용 이름: '김민준A', '김민준(1)'처럼 뒤에 붙인 구분 표시는 떼고 비교합니다. */
function baseName_(name) {
  const s = String(name).replace(/\s/g, '');
  return s.replace(/[A-Za-z0-9()]+$/, '') || s;
}

/** 일시를 문자열로 바꿉니다. (Date 객체는 화면으로 직접 보낼 수 없습니다) */
function formatTime_(value) {
  if (!(value instanceof Date)) return String(value || '');
  return Utilities.formatDate(value, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm');
}

/** 처리한 사람의 이메일입니다. 계정 종류에 따라 구글이 알려주지 않으면 빈칸으로 둡니다. */
function currentUser_() {
  try {
    return Session.getActiveUser().getEmail() || '';
  } catch (err) {
    return '';
  }
}


/* ============================================================
 *  4. 데이터 읽기
 * ============================================================ */

/** 학생명단을 읽습니다. row는 실제 시트의 행 번호입니다. */
function readStudents_() {
  const table = readTable_(SHEET_STUDENT);
  const c = table.col;
  const list = [];
  table.rows.forEach(function (r, i) {
    const name = String(r[c['성명']]).trim();
    if (!name) return; // 성명이 없는 행은 건너뜁니다.
    list.push({
      id: String(r[c['학생ID']]).trim(),
      row: i + 2,
      grade: cleanUnit_(r[c['학년']], '학년'),
      cls: cleanUnit_(r[c['반']], '반'),
      num: cleanUnit_(r[c['번호']], '번'),
      name: name,
      gender: cleanGender_(r[c['성별']]),
      score: cleanScore_(r[c['기준성적']]),
      prev: [cleanUnit_(r[c['이전학년']], '학년'), cleanUnit_(r[c['이전반']], '반'), cleanUnit_(r[c['이전번호']], '번')],
      rawCls: r[c['반']],   // 시트에 적힌 원래 표기(교체할 때 그대로 사용)
      rawNum: r[c['번호']]
    });
  });
  table.list = list;
  return table;
}

/** 학생ID가 비어 있거나 중복된 학생이 있는지 확인합니다. */
function needsIds_(list) {
  const seen = {};
  return list.some(function (s) {
    if (!s.id || seen[s.id]) return true;
    seen[s.id] = true;
    return false;
  });
}

/** 비어 있거나 중복된 학생ID를 새로 부여합니다. (잠금 상태에서만 호출) */
function assignIds_(table) {
  let max = 0;
  const track = function (id) {
    const m = String(id).match(/^S(\d+)$/);
    if (m) max = Math.max(max, Number(m[1]));
  };
  table.list.forEach(function (s) { track(s.id); });
  // 예전 조건·이력에 남아 있는 ID를 다른 학생에게 다시 주지 않도록 함께 확인합니다.
  const cond = readTable_(SHEET_CONDITION);
  cond.rows.forEach(function (r) { String(r[cond.col['학생ID목록']]).split(',').forEach(function (v) { track(v.trim()); }); });
  const hist = readTable_(SHEET_HISTORY);
  hist.rows.forEach(function (r) { track(r[hist.col['학생A_ID']]); track(r[hist.col['학생B_ID']]); });
  const key = readTable_(SHEET_KEY);
  key.rows.forEach(function (r) { track(r[key.col['학생ID']]); });

  const seen = {};
  table.list.forEach(function (s) {
    if (!s.id || seen[s.id]) {
      max += 1;
      s.id = 'S' + ('0000' + max).slice(-Math.max(4, String(max).length));
    }
    seen[s.id] = true;
  });
  // 학생ID 열만 한 번에 기록합니다.
  const column = table.rows.map(function () { return ['']; });
  table.list.forEach(function (s) { column[s.row - 2][0] = s.id; });
  table.sheet.getRange(2, table.col['학생ID'] + 1, column.length, 1).setValues(column);
}

/** 배정조건 시트 + 자동으로 찾은 동명이인을 합쳐 조건 목록을 만듭니다. */
function readConditions_(students) {
  const byId = {};
  students.forEach(function (s) { byId[s.id] = s; });

  const table = readTable_(SHEET_CONDITION);
  const c = table.col;
  const list = [];
  table.rows.forEach(function (r, i) {
    const id = String(r[c['조건ID']]).trim();
    const ids = String(r[c['학생ID목록']]).split(',').map(function (v) { return v.trim(); }).filter(String);
    if (!id || !ids.length) return;
    const names = String(r[c['학생이름']]).split(',').map(function (v) { return v.trim(); });
    // 등록할 때의 이름과 지금 명단의 이름이 다르면 엉뚱한 학생에게 적용되지 않도록 제외합니다.
    const members = ids.filter(function (sid, k) {
      return byId[sid] && (!names[k] || names[k] === byId[sid].name);
    });
    // 예전 이름(학교폭력 등)으로 등록된 조건은 새 이름과 새 처리수준으로 바꿔 읽습니다.
    const reason = String(r[c['사유']]).trim();
    const renamed = CONDITION_RULES.filter(function (rule) { return rule.reason === OLD_REASONS[reason]; })[0];
    const level = renamed ? renamed.level : String(r[c['처리수준']]).trim();
    list.push({
      id: id, row: i + 2,
      type: String(r[c['유형']]).trim() === '동반' ? '동반' : '분리',
      reason: renamed ? renamed.reason : reason,
      level: level === '차단' ? '차단' : '경고',
      members: members,
      names: names,
      memo: String(r[c['메모']] || ''),
      broken: members.length !== ids.length, // 명단에서 찾을 수 없는 학생이 있음
      auto: false
    });
  });

  // 같은 학년에서 이름이 완전히 같은 학생은 자동으로 '분리(경고)' 조건을 적용합니다.
  const groups = {};
  students.forEach(function (s) {
    const key = s.grade + '|' + baseName_(s.name);
    (groups[key] = groups[key] || []).push(s);
  });
  Object.keys(groups).forEach(function (key) {
    const g = groups[key];
    if (g.length < 2) return;
    list.push({
      id: 'AUTO|' + key, type: '분리', reason: '동명이인', level: '경고',
      members: g.map(function (s) { return s.id; }),
      names: g.map(function (s) { return s.name; }),
      memo: '', broken: false, auto: true
    });
  });
  table.list = list;
  return table;
}

/** 주요 학생의 학생ID 목록을 읽습니다. 등록 당시와 이름이 다르면 다른 학생으로 보고 제외합니다. */
function readKeyIds_(students) {
  const names = {};
  students.forEach(function (s) { names[s.id] = s.name; });
  const table = readTable_(SHEET_KEY);
  const c = table.col;
  return table.rows
    .filter(function (r) { return names[r[c['학생ID']]] && names[r[c['학생ID']]] === String(r[c['성명']]).trim(); })
    .map(function (r) { return String(r[c['학생ID']]); });
}

/** 최근 교체 이력 200건을 최신순으로 읽습니다. */
function readHistory_() {
  const table = readTable_(SHEET_HISTORY);
  const c = table.col;
  return table.rows
    .filter(function (r) { return String(r[c['이력ID']]).trim(); })
    .slice(-200).reverse()
    .map(function (r) {
      return {
        id: String(r[c['이력ID']]), aId: String(r[c['학생A_ID']]), bId: String(r[c['학생B_ID']]), time: formatTime_(r[c['일시']]),
        a: String(r[c['학생A']]), aFrom: String(r[c['A변경전']]), aTo: String(r[c['A변경후']]),
        b: String(r[c['학생B']]), bFrom: String(r[c['B변경전']]), bTo: String(r[c['B변경후']]),
        status: String(r[c['상태']]), user: String(r[c['처리자']] || '')
      };
    });
}

/** 비어 있거나 겹치는 값 등 확인이 필요한 데이터를 찾습니다. */
function findIssues_(students) {
  const issues = [];
  const seats = {};
  students.forEach(function (s) {
    const where = s.row + '행 ' + s.name;
    const empty = [];
    if (!s.grade) empty.push('학년');
    if (!s.cls) empty.push('반');
    if (!s.num) empty.push('번호');
    if (!s.gender) empty.push('성별');
    if (s.score === null) empty.push('기준성적');
    if (empty.length) issues.push(where + ': ' + empty.join(', ') + ' 확인 필요');
    if (s.grade && s.cls && s.num) {
      const seat = s.grade + '학년 ' + s.cls + '반 ' + s.num + '번';
      if (seats[seat]) issues.push(where + ': ' + seat + '이 ' + seats[seat] + ' 학생과 겹침');
      else seats[seat] = s.name;
    }
  });
  return issues;
}

/** 화면에 필요한 모든 데이터를 모읍니다. 생년월일과 특이사항은 화면으로 보내지 않습니다. */
function buildData_() {
  const version = getVersion(); // 읽는 도중 바뀌어도 놓치지 않도록 버전을 먼저 읽습니다.
  const students = readStudents_().list;
  return {
    version: version,
    gap: SCORE_GAP,
    rules: CONDITION_RULES,
    students: students.map(function (s) {
      return { id: s.id, grade: s.grade, cls: s.cls, num: s.num, name: s.name, gender: s.gender, score: s.score, prev: s.prev };
    }),
    conditions: readConditions_(students).list.map(function (c) {
      return { id: c.id, type: c.type, reason: c.reason, level: c.level, members: c.members, names: c.names, memo: c.memo, broken: c.broken, auto: c.auto };
    }),
    keyIds: readKeyIds_(students),
    history: readHistory_(),
    issues: findIssues_(students)
  };
}

/** [화면 호출] 전체 데이터를 불러옵니다. 새로 입력된 학생에게는 학생ID를 자동으로 부여합니다. */
function getAllData() {
  return respond_(function () {
    if (needsIds_(readStudents_().list)) {
      withLock_(function () {
        const table = readStudents_();
        if (needsIds_(table.list)) {
          assignIds_(table);
          touchVersion_();
        }
      });
    }
    return { data: buildData_() };
  });
}


/* ============================================================
 *  5. 배정 조건 검사
 * ============================================================ */

/**
 * 조건을 어기고 있는 학생 쌍을 찾습니다.
 * seatOf(id)는 그 학생의 '학년|반'을 돌려주는 함수입니다.
 */
function violatingPairs_(cond, seatOf) {
  const pairs = [];
  for (let i = 0; i < cond.members.length; i++) {
    for (let j = i + 1; j < cond.members.length; j++) {
      const same = seatOf(cond.members[i]) === seatOf(cond.members[j]);
      if (cond.type === '분리' ? same : !same) pairs.push(cond.members[i] + '|' + cond.members[j]);
    }
  }
  return pairs;
}

/** 두 학생을 맞교환했을 때 '새로' 어기게 되는 조건만 골라냅니다. */
function newViolations_(a, b, students, conditions) {
  const seat = {};
  students.forEach(function (s) { seat[s.id] = s.grade + '|' + s.cls; });
  const after = function (id) { return id === a.id ? seat[b.id] : id === b.id ? seat[a.id] : seat[id]; };
  return conditions.filter(function (c) {
    if (c.members.indexOf(a.id) < 0 && c.members.indexOf(b.id) < 0) return false;
    const before = violatingPairs_(c, function (id) { return seat[id]; });
    return violatingPairs_(c, after).some(function (p) { return before.indexOf(p) < 0; });
  });
}


/* ============================================================
 *  6. 맞교환 / 되돌리기 / 번호 다시 매기기
 * ============================================================ */

/** '2반 15번' 형태의 표시용 문자열입니다. */
function seatText_(s) {
  return s.cls + '반 ' + s.num + '번';
}

/** 두 학생의 반과 번호를 시트에서 서로 바꿔 기록합니다. */
function writeSwap_(table, a, b) {
  const clsCol = table.col['반'] + 1;
  const numCol = table.col['번호'] + 1;
  table.sheet.getRange(a.row, clsCol).setValue(b.rawCls);
  table.sheet.getRange(a.row, numCol).setValue(b.rawNum);
  table.sheet.getRange(b.row, clsCol).setValue(a.rawCls);
  table.sheet.getRange(b.row, numCol).setValue(a.rawNum);
}

/** 교체이력에 한 줄을 추가합니다. */
function addHistory_(row) {
  row['이력ID'] = 'H' + Date.now();
  row['일시'] = new Date();
  row['처리자'] = currentUser_();
  appendByHeader_(readTable_(SHEET_HISTORY), row);
}

/** 첫 변경 직전에 학생명단 원본을 별도 시트로 복사해 둡니다. */
function keepOriginal_() {
  if (readTable_(SHEET_HISTORY).rows.some(function (r) { return r[0]; })) return; // 이미 변경 이력이 있으면 유지
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const old = ss.getSheetByName(SHEET_ORIGINAL);
  if (old) ss.deleteSheet(old);
  getSheet_(SHEET_STUDENT).copyTo(ss).setName(SHEET_ORIGINAL);
}

/**
 * [화면 호출] 두 학생을 맞교환합니다.
 * req = { a:{id,cls,num}, b:{id,cls,num}, ack:[확인한 경고 조건ID] }
 * 화면에서 이미 걸러졌더라도, 그 사이 데이터가 바뀌었을 수 있으므로 서버에서 모두 다시 확인합니다.
 */
function swapStudents(req) {
  return respond_(function () {
    withLock_(function () {
      const table = readStudents_();
      const find = function (id) { return table.list.filter(function (s) { return s.id === id; })[0]; };
      const a = find(req.a.id);
      const b = find(req.b.id);

      // ① 화면에서 본 자리와 지금 시트의 자리가 같은지 확인
      if (!a || !b || a.cls !== req.a.cls || a.num !== req.a.num || b.cls !== req.b.cls || b.num !== req.b.num) {
        throw notice_('방금 다른 선생님이 이 학생의 반이나 번호를 변경했습니다. 최신 명단에서 다시 선택해 주세요.');
      }
      // ② 맞교환 기본 규칙 확인
      if (a.grade !== b.grade) throw notice_('같은 학년 학생끼리만 교체할 수 있습니다.');
      if (a.cls === b.cls) throw notice_('같은 반 학생끼리는 교체할 수 없습니다.');
      if (!a.gender || a.gender !== b.gender) throw notice_('같은 성별끼리만 교체할 수 있습니다.');
      if (a.score === null || b.score === null) throw notice_('기준성적이 없는 학생은 교체할 수 없습니다.');
      if (Math.abs(a.score - b.score) > SCORE_GAP) throw notice_('기준성적 차이가 ' + SCORE_GAP + '점을 넘습니다.');

      // ③ 배정 조건 확인
      const broken = newViolations_(a, b, table.list, readConditions_(table.list).list);
      if (broken.some(function (c) { return c.level === '차단'; })) {
        throw notice_('반드시 분리해야 하는 학생이 같은 반이 되므로 교체할 수 없습니다.');
      }
      const ack = req.ack || [];
      if (broken.some(function (c) { return ack.indexOf(c.id) < 0; })) {
        throw notice_('방금 배정 조건이 변경되었습니다. 내용을 다시 확인한 뒤 교체해 주세요.');
      }

      // ④ 기록
      keepOriginal_();
      writeSwap_(table, a, b);
      addHistory_({
        '학생A_ID': a.id, '학생A': a.name, 'A변경전': seatText_(a), 'A변경후': seatText_(b),
        '학생B_ID': b.id, '학생B': b.name, 'B변경전': seatText_(b), 'B변경후': seatText_(a),
        '상태': '적용'
      });
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}

/** [화면 호출] 교체 한 건을 되돌립니다. */
function undoSwap(historyId) {
  return respond_(function () {
    withLock_(function () {
      const h = readTable_(SHEET_HISTORY);
      const index = h.rows.map(function (r) { return String(r[h.col['이력ID']]); }).indexOf(String(historyId));
      const row = h.rows[index];
      if (!row || row[h.col['상태']] !== '적용') throw notice_('이미 되돌렸거나 찾을 수 없는 이력입니다.');

      const table = readStudents_();
      const find = function (id) { return table.list.filter(function (s) { return s.id === String(id); })[0]; };
      const a = find(row[h.col['학생A_ID']]);
      const b = find(row[h.col['학생B_ID']]);
      const clsOf = function (text) { return String(text).replace(/반 .*$/, ''); };
      if (!a || !b || a.cls !== clsOf(row[h.col['A변경후']]) || b.cls !== clsOf(row[h.col['B변경후']])) {
        throw notice_('이 교체 이후에 학생이 다시 이동했습니다. 더 최근의 교체부터 되돌려 주세요.');
      }
      const broken = newViolations_(a, b, table.list, readConditions_(table.list).list);
      if (broken.some(function (c) { return c.level === '차단'; })) {
        throw notice_('되돌리면 반드시 분리해야 하는 학생이 같은 반이 되므로 되돌릴 수 없습니다.');
      }
      writeSwap_(table, a, b);
      h.sheet.getRange(index + 2, h.col['상태'] + 1).setValue('되돌림');
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}

/** [화면 호출] 선택한 학년의 모든 반 번호를 성명 가나다순으로 다시 매깁니다. */
function renumberGrade(grade) {
  return respond_(function () {
    withLock_(function () {
      const table = readStudents_();
      const target = table.list.filter(function (s) { return s.grade === String(grade) && s.cls; });
      if (!target.length) throw notice_('번호를 매길 학생이 없습니다.');
      keepOriginal_();

      const classes = {};
      target.forEach(function (s) { (classes[s.cls] = classes[s.cls] || []).push(s); });
      // 번호 열 전체를 메모리에서 고친 뒤 한 번에 기록합니다.
      const column = table.rows.map(function (r) { return [r[table.col['번호']]]; });
      Object.keys(classes).forEach(function (cls) {
        classes[cls].sort(function (x, y) {
          // 한글은 문자 코드 순서가 곧 가나다순입니다. 이름이 같으면 기존 번호 순서를 따릅니다.
          if (x.name !== y.name) return x.name < y.name ? -1 : 1;
          return Number(x.num) - Number(y.num);
        }).forEach(function (s, i) { column[s.row - 2][0] = i + 1; });
      });
      table.sheet.getRange(2, table.col['번호'] + 1, column.length, 1).setValues(column);
      addHistory_({ '학생A': grade + '학년 전체', '상태': '번호정리' });
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}


/* ============================================================
 *  7. 배정 조건 / 주요 학생 등록과 삭제
 * ============================================================ */

/** [화면 호출] 조건을 등록합니다. req = { reason, type, members:[학생ID], memo } */
function addCondition(req) {
  return respond_(function () {
    withLock_(function () {
      const rule = CONDITION_RULES.filter(function (r) { return r.reason === req.reason; })[0];
      if (!rule || rule.types.indexOf(req.type) < 0) throw notice_('조건 종류를 선택해 주세요.');

      const students = readStudents_().list;
      const ids = (req.members || []).filter(function (id, i, arr) { return arr.indexOf(id) === i; });
      const members = ids.map(function (id) { return students.filter(function (s) { return s.id === id; })[0]; });
      if (members.length < 2 || members.some(function (s) { return !s; })) throw notice_('명단에 있는 학생을 2명 이상 선택해 주세요.');
      if (members.some(function (s) { return s.grade !== members[0].grade; })) throw notice_('같은 학년 학생끼리만 조건을 등록할 수 있습니다.');

      const table = readConditions_(students);
      // 같은 두 학생에게 '분리'와 '동반'이 동시에 걸리면 지킬 수 없으므로 막습니다.
      table.list.forEach(function (c) {
        const shared = c.members.filter(function (id) { return ids.indexOf(id) >= 0; });
        if (shared.length < 2) return;
        if (c.type !== req.type) {
          throw notice_('선택한 학생 중 이미 [' + c.reason + '] 조건이 있어 반대 조건을 등록할 수 없습니다.');
        }
        if (!c.auto && c.reason === req.reason && c.members.length === ids.length && shared.length === ids.length) {
          throw notice_('이미 등록된 조건입니다.');
        }
      });

      appendByHeader_(table, {
        '조건ID': 'C' + Date.now(), '유형': req.type, '사유': rule.reason, '처리수준': rule.level,
        '학생ID목록': ids.join(','), '학생이름': members.map(function (s) { return s.name; }).join(','),
        '메모': safeText_(req.memo, 100), '등록일': new Date()
      });
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}

/** [화면 호출] 조건을 삭제합니다. */
function deleteCondition(conditionId) {
  return respond_(function () {
    withLock_(function () {
      const table = readConditions_(readStudents_().list);
      const cond = table.list.filter(function (c) { return c.id === conditionId && !c.auto; })[0];
      if (!cond) throw notice_('이미 삭제된 조건입니다.');
      table.sheet.deleteRow(cond.row);
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}

/** [화면 호출] 주요 학생으로 등록(on = true)하거나 해제(on = false)합니다. */
function setKeyStudent(studentId, on) {
  return respond_(function () {
    withLock_(function () {
      const student = readStudents_().list.filter(function (s) { return s.id === studentId; })[0];
      if (!student) throw notice_('명단에서 학생을 찾을 수 없습니다.');
      const table = readTable_(SHEET_KEY);
      // 같은 학생의 기존 등록을 모두 지운 뒤, 등록일 때만 새로 추가합니다. (아래 행부터 지워야 행 번호가 밀리지 않습니다)
      for (let i = table.rows.length - 1; i >= 0; i--) {
        if (String(table.rows[i][table.col['학생ID']]) === studentId) table.sheet.deleteRow(i + 2);
      }
      if (on) appendByHeader_(table, { '학생ID': student.id, '성명': student.name, '등록일': new Date() });
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return { data: buildData_() };
  });
}


/* ============================================================
 *  8. DB 세팅 및 초기화 (구글 시트 메뉴)
 * ============================================================ */

/** 메뉴를 누르면 세팅 방법을 고르는 창을 엽니다. */
function openSetupDialog() {
  const html = HtmlService.createHtmlOutput(SETUP_HTML_).setWidth(520).setHeight(310);
  SpreadsheetApp.getUi().showModalDialog(html, 'DB 세팅 및 초기화');
}

/**
 * [세팅 창 호출] 세팅을 실행합니다.
 * mode : 'safe'  = 기존 데이터는 그대로 두고 없는 시트와 헤더만 추가
 *        'empty' = 모든 내용을 지우고 헤더만 남김 (실제 명단 입력용)
 *        'demo'  = 모든 내용을 지우고 예시 데이터를 채움
 */
function runSetup(mode, backup) {
  SpreadsheetApp.getUi(); // 웹 앱에서는 여기서 오류가 나므로, 시트 메뉴에서만 실행할 수 있습니다.
  return respond_(function () {
    if (['safe', 'empty', 'demo'].indexOf(mode) < 0) throw notice_('세팅 방법을 선택해 주세요.');
    withLock_(function () {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const stamp = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'MMdd_HHmmss');
      const demo = mode === 'demo' ? makeDemoData_() : {};

      SHEET_SCHEMA.forEach(function (schema) {
        let sheet = ss.getSheetByName(schema.name);
        if (!sheet) sheet = ss.insertSheet(schema.name);

        if (mode !== 'safe') {
          // 데이터가 있는 시트만 백업한 뒤 비웁니다.
          if (backup && sheet.getLastRow() > 1) sheet.copyTo(ss).setName('백업_' + schema.name + '_' + stamp);
          sheet.clear();
        }
        writeHeaders_(sheet, schema.headers);
        const rows = demo[schema.name];
        if (rows && rows.length) sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
      });
      SpreadsheetApp.flush();
      touchVersion_();
    });
    return {};
  });
}

/** 없는 헤더만 1행 끝에 추가하고 헤더 모양을 꾸밉니다. */
function writeHeaders_(sheet, headers) {
  const lastCol = sheet.getLastColumn();
  const current = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).replace(/\s/g, ''); }) : [];
  const missing = headers.filter(function (h) { return current.indexOf(h) < 0; });
  if (missing.length) sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
  sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold').setBackground('#1f5f50').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

/** 예시 데이터: 4학년 4개 반 × 20명, 조건 4건, 주요 학생 6명 (모두 가상의 이름입니다) */
function makeDemoData_() {
  const surnames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임'];
  const boys = ['도현', '시우', '준서', '하준', '건우', '지호', '우진', '선우', '민재', '현우'];
  const girls = ['서아', '하윤', '지유', '채원', '수아', '다은', '예린', '소율', '나은', '유나'];
  // 실행할 때마다 같은 예시가 나오도록 고정된 규칙의 난수를 사용합니다.
  let seed = 7;
  const random = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const people = [];
  for (let i = 0; i < 80; i++) {
    const boy = i % 2 === 0;
    const k = Math.floor(i / 2);
    people.push({
      cls: Math.floor(i / 20) + 1,
      name: surnames[(k * 3 + Math.floor(k / 10)) % 10] + (boy ? boys : girls)[k % 10],
      gender: boy ? '남' : '여',
      score: 620 + Math.floor(random() * 360),
      birth: '2016-' + ('0' + (1 + Math.floor(random() * 12))).slice(-2) + '-' + ('0' + (1 + Math.floor(random() * 28))).slice(-2)
    });
  }
  people[44].name = people[0].name; // 1반과 3반에 동명이인 한 쌍을 넣습니다.

  const rows = [];
  [1, 2, 3, 4].forEach(function (cls) {
    people.filter(function (p) { return p.cls === cls; })
      .sort(function (x, y) { return x.name < y.name ? -1 : x.name > y.name ? 1 : 0; })
      .forEach(function (p, i) {
        const n = rows.length;
        rows.push([4, cls, i + 1, p.name, p.birth, p.gender, p.score, 3, (n * 7) % 4 + 1, Math.floor(n / 4) + 1, '',
                   'S' + ('0000' + (n + 1)).slice(-4)]);
      });
  });

  const now = new Date();
  const condition = function (no, type, reason, level, indexes, memo) {
    return ['C00' + no, type, reason, level,
      indexes.map(function (i) { return rows[i][11]; }).join(','),
      indexes.map(function (i) { return rows[i][3]; }).join(','), memo, now];
  };
  const result = {};
  result[SHEET_STUDENT] = rows;
  result[SHEET_CONDITION] = [
    condition(1, '분리', '분리 배치', '경고', [2, 25], '예시'),
    condition(2, '분리', '분리 배치', '경고', [21, 28], '예시: 현재 같은 반'),
    condition(3, '동반', '함께 배치', '경고', [43, 50], '예시'),
    condition(4, '분리', '쌍둥이', '경고', [5, 66], '예시: 보호자 희망')
  ];
  result[SHEET_KEY] = [2, 9, 25, 33, 47, 70].map(function (i) { return [rows[i][11], rows[i][3], now]; });
  return result;
}

/** 세팅 창 화면 (시트 위에 뜨는 작은 창) */
const SETUP_HTML_ = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><base target="_top">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<script src="https://cdn.tailwindcss.com"></script></head>
<body class="bg-white text-slate-800 text-[15px] p-4">
  <div id="main">
    <button onclick="ask('safe')" class="w-full text-left rounded-lg bg-emerald-800 text-white p-3 hover:bg-emerald-900">
      <b>안전 세팅</b><span class="block text-sm text-emerald-50">기존 데이터는 그대로 두고, 없는 시트와 항목만 추가합니다.</span></button>
    <button onclick="ask('empty')" class="mt-2 w-full text-left rounded-lg border border-slate-300 p-3 hover:bg-slate-50">
      <b>비우고 새로 시작</b><span class="block text-sm text-slate-600">모든 내용을 지우고 첫 행만 남깁니다. 실제 명단을 입력할 때 사용하세요.</span></button>
    <button onclick="ask('demo')" class="mt-2 w-full text-left rounded-lg border border-slate-300 p-3 hover:bg-slate-50">
      <b>전체 초기화 (예시 데이터)</b><span class="block text-sm text-slate-600">모든 내용을 지우고 연습용 학생 80명을 채웁니다.</span></button>
    <label class="mt-3 flex items-center gap-2"><input id="backup" type="checkbox" checked class="w-5 h-5"> 지우기 전에 기존 시트를 백업합니다</label>
  </div>
  <div id="confirm" class="hidden">
    <p class="text-lg font-bold">정말 기존 내용을 지울까요?</p>
    <p id="confirmText" class="mt-2 leading-relaxed text-slate-700"></p>
    <div class="mt-5 flex gap-2">
      <button onclick="show('main')" class="flex-1 rounded-lg border border-slate-300 p-3">취소</button>
      <button onclick="run()" class="flex-1 rounded-lg bg-red-700 text-white p-3 font-semibold">지우고 진행</button></div>
  </div>
  <div id="result" class="hidden text-center pt-10">
    <p id="resultTitle" class="text-lg font-bold"></p>
    <p id="resultText" class="mt-2 whitespace-pre-line text-slate-600"></p>
    <button id="closeBtn" onclick="google.script.host.close()" class="mt-6 rounded-lg bg-emerald-800 text-white px-8 py-3">닫기</button>
  </div>
<script>
  var mode = '';
  function show(id) { ['main', 'confirm', 'result'].forEach(function (v) { document.getElementById(v).classList.toggle('hidden', v !== id); }); }
  function ask(m) {
    mode = m;
    if (m === 'safe') return run();
    document.getElementById('confirmText').textContent = document.getElementById('backup').checked
      ? '학생명단, 배정조건, 교체이력, 주요학생을 모두 지웁니다. 기존 내용은 [백업_] 시트로 복사해 둡니다.'
      : '학생명단, 배정조건, 교체이력, 주요학생을 모두 지웁니다. 백업을 선택하지 않아 되돌릴 수 없습니다.';
    show('confirm');
  }
  function finish(title, text, done) {
    document.getElementById('resultTitle').textContent = title;
    document.getElementById('resultText').textContent = text;
    document.getElementById('closeBtn').classList.toggle('hidden', !done);
    show('result');
  }
  function run() {
    finish('세팅하고 있습니다…', '창을 닫지 말고 잠시 기다려 주세요.', false);
    google.script.run
      .withSuccessHandler(function (r) {
        if (!r.ok) return finish('세팅하지 못했습니다', r.message, true);
        finish('세팅을 마쳤습니다', mode === 'demo' ? '예시 데이터로 웹 앱을 연습해 보세요.' : '[학생명단] 시트에 데이터를 입력해 주세요.', true);
      })
      .withFailureHandler(function (e) { finish('세팅하지 못했습니다', e.message, true); })
      .runSetup(mode, document.getElementById('backup').checked);
  }
</script></body></html>`;