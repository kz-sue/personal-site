/*
 * Google Analytics (gtag.js) の読み込みと Cookie 同意バナー。
 * （tccl-lp の assets/consent.js を zoelab.jp 用に調整したもの）
 *
 * - EEA・英国・スイスの訪問者（ブラウザのタイムゾーンで判定）には同意バナーを表示し、
 *   同意が得られるまで Google アナリティクスを読み込まない（同意モード「基本」実装）。
 * - それ以外の地域の訪問者には、バナーを出さずに通常どおり計測する。
 * - 「拒否する」が保存されている場合は、地域を問わず Google アナリティクスを読み込まない。
 * - Google 同意モードの region 指定により、タイムゾーン判定をすり抜けた EEA 等の訪問者も
 *   Google 側の地域判定で Cookie 利用が拒否される（保険）。
 * - 選択結果は localStorage に保存し、プライバシーポリシーのリンクから変更できる。
 */
(function () {
  var GA_ID = 'G-4ZSHEN2KXC';
  var STORAGE_KEY = 'zoelab_consent';
  var PRIVACY_URL = '/privacy.html#analytics';
  var PRIVACY_URL_EN = '/privacy.html#analytics-en';

  // EEA 30か国 + 英国 + スイス（ISO 3166-1 alpha-2）
  var CONSENT_REGIONS = [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
    'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
    'IS', 'LI', 'NO', 'GB', 'CH'
  ];

  var script = document.currentScript;
  var showBanner = !(script && script.hasAttribute('data-no-banner'));

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  // --- 同意が必要な地域かどうか（タイムゾーンによる簡易判定） ---
  function requiresConsent() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return /^Europe\//.test(tz) ||
        /^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe|Faeroe)$/.test(tz);
    } catch (e) {
      return false;
    }
  }

  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (e) { /* ignore */ }
  }

  // --- 同意モードの初期値 ---
  // EEA 等（Google 側の地域判定）: すべて拒否。その他: 分析用のみ許可。広告系は常に拒否。
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    region: CONSENT_REGIONS,
    wait_for_update: 500
  });
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted'
  });

  var loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID);
  }

  var needsConsent = requiresConsent();
  var choice = readChoice();

  function grant() {
    saveChoice('granted');
    gtag('consent', 'update', { analytics_storage: 'granted' });
    loadAnalytics();
  }
  function deny() {
    saveChoice('denied');
    gtag('consent', 'update', { analytics_storage: 'denied' });
  }

  // --- バナー ---
  var TEXT = {
    ja: {
      message: '当サイトでは、利用状況の把握と改善のために Google アナリティクスの Cookie を使用します。',
      link: '詳細',
      accept: '同意する',
      reject: '拒否する',
      privacy: PRIVACY_URL
    },
    en: {
      message: 'This site uses Google Analytics cookies to understand how it is used and to improve it.',
      link: 'Learn more',
      accept: 'Accept',
      reject: 'Decline',
      privacy: PRIVACY_URL_EN
    }
  };

  var bannerEl = null;
  function removeBanner() {
    if (bannerEl && bannerEl.parentNode) bannerEl.parentNode.removeChild(bannerEl);
    bannerEl = null;
  }
  function renderBanner() {
    if (bannerEl) return;
    var lang = (document.documentElement.lang || 'ja').toLowerCase().indexOf('en') === 0 ? 'en' : 'ja';
    var t = TEXT[lang];

    // 配色とフォントは style.css（--bg / --ink / --teal / --sans）に合わせている。
    // 講座 LP は style.css を読み込まないため、値を直接書いている。
    if (!document.getElementById('zoelab-consent-style')) {
      var style = document.createElement('style');
      style.id = 'zoelab-consent-style';
      style.textContent =
        '#zoelab-consent{position:fixed;left:0;right:0;bottom:0;z-index:1000;background:#0e1730;color:#e8ecf4;' +
        'border-top:1px solid #3fd0c5;font-family:"Noto Sans JP","Hiragino Kaku Gothic ProN","Hiragino Sans",Meiryo,sans-serif;' +
        'font-size:13px;line-height:1.8;letter-spacing:.02em;padding:14px 20px;box-shadow:0 -4px 16px rgba(0,0,0,.25)}' +
        '#zoelab-consent .zoelab-consent-inner{max-width:1000px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px}' +
        '#zoelab-consent p{margin:0;flex:1 1 320px;color:#e8ecf4}' +
        '#zoelab-consent a{color:#3fd0c5;text-decoration:underline}' +
        '#zoelab-consent a:hover{color:#7ee3db}' +
        '#zoelab-consent .zoelab-consent-buttons{display:flex;gap:10px;flex:none}' +
        '#zoelab-consent button{font:inherit;font-size:12px;letter-spacing:.08em;padding:7px 18px;border-radius:0;cursor:pointer;' +
        'border:1px solid #3fd0c5;margin:0;line-height:1.6}' +
        '#zoelab-consent .zoelab-accept{background:#3fd0c5;color:#0e1730;font-weight:500}' +
        '#zoelab-consent .zoelab-accept:hover{background:#7ee3db;border-color:#7ee3db}' +
        '#zoelab-consent .zoelab-reject{background:transparent;color:#3fd0c5}' +
        '#zoelab-consent .zoelab-reject:hover{color:#7ee3db;border-color:#7ee3db}';
      document.head.appendChild(style);
    }

    bannerEl = document.createElement('div');
    bannerEl.id = 'zoelab-consent';
    bannerEl.setAttribute('role', 'dialog');
    bannerEl.setAttribute('aria-live', 'polite');
    bannerEl.innerHTML =
      '<div class="zoelab-consent-inner">' +
      '<p></p>' +
      '<div class="zoelab-consent-buttons">' +
      '<button type="button" class="zoelab-reject"></button>' +
      '<button type="button" class="zoelab-accept"></button>' +
      '</div></div>';
    var p = bannerEl.querySelector('p');
    p.appendChild(document.createTextNode(t.message + ' '));
    var a = document.createElement('a');
    a.href = t.privacy;
    a.textContent = t.link;
    p.appendChild(a);
    bannerEl.querySelector('.zoelab-accept').textContent = t.accept;
    bannerEl.querySelector('.zoelab-reject').textContent = t.reject;
    bannerEl.querySelector('.zoelab-accept').addEventListener('click', function () { grant(); removeBanner(); });
    bannerEl.querySelector('.zoelab-reject').addEventListener('click', function () { deny(); removeBanner(); });
    document.body.appendChild(bannerEl);
  }
  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  // --- 起動時の判断 ---
  if (choice === 'denied') {
    // 拒否が保存されている場合は、地域を問わず読み込まない。
  } else if (!needsConsent) {
    loadAnalytics();
  } else if (choice === 'granted') {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    loadAnalytics();
  } else if (showBanner) {
    onReady(renderBanner);
  }

  // プライバシーポリシー等の「Cookie 設定を変更する」リンク（data-consent-settings 属性）
  onReady(function () {
    var links = document.querySelectorAll('[data-consent-settings]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        e.preventDefault();
        try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
        renderBanner();
      });
    }
  });

  window.zoelabConsent = {
    analyticsAllowed: function () {
      var c = readChoice();
      return c !== 'denied' && (!needsConsent || c === 'granted');
    },
    requiresConsent: needsConsent
  };
})();
