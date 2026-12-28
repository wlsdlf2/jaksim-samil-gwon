// 카카오톡, 인스타그램처럼 앱 안에서 연 브라우저인지 본다. 여기 저장한 표는 크롬이나 사파리에 없다.
const APPS = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|\bLine\/|NAVER\(inapp|DaumApps|everytimeApp|BAND\/|; wv\)/i;

export const isInApp = (/** @type {string} */ ua) =>
  APPS.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua)); // iOS의 앱 안 화면에는 Safari 표시가 없다
