# FE #140 Google 로그인 팝업 설계

2026-12-16 · 목표 1.13.0 · 커밋 1 설계 완료, 화면은 사용자 검토 전 시안

## 현재 동작과 우선안

GoogleAuthEntry는 POST /auth/google/start에서 받은 인증 주소로 현재 창을 이동한다. BE는 Google callback을 검증한 뒤 /?google=login 또는 /?google=account로 돌아온다. 기존 세션 기반 OIDC를 팝업에서 실행하는 방식을 우선 검증한다. Google SDK나 새 의존성, DB 변경은 이번 설계 커밋에 포함하지 않는다. 실제 팝업 왕복 가능 여부는 후속 구현에서 확인한다.

| 방식 | 도입 영향 | 판단 |
|---|---|---|
| 기존 서버 OIDC를 별도 창에서 진행 | 기존 start/status/cancel 계약 활용 후보. 복귀 창 감지와 원래 탭의 결과 처리가 필요 | 우선 검증 |
| GIS Sign in with Google | SDK, CSP, credential 수신 및 BE ID token 검증 계약 검토 필요 | 대안 |
| One Tap/FedCM | 브라우저가 계정 선택 UI를 관리. 표시 위치와 모양은 환경에 따라 다름 | 참고 이미지와 동일한 표현 보장 불가 |

## 화면 구성 시안

| 화면 | 내용 | 동작 |
|---|---|---|
| 로그인 선택 | 기존 로그인 제목, 메일주소로 로그인, Google로 로그인, 계정 등록 | Google 버튼으로 인증 시작 |
| 인증 대기 | 기존 화면 dim, 하단 흰색 sheet, Google 로그인 중이에요, 열린 Google 창에서 계정을 선택해 주세요., 로딩, 취소 | 중복 시작 및 다른 인증 경로 이동 방지 |
| Google 인증창 | 별도 브라우저 창에서 Google이 계정 선택과 동의 화면 제공 | MoneySheet에서 계정 목록이나 내부 디자인 구현하지 않음 |
| 차단 또는 창 통신 불가 | 로그인 창을 열지 못했어요, 현재 화면에서 Google 로그인을 계속할 수 있어요. | 현재 화면에서 계속, 취소 |
| 실패 | 로그인을 완료하지 못했어요 | 다시 시도, 취소 |

흰색과 연한 민트 배경, 기존 초록 버튼, 둥근 sheet 및 기존 팝업 토큰을 사용한다. 구상도 속 Google 계정은 가상 예시다. 모바일의 새 탭과 외부 브라우저에서 앱 배경 dim이 동시에 보인다고 보장하지 않는다.

## 인증과 결과 인계

사용자 클릭 안에서 빈 창을 먼저 열고 비동기 start 성공 후 허용된 인증 주소로 이동한다. 팝업 복귀 감지 방식은 후속 검증 대상이다. opener가 유지되는 경우 동일 origin 및 source와 현재 시도 식별자를 대조한다. 메시지는 완료 신호만 전달하고 원래 탭에서 서버 세션과 상태를 다시 확인한다. 임의 메시지를 인증 성공으로 처리하지 않는다.

callback의 기존 루트 복귀가 자식 창에서 전체 앱을 초기화하거나 status를 먼저 소비할 수 있다. 복귀 감지를 AuthProvider/GoogleAuthEntry의 조회보다 앞에 배치할 수 있는지 확인한다. 로그인·연결·재인증의 목적과 현재 시도를 구분하고 취소 뒤 늦게 도착한 결과를 적용하지 않는다. 기존 callback으로 이를 보장할 수 없으면 필요한 BE 변경을 별도 이슈로 제시한다.

기존 사용자는 세션 확인 뒤 앱으로 돌아간다. 신규 사용자는 기존 약관 인계를 유지하고 프로필 편집 및 저장으로 이어간다. 취소 요청 실패 시 완료된 취소처럼 표시하지 않고 재시도를 제공한다. 연결 및 탈퇴 재인증에도 같은 결과 인계 규칙을 적용한다. 이메일이 같다는 이유로 자동 연결하지 않는다.

기존 서버의 state/nonce와 CSRF 검증을 유지한다. PKCE는 실제 Spring 설정에서 사용 여부를 확인하고 미구현 기능을 구현 완료로 기재하지 않는다. 인증 코드나 토큰을 창 메시지 또는 브라우저 영구 저장소로 전달하지 않는다.

## 환경별 검증

Chromium 데스크톱 및 Android는 별도 창 왕복을 검증한다. iOS/Safari 및 설치 PWA는 팝업 통신을 전제로 하지 않고 현재 창 redirect 경로를 제공한다. 지원이 확인되지 않은 환경은 redirect를 사용한다. 창이 차단되면 start를 중복 호출하지 않도록 정리한 뒤 사용자 선택으로 현재 창에서 계속한다. COOP로 opener가 끊기는 경우 차단과 구분해 결과 재확인 및 redirect 복구를 검증한다. CSP/COOP 변경이 필요하면 실제 배포 헤더를 확인하고 최소 변경을 제안한다.

## 후속 검증 조건

- Given 로그인 화면, When Google 인증 성공, Then 서버 세션 확인 후 한 번만 이동한다.
- Given 가입 전 동의, When 신규 Google 계정으로 복귀, Then 동의를 인계하고 기존 프로필 편집으로 이동한다.
- Given 진행 중 인증, When 취소 또는 새 인증 시작, Then 이전 응답을 적용하지 않는다.
- Given 차단 또는 opener 단절, When 현재 화면에서 계속, Then 기존 redirect 인증으로 복구한다.
- Given 위조 origin/source 또는 다른 시도, When 완료 메시지 수신, Then 인증 결과로 승인하지 않는다.
- Given 연결 또는 재인증, When 결과 수신, Then 해당 목적의 기존 서버 확인과 UI를 사용한다.

## 공식 참고 자료

- https://developers.google.com/identity/gsi/web/guides/supported-browsers
- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- https://developers.google.com/identity/oauth2/web/guides/use-code-model

GIS 문서는 GIS의 지원 조건이며 기존 OIDC 팝업의 지원 증거로 사용하지 않는다. OAuth code model은 Google API 권한 부여 흐름이므로 로그인 전용 GIS와 구분한다. 이번 커밋은 설계만 기록하며 앱 버전 및 완료 패치노트는 구현 완료 커밋에서 함께 갱신한다.

## 2026-12-17 추가 구현 결정

기존 커밋1의 대안 중 GIS/One Tap/FedCM을 로그인·신규 가입의 기본 경로로 추가했다. BE #87의 /identity/start·credential·cancel과 status.identityEnabled로 연결하며, 실제 Google 목록은 공식 SDK/브라우저가 표시한다. 이 결정은 위의 “기존 OIDC 우선” 시안을 보완한다. 기존 OIDC는 SDK 차단/미지원 시 명시적 대체 경로 및 연결·재인증에 유지한다. 브라우저별 위치와 모양을 동일하게 보장하지 않는다. DB migration 및 새 패키지 의존성은 없다. SDK·동일 origin CSRF·서명/issuer/audience/expiry/nonce 검증과 세션별 단일 사용을 구현했다. 릴리스 버전·패치노트 마무리는 #140 후속 단계다.

## 2026-12-17 릴리스 구현 상태

커밋5는 iOS/설치 PWA redirect, 커밋6은 인증창 단절/취소/저장 경계 보완, 커밋7은 환경별 회귀 검증, 커밋8은1.13.0 버전·패치노트 정리다. 이 아래의 구현 상태가 앞선 커밋1 시안을 보완한다. 일반 브라우저는 GIS 공식 버튼을 기본으로 쓰고 자동 One Tap은 호출하지 않는다. 기존 OIDC를 연결·재인증 팝업 및 오류 복구에 사용한다. Google 연결 계정의 닉네임/이메일/앱ID는 현재 브라우저에 최대5개 자동 저장하고 하단에서 선택·삭제할 수 있다. 기존 로그인 세션과 Google 재인증은 별도로 검증한다.
