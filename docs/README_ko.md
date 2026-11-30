# 어떤 학원도시의 타이틀 공방 · 웹 버전

[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![License: GPL-3.0](https://img.shields.io/github/license/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/LICENSE)
[![Deploy GitHub Pages](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml/badge.svg)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml)

![타이틀 공방](title.png)

[简体中文](../README.md) | [繁體中文](README_zh-TW.md) | [English](README_en.md) | [日本語](README_jp.md) | [한국어](README_ko.md)

과학과 마술이 교차할 때, 이야기가 시작된다!

**[타이틀 공방 열기](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

《어떤 마술의 금서목록》과 《어떤 과학의 초전자포》 스타일의 제목을 브라우저에서 만듭니다. [원본 데스크톱 프로젝트](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title)의 글꼴, 제목 좌표, 크기 비율, 상자와 그라데이션 계산을 유지했습니다. Python이나 서버 없이 텍스트와 이미지를 브라우저 안에서 처리합니다.

## 기능

- 중국어 간체·번체, 영어, 일본어, 한국어 인터페이스. 브라우저 언어 자동 감지와 수동 선택 저장을 지원하며, 언어를 바꿔도 제목 내용은 유지됩니다.
- 실시간 미리보기, 마술·과학 테마와 사용자 지정 두 색상 그라데이션(0–360°). 원본 가로 **1937 × 1022**, 세로 **822 × 1860** 배치.
- ‘とある + 2자 + の + 본제목’ 형식. 본제목은 최대16자이며 다섯 번째부터 네 번째 글자 크기로 오른쪽 또는 아래로 확장됩니다. 자동 맞춤, 이동, 배율 조정으로 제목을 캔버스 안에 유지합니다.
- 부제목은 선택 사항이며 최대64자, 양쪽 또는 가운데 정렬을 지원합니다. 실제 글자 경계를 기준으로 비율을 유지하여 축소하며 기본 크기는 가로92 px, 세로68 px입니다. 본제목과 부제목은 동일한 그라데이션을 공유하며 이동·확대 시 글자 색상이 유지됩니다.
- 상자 안 글자를 흰색으로 채우거나 투명하게 뚫을 수 있습니다. 전체 제목에0–30 px 흰색 테두리를 추가할 수 있으며 페이지를 열 때는 항상 꺼져 있습니다. 테두리를 켜도 투명 영역은 유지됩니다.
- 투명·단색·로컬 이미지 배경. 최대10 MB의PNG/JPG/WebP를 지원하며 원본 크기를 유지하고 자르지 않습니다. 제목 드래그, 위치 조정,10%–150% 배율을 지원합니다.
- PNG/JPG/SVG를1·2·3배로 다운로드. JPG는 투명 영역을 흰색으로 채웁니다. SVG는 글자를 경로로 변환하고 배경을 포함하므로 글꼴 설치가 필요 없습니다.
- 모바일 화면, 키보드 조작, 밝고 어두운 미리보기, 로컬 설정 저장. 체크무늬는 내보내지 않습니다. 이미지는 현재 세션에만 유지되며 초기화로 기본값을 복원합니다.

## 로컬 개발

Node.js 22 이상이 필요합니다. Windows PowerShell에서 차단되면 `npm.cmd`를 사용하세요.

```sh
npm ci
npm test
npm run build
npm run dev
```

`http://127.0.0.1:4173` 에 접속합니다. `PORT`로 포트를 바꿀 수 있습니다. 수정 후 다시 빌드하고 새로고침하세요. 서버 실행 후 브라우저 테스트:

```sh
npx playwright install chromium
npm run test:browser
```

글꼴, 배치, 파일 형식, 그라데이션, 테두리, 투명 영역, 배경, 이동, 모바일 및 설정 복원을 확인합니다. 결과물은Git에서 제외된 `test-results/`에 저장됩니다.

## GitHub Pages

[저장소 설정](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/settings/pages)의 **Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택하세요. `main`에 푸시하면 `.github/workflows/pages.yml`이 의존성 설치, 테스트, 빌드 및 `dist/` 배포를 수행합니다. **Deploy GitHub Pages**를 수동 실행할 수도 있습니다. 필요하면 `github-pages` 환경 배포를 승인하세요. 상대 경로를 사용하므로 하위 경로를 지원하며 별도 브랜치나 도메인이 필요 없습니다.

## 구조 및 성능

`index.html`은 폼, `src/app.js`는 조작과 내보내기, `src/renderer.js`는SVG, `src/i18n.js`는 번역, `src/style.css`는 반응형 화면을 담당합니다. `public/fonts/`는 글꼴, `scripts/`는 빌드 도구, `tests/`는 테스트를 담습니다.

`opentype.js`와 기본SVG/Canvas를 사용합니다. Pillow와 안티앨리어싱이 약간 다를 수 있습니다. 글꼴은 필요할 때 불러와SHA-256 검증 후Cache Storage에 저장합니다. JSDMirror의 고정 태그 `font-assets-v1`을 사용하고1.2초 후 동일 출처 대체 요청을 시작하며 제한 시간은15초입니다. 기본 글꼴은 본제목 약17 KB, 부제목 약25 KB입니다. CDN에는 글꼴만 요청하며 입력 내용을 업로드하지 않습니다.

최근12개 배치의 글자 경로를 캐시합니다. 드래그 중에는Pointer Events와 `requestAnimationFrame`으로SVG 속성만 바꾸며 경로 재생성이나 배경 재해독을 하지 않습니다. 테두리는 단일SVG 필터로 처리하고 고해상도Canvas는 내보낼 때만 만듭니다. 번역은 로컬에 포함되어 추가 프레임워크나 통신이 필요 없습니다.

일반 빌드는 저장된 글꼴을 사용합니다. 변경 시 `npm run fonts:prepare`를 실행하고 매니페스트와 하위 집합을 커밋한 뒤 새 고정 태그를 만들어CDN 참조를 업데이트하세요. 기존 태그는 이동하지 마세요.

## 제작 및 라이선스

제작자: Misaka-xxw. 코드는 [GPL-3.0](../LICENSE)입니다. 글꼴 권리와 조건은 [글꼴 안내](../public/fonts/README.md) 및 내장 메타데이터를 확인하세요. 앱 라이선스가 글꼴 라이선스를 대체하지 않습니다.
