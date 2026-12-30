# 동동쌤's 웹 앱 🧮

> **동동쌤**이 직접 제작한 인터랙티브 교육용 웹 애플리케이션 및 교사용 업무자동화 도구 모음입니다.  
> 학생들이 수학 및 인공지능 원리를 시각적·직관적으로 재미있게 탐구할 수 있도록 다양한 웹 콘텐츠를 제공합니다.

---

## 🚀 바로가기

- **공식 서비스 URL**: [https://math-dongdong.github.io/](https://math-dongdong.github.io/)
- **PWA 앱 설치**: 모바일 및 데스크탑(Chrome, Edge, Safari 등)에서 '홈 화면에 추가' 또는 '앱 설치'를 통해 단독 앱처럼 사용할 수 있습니다.

---

## 📌 주요 서비스 및 콘텐츠

### 1. 💡 아하! 수학 (Aha! Math)
중학교 수학의 기초 개념부터 도전 미션까지 단계별로 차근차근 해결하며 학습 기록을 로컬에 저장·확인할 수 있는 모션그래픽 기반 학습 플랫폼입니다. 움직이는 그림으로 개념 익히기, 직접 조작해 보는 활동, 확인 문제와 도전 미션이 주제별로 모여 있습니다.

### 2. 🎮 중학 수학 탐구 & 활동
교과서 속 개념을 직접 조작하고 게임으로 익히는 활동 모음입니다. 도형을 움직이고 만들어 보는 탐구 활동, 문제를 풀며 즐기는 게임, 친구들과 실시간으로 협동하거나 대결하는 활동이 모여 있습니다.

### 3. 🥧 체험수학 & 파이데이 (Math Day)
교과서 밖의 수학을 몸으로 느껴 보는 체험 활동 모음입니다. 생활 속 수학 원리를 탐구하는 시뮬레이터와 파이데이 행사에서 바로 쓸 수 있는 미니게임이 모여 있습니다.

### 4. 🎲 수학 보드게임
수학적 전략과 확률적 사고, 논리적 추론을 기르는 보드게임과 퍼즐 모음입니다. 혼자 즐기는 퍼즐부터 여럿이 실시간으로 겨루는 대전 게임, 수업에 활용하기 좋은 주사위 도구까지 제공합니다.

### 5. 🤖 인공지능 수학 (AI Math)
인공지능의 바탕이 되는 수학적 원리를 눈으로 보고 조작하며 탐구하는 콘텐츠 모음입니다. 인공지능이 이미지와 텍스트를 수로 바꾸어 이해하는 과정을 체험하는 활동이 모여 있습니다.

### 6. ⚙️ 수업도구 & 업무자동화 (Automation)
선생님의 수업 준비와 반복 업무를 덜어 주는 도구 모음입니다. 수업 자료를 만드는 도구, 문서와 파일 작업을 돕는 업무자동화 도구, 학급 운영을 돕는 학생관리 앱이 모여 있습니다.

### 7. 🏭 산업 수학 & 🐣 동동봇 (Streamlit)
파이썬 웹 프레임워크 Streamlit으로 제작한 별도 서비스입니다. [산업 수학](https://industrialmath.streamlit.app/)에서는 교과서의 파이썬 코드를 직접 실행하며 문제를 해결하고, [동동봇](https://dongdongbot.streamlit.app/)에서는 AI 챗봇과 대화할 수 있습니다.

---

## 🛠️ 기술 스택

- **Frontend**: HTML5, CSS3, JavaScript (ES6+ Vanilla JS)
- **UI Framework & Design**: Bootstrap 5, Bootstrap Icons, Pretendard
- **Backend / Authentication**: Firebase Authentication, Cloud Firestore, Realtime Database, Cloud Storage, App Check (교사 인증, 실시간 다중 사용자 활동, 파일 보관)
- **Data & Python Applications**: Streamlit, Python
- **PWA (Progressive Web Apps)**: Service Worker (`sw.js`), Web App Manifest (`manifest.json`), 오프라인 캐싱 및 모바일 앱 설치 지원

---

## 🗂️ 프로젝트 구조

```text
math-dongdong.github.io/
├── index.html                  # 메인 허브 페이지
├── manifest.json               # PWA 설정 매니페스트
├── sw.js                       # PWA 오프라인 캐싱 서비스 워커
├── robots.txt                  # 검색 엔진 로봇 설정
├── sitemap.xml                 # 전체 페이지 사이트맵
├── assets/                     # 이미지, 폰트 및 템플릿 자원
│   ├── images/                 # 메인 및 콘텐츠 이미지
│   └── template/               # 템플릿 양식
├── css/                        # 공통 스타일시트 (navbar.css 등)
├── js/                         # 공통 스크립트 (navbar.js, teacher-auth.js 등)
└── pages/
    ├── admin/                  # 교사 계정 및 학생 관리자 페이지
    ├── aimath/                 # 인공지능 수학
    │   ├── image/              # 이미지 데이터 표현/변환/분류
    │   └── text/               # 텍스트 데이터 표현/정보추출/감성분석
    ├── automation/             # 업무자동화 및 도구
    │   ├── class/              # 수업도구 (수직선 만들기, AI 모션 슬라이드 등)
    │   ├── student/            # 학생관리 (자리배치, 소감문 관리, 관계지도 등)
    │   └── work/               # 업무자동화 (여비정산, PDF, GIF, 엑셀 이미지 등)
    └── middleschool/           # 중학 수학 콘텐츠
        ├── ahamath.html        # 아하! 수학 메인 대시보드
        ├── 1/                  # 중1 수학 활동 및 게임
        ├── 2/                  # 중2 수학 (삼각형의 닮음, 지수법칙)
        ├── ahamath/1/          # 아하! 수학 단원별 학습 모듈 (37개 주제)
        ├── etc/                # 보로노이 시뮬레이터 및 파이데이(mathday)
        └── game/               # 수학 보드게임 모음
```

---

## 📄 라이선스 및 저작권

Copyright © 동동쌤. All rights reserved.  
문의 및 건의: `jjes0107@gmail.com`
