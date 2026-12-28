/* =========================================================
   Google 애널리틱스(GA4) 공통 모듈
   - navbar.js, mathday-navbar.js가 자동으로 불러옵니다.
   - 두 네비바를 쓰지 않는 페이지는 <body> 최하단에 직접 넣습니다.
         <script src="(루트 경로)js/analytics.js"></script>
   - 이름, 학번, 이메일, 방 코드는 절대 전송하지 마세요.
   ========================================================= */
(function () {
    const MEASUREMENT_ID = 'G-E9W7W1CHRT';
    const PRODUCTION_HOST = 'math-dongdong.github.io';

    // 로컬 미리보기와 관리자 페이지는 집계하지 않음
    if (window.location.hostname !== PRODUCTION_HOST) return;
    if (window.location.pathname.includes('/pages/admin/')) return;

    // 한 페이지에서 두 번 실행되면 조회수가 중복되므로 방지
    if (window.siteAnalyticsLoaded) return;
    window.siteAnalyticsLoaded = true;

    // ?room= 방 코드 등이 전송되지 않도록 주소에서 쿼리와 해시를 제거
    function removeQueryAndHash(url) {
        return url.split(/[?#]/)[0];
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    // 학생 대상 사이트이므로 광고 관련 기능은 모두 끔
    window.gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
        page_location: removeQueryAndHash(window.location.href),
        page_referrer: removeQueryAndHash(document.referrer),
        page_title: document.title,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
    });

    const gtagScript = document.createElement('script');
    gtagScript.async = true;
    gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.appendChild(gtagScript);
})();
