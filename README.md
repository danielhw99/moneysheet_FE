# MoneySheet Frontend

한 달의 생활 예산과 사용 내역을 바탕으로 여유비를 확인하고, 계산 잔액과 실제 계좌 잔액을 비교하는 모바일 웹앱입니다.

버전별 변경사항은 [패치노트](CHANGELOG.md)를 참고하세요.

## 주요 기능

- 이메일 인증·Google 회원가입과 로그인, 가입 후 자동 로그인, 프로필·계정 관리
- 월별 고정비와 필수 생활 예산 설정
- Daily 내역·메모·고정비 지급 기록과 실제 계좌 잔액 입력
- 홈 달력과 Monthly 수입·그 외 지출 및 월 현황 조회
- 생성된 월의 월 현황·내역·고정비 분석과 원형/막대 차트
- 고정비·내역 카테고리 관리
- 홈 화면 설치를 지원하는 PWA
- MY → 설정 → 화면 설정에서 라이트·다크·레트로 모드 및 글씨 크기(-2~+3) 선택

생활 예산 반영 방식은 월 1일 전액 또는 1·11·21일 분할입니다. 첫 관리 월은 지정한 생활 예산 시작일부터 반영합니다. 최종 계산과 사용자 데이터 저장은 BE API가 담당합니다.

## 가입·로그인 화면

시작 화면에서 회원가입 또는 로그인을 선택합니다. 회원가입은 필수 동의 → 이메일 인증·비밀번호 → 사진(선택)·닉네임 → 가입 완료 순서이며, 이메일 로그인과 Google 로그인을 선택할 수 있습니다. 비밀번호 찾기는 이메일 입력 → 인증번호 확인 → 새 비밀번호 설정 → 완료 안내 순서입니다. 변경 후 모든 기기에서 로그아웃하며 새 비밀번호로 직접 로그인합니다. Google 전용 계정에는 Google 로그인을 안내합니다. 복구 API는 BE #80과 V23 적용이 필요합니다.

이메일 자동 로그인은 가입 응답과 함께 인증 세션을 생성하는 BE 계약이 필요합니다. FE는 가입 후 CSRF를 다시 취득하고 `/api/v1/me`의 동일 계정을 확인합니다. 응답이 불확실하면 가입 요청을 반복하지 않고 세션 확인 또는 이메일 로그인으로 복구합니다. 사진 저장 실패는 완료된 가입을 취소하지 않습니다.

## 기술 구성

React 19, TypeScript, Vite 8, Tailwind CSS 4, Vitest, Testing Library를 사용합니다.
Node.js 22와 pnpm 10.34.3을 사용하며 정확한 의존성은 잠금 파일을 따릅니다.

## 개발 실행

저장소를 받은 뒤 앱 디렉터리에서 실행합니다.

    cd moneysheetFE
    pnpm install --frozen-lockfile
    pnpm dev --host 127.0.0.1

기본 접속 주소는 http://127.0.0.1:8443 입니다.
개발 서버의 /api 요청은 기본 http://127.0.0.1:8080 으로 전달됩니다. 실제 로그인과 데이터 조회에는 실행 중인 BE가 필요합니다.
다른 개발용 BE 주소는 Vite 실행 환경변수 MONEYSHEET_API_TARGET으로 지정할 수 있습니다.
비밀번호·토큰을 클라이언트 코드나 공개 환경변수에 넣지 않습니다.

## 검증

앱 디렉터리에서 실행합니다.

    pnpm test
    pnpm typecheck
    pnpm build
    pnpm legal:check

GitHub Actions는 dev/main 대상 PR과 dev push에서 테스트·타입 검사·빌드를 수행합니다.
이미지 게시 workflow는 지정한 리비전의 CI와 패키지 공개 범위를 확인합니다. 운영 배포 설정과 비밀값은 별도 Private 저장소에서 관리합니다.

## 코드 구조

| 경로 | 역할 |
| --- | --- |
| moneysheetFE/src/App.tsx | 화면 이동과 공통 작업 흐름 |
| moneysheetFE/src/features/ | 인증·홈·Daily·Monthly·예산·계정 등 화면 |
| moneysheetFE/src/components/ | 입력·선택창·내비게이션 등 공통 UI |
| moneysheetFE/src/data/ | 데이터 계약·HTTP 구현·조회 상태 |
| moneysheetFE/src/api/ | HTTP와 오류 처리 |
| moneysheetFE/src/theme/ | 테마 상태와 공통 색상 |
| moneysheetFE/src/pwa/ | 설치 안내와 PWA 동작 |

- [데이터 접근 구조](moneysheetFE/src/data/README.md)
- [테마 개발·검수](moneysheetFE/src/theme/README.md)
- [앱 버전 확인·업데이트 안내](moneysheetFE/src/version/README.md)
- [계정 팝업 검수](moneysheetFE/src/features/account/README.md)
- [약관·오픈소스 고지 관리](moneysheetFE/src/features/legal/README.md)

## 테마와 모바일 확인

화면 모드는 기기별 브라우저에 저장하며 첫 방문은 라이트 모드입니다.
저장된 모드는 로그인 전 화면과 팝업에도 적용됩니다. 브라우저 저장소를 사용할 수 없을 때는 현재 페이지에서 선택을 유지합니다.
MY → 설정 → 화면 설정에서 라이트·다크·레트로 모드를 선택합니다. 레트로 모드는 크림색과 적갈색 키캡을 사용하며 데이터·계산 방식은 같습니다.
새 화면의 색상은 공통 테마 변수를 사용하고 세 모드의 일반·선택·비활성·오류 상태를 확인합니다.
실제 휴대폰에서 안전 영역·가상 키보드·설치 실행·스크롤을 함께 확인합니다.

## 📜 Convention

### Commit Convention

---

<details>
<summary style="font-size:1.3em;">Rules</summary>
<div markdown="1">

### 1. Git Flow

작업 순서는 다음과 같습니다.

1. GitHub issue를 생성하고 assignee, milestone, label, project를 설정합니다.
2. 최신 `dev` branch에서 작업 유형에 맞는 branch를 생성합니다.
3. 작업 및 필요한 검증을 수행합니다.
4. add → commit → push → pull request 순서로 진행합니다.
5. self review와 CodeRabbit 리뷰를 확인하고 필요한 수정을 반영합니다.
6. pull request를 `dev` branch로 squash merge 합니다.
7. 완료된 issue와 pull request를 정리하고 작업 branch를 삭제합니다.
8. 다음 작업은 최신 `dev` branch에서 새로운 branch를 생성합니다.

진행 중인 다른 작업에 `dev`의 변경이 필요한 경우 해당 변경을 작업 branch에 반영합니다.

### 2. Etc

- `dev` branch에서 직접 작업하는 것은 원칙적으로 금지합니다. 단, README 작성은 `dev` branch에서 수행합니다.
- `dev`, `main` branch로 merge할 때에는 pull request를 생성합니다.
- 변경 내용에 필요한 검증을 수행하고 실제 확인 결과를 기록합니다.
- merge된 작업 branch를 다른 issue에 재사용하지 않습니다.
- 서로 관련된 변경은 함께 검토·검증할 수 있는 범위에서 하나의 pull request로 묶을 수 있습니다.

</div>
</details>

<details>
<summary style="font-size:1.3em;">Branch</summary>
<div markdown="1">

### 1. Branch

branch는 issue를 기반으로 작업 단위 또는 기능 단위로 생성합니다.

도메인이 같더라도 다른 작업이라면 별도 branch를 생성합니다.

### 2. Branch Naming Rule

branch를 생성하기 전에 issue를 먼저 작성합니다.

생성된 issue 번호와 domain 명을 조합하여 다음 형식을 사용합니다.

```text
<Prefix>/<Issue_Number>-<Domain>
```

- Prefix와 Domain은 소문자를 사용합니다.
- 여러 단어로 구성된 Domain은 하이픈(`-`)으로 구분합니다.
- release branch는 예외적으로 `release/<버전>` 형식을 사용합니다.

### 3. 기준 Branch

| Branch | 설명 |
| --- | --- |
| `main` | 개발이 완료된 배포 대상 산출물을 관리합니다. |
| `dev` | 작업 branch의 변경 사항을 통합합니다. 일반 작업 PR의 대상 branch입니다. |

### 4. 작업 Branch Prefix

| Prefix | 형식 | 설명 | 예시 |
| --- | --- | --- | --- |
| `feature` | `feature/<Issue_Number>-<Domain>` | 새로운 기능 개발 | `feature/7-auth` |
| `bugfix` | `bugfix/<Issue_Number>-<Domain>` | 버그 수정 | `bugfix/3-budget` |
| `hotfix` | `hotfix/<Issue_Number>-<Domain>` | 긴급 버그 수정 | `hotfix/15-auth` |
| `release` | `release/<버전>` | 배포 준비 | `release/v1.0.0` |
| `chore` | `chore/<Issue_Number>-<Domain>` | 설정 및 유지보수 | `chore/5-repository` |
| `docs` | `docs/<Issue_Number>-<Domain>` | 문서 작업 | `docs/8-convention` |
| `style` | `style/<Issue_Number>-<Domain>` | 코드 스타일 변경 | `style/9-format` |
| `refactor` | `refactor/<Issue_Number>-<Domain>` | 코드 구조 개선 | `refactor/10-budget` |

### 5. Branch와 Commit Prefix 구분

branch Prefix와 commit·PR Prefix는 구분합니다.

- `feature` branch → `[feat]`
- `bugfix`, `hotfix` branch → `[fix]`
- 나머지는 실제 변경 내용에 맞는 commit Prefix를 사용합니다.

예시:

```text
Branch: bugfix/3-budget
Commit: [fix] #3 고정지출 예산 입력 화면 연결
PR:     [fix] #3 고정지출 예산 입력 화면 연결
```

</div>
</details>

<details>
<summary style="font-size:1.3em;">Issue</summary>
<div markdown="1">

### 1. Issue

작업 시작 전 GitHub issue를 생성합니다.

issue는 작업 단위 또는 기능 단위로 생성하며, 생성 후 표시되는 issue number를 branch 이름과 commit message에 사용합니다.

issue 제목에는 작업의 대표적인 설명을 적고, 내용에는 배경·목적·작업 목록·검증 계획·완료 조건을 작성합니다.

issue 생성 시 다음 항목을 설정합니다.

- Assignee: 작업 담당자
- Label: 작업 유형 및 우선순위
- Milestone: 해당 작업의 목표 일정
- Project: 작업을 관리하는 프로젝트

이슈 폼의 작업 유형 선택과 실제 GitHub label 부착은 별도로 확인합니다.

### 2. Issue Naming Rule

```text
[<Prefix>] <Description>
```

Prefix는 commit message convention을 따릅니다.

### 3. Examples

```text
[feat] 월 식비 예산 설정 기능 구현
[fix] 고정지출 예산 입력 화면 연결
[chore] CodeRabbit 리뷰 설정
[docs] 프로젝트 컨벤션 정리
```

</div>
</details>

<details>
<summary style="font-size:1.3em;">Commit</summary>
<div markdown="1">

### 1. Commit Message Convention

다음 형식을 준수합니다.

```text
[<Prefix>] #<Issue_Number> <Description>
```

- **feat**: 새로운 기능 구현  
  `[feat] #11 구글 로그인 API 기능 구현`
- **fix**: 코드 오류 수정  
  `[fix] #10 회원가입 비즈니스 로직 오류 수정`
- **del**: 쓸모없는 코드 삭제  
  `[del] #12 불필요한 import 제거`
- **docs**: README나 wiki 등의 문서 개정  
  `[docs] #14 리드미 수정`
- **refactor**: 내부 로직은 변경하지 않고 기존 코드를 개선하는 리팩터링  
  `[refactor] #15 코드 로직 개선`
- **chore**: 의존성 추가, yml 추가와 수정, 패키지 구조 변경, 파일 이동  
  `[chore] #21 yml 수정`  
  `[chore] #22 lombok 의존성 추가`
- **test**: 테스트 코드 작성 및 수정  
  `[test] #20 로그인 API 테스트 코드 작성`
- **style**: 코드 동작에 영향을 주지 않는 주석, 포맷, 줄바꿈 변경  
  `[style] #23 코드 포맷 정리`

</div>
</details>

<details>
<summary style="font-size:1.3em;">Pull Request</summary>
<div markdown="1">

### 1. Pull Request

`dev`, `main` branch로 merge할 때에는 pull request가 필요합니다.

일반 작업 branch의 PR 대상은 `dev`이며, squash merge 합니다.

### 2. Pull Request Naming Rule

```text
[<Prefix>] #<Issue_Number> <Description>
```

Prefix는 commit message convention을 따릅니다.

### 3. 작성 내용

저장소의 PR template을 사용하여 다음 내용을 작성합니다.

- 변경 내용과 목적
- 관련 issue
- 실제 수행한 검증 방법과 결과
- UI 변경 시 스크린샷 및 모바일 확인 결과
- 미확인 사항이 있다면 그 내용과 이유

### 4. Review

- PR 생성 전 변경 파일을 직접 검토합니다.
- CodeRabbit 리뷰를 확인하고 유효한 지적을 반영합니다.
- UI 변경이 없는 설정·문서 PR은 화면 검증 대신 해당 변경에 필요한 검증을 기록합니다.
- 관련 없는 변경을 하나의 PR에 섞지 않습니다.

### 5. Examples

```text
[fix] #3 고정지출 예산 입력 화면 연결
[chore] #5 CodeRabbit 리뷰 설정
```

</div>
</details>

<br>

### Code Convention

---

<details>
<summary style="font-size:1.3em;">Naming</summary>
<div markdown="1">

- 패키지 : 언더스코어(`_`)나 대문자를 섞지 않고 소문자를 사용하여 작성합니다.
- 클래스 : 클래스 이름은 명사나 명사절로 지으며, 대문자 카멜표기법(Upper camel case)을 사용합니다.
- 메서드 : 메서드 이름은 동사/전치사로 시작하며, 소문자 카멜표기법(Lower camel case)를 사용합니다. 의도가 전달되도록 최대한 간결하게 표현합니다.
- 변수 : 소문자 카멜표기법(Lower camel case)를 사용합니다.
- ENUM, 상수 : 상태를 가지지 않는 자료형이면서 `static final`로 선언되어 있는 필드일 때를 상수로 간주하며, 대문자와 언더스코어(Upper_snake_case)로 구성합니다.
- DB 테이블: 소문자와 언더스코어로(lower_snake_case) 구성합니다.
- 컬렉션(Collection): **복수형**을 사용하거나 **컬렉션을 명시합니다**. (Ex. userList, users, userMap)
- LocalDateTime: 접미사에 **Date**를 붙입니다.

</div>
</details>

<details>
<summary style="font-size:1.3em;">Comment</summary>
<div markdown="1">

### 1. 한줄 주석은 // 를 사용한다.

```java
// 하이~
```

### 2. Bracket 사용 시 내부에 주석을 작성한다.

```java
/*
   하이~!
*/
```

### 3. 주요 함수에 대한 주석

```java
/*
 * 입력 : 인덱스:Long
 * 기능 : 유저 인덱스로 db에 접근해 유저 객체를 반환한다
 * 출력 : 유저:User
 */
public User getUser(Long idx)
```

</div>
</details>

<details>
<summary style="font-size:1.3em;">Import</summary>
<div markdown="1">

### 1. 소스파일당 1개의 탑레벨 클래스를 담기

> 탑레벨 클래스(Top level class)는 소스 파일에 1개만 존재해야 한다. (탑레벨 클래스 선언의 컴파일타임 에러 체크에 대해서는 Java Language Specification 7.6 참조)

### 2. static import에만 와일드 카드 허용

> 클래스를 import할 때는 와일드카드(`*`) 없이 모든 클래스명을 다 쓴다. static import에서는 와일드카드를 허용한다.

### 3. 애너테이션 선언 후 새줄 사용

> 클래스, 인터페이스, 메서드, 생성자에 붙는 애너테이션은 선언 후 새줄을 사용한다. 이 위치에서도 파라미터가 없는 애너테이션 1개는 같은 줄에 선언할 수 있다.

### 4. 배열에서 대괄호는 타입 뒤에 선언

> 배열 선언에 오는 대괄호(`[]`)는 타입의 바로 뒤에 붙인다. 변수명 뒤에 붙이지 않는다.

### 5. `long`형 값의 마지막에 `L`붙이기

> long형의 숫자에는 마지막에 대문자 'L'을 붙인다. 소문자 'l'보다 숫자 '1'과의 차이가 커서 가독성이 높아진다.

</div>
</details>

<details>
<summary style="font-size:1.3em;">URL</summary>
<div markdown="1">

### URL

URL은 RESTful API 설계 가이드에 따라 작성합니다.

- HTTP Method로 구분할 수 있는 get, put 등의 행위는 URL에 표현하지 않습니다.
- 마지막에 `/`를 포함하지 않습니다.
- `_` 대신 `-`를 사용합니다.
- 소문자를 사용합니다.
- 확장자는 포함하지 않습니다.

</div>
</details>


## 월별 분석

Monthly의 이번 달 현황 아래 **월별 분석**에서 현재 관리 월의 월 현황부터 확인합니다. 본인이 생성한 월만 선택하며 이 화면에서는 예산이나 월을 만들지 않습니다. 예산 준비 중인 월은 안내만 표시합니다.

- 월 현황: 예산 기준 총수입·총지출·순증감과 실제 내역 지출+고정비 지급의 결제수단별 합계를 구분합니다.
- 내역: 지출/입금과 카테고리/결제수단(입금 방법) 기준을 전환합니다.
- 고정비: 예산·지급·잔액 요약과 항목/결제수단별 지급액을 확인합니다. 항목별 목록에는 미지급 항목도 남습니다.
- 원형/막대 버튼은 다음 차트 종류의 작은 아이콘으로 표시합니다. 전환 시 재조회하지 않으며 금액과 비중 목록은 같은 응답을 사용합니다. 비중은 표시 반올림으로 합계가 100%와 조금 다를 수 있습니다.
- 삭제된 카테고리/방법의 금액은 미분류/미지정으로 표시합니다. 0원은 빈 차트 안내를 보여주고 조회 실패는 재시도할 수 있습니다.

BE #66의 신규 분석 API가 먼저 배포되어야 합니다. 기존 쓰기 API·계산 규칙·DB 구조는 변경하지 않습니다. `analysisModels.ts`·`analysisApi.ts`가 응답 경계를 담당하며 실제 집계는 BE에서 수행합니다. mock 집계는 프로토타입·테스트 전용입니다.


### 모바일 Safari / WebKit 회귀 검증

공통 선택창·모바일 입력·팝업을 변경할 때 `moneysheetFE/`에서 실행합니다.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps webkit chromium
pnpm test:browser
```

- PR과 dev CI에서 모바일 WebKit·Chromium의 터치 선택, 팝업 닫기/재열림, 중첩 연월 선택, 작은 화면·세 테마·큰 글씨, 입력 포커스를 확인합니다.
- 실제 공통 컴포넌트와 합성 데이터만 사용하며 BE·운영 계정·운영 DB는 필요하지 않습니다. 별도 테스트 서버는 loopback에서만 실행합니다.
- 실패 시 GitHub Actions의 `mobile-browser-failure` artifact에서 스크린샷·trace를 확인합니다. 로컬 보고서는 `pnpm exec playwright show-report`로 엽니다.
- viewport는 초기 배율 1 및 사용자 확대 제한을 요청합니다. iOS 입력칸은 최소 16px로 표시해 포커스 자동 확대를 예방합니다. OS/브라우저가 확대 제한을 무시하는 경우까지 강제 차단한다고 보장하지 않습니다.
- WebKit 기기 에뮬레이션은 실제 iPhone Safari·홈 화면 설치 PWA와 다릅니다. 릴리즈 전 실기기에서 최초 실행, 입력 후 복귀, 카테고리·결제수단 선택/닫기, 연월 선택을 확인하고 실기기 미확인은 별도로 남깁니다.
- 테스트 fixture는 개발 서버에서만 접근하며 운영 빌드의 진입점에 포함하지 않습니다.

구성 참고: [Playwright 기기 에뮬레이션](https://playwright.dev/docs/emulation), [CI 설정](https://playwright.dev/docs/ci-intro).


### 앱 패치노트 관리

MY → 설정 → 앱 정보 → 패치노트에서 버전별 변경 내용을 조회합니다. 내용의 단일 원본은 저장소 루트의 `CHANGELOG.md`이며, 앱에 별도로 복사하지 않습니다.

새 기록은 `## 1.7.0 — YYYY-MM-DD` 형식의 버전·날짜 제목 아래에 업데이트 / 개선 / 버그수정 / 대규모업데이트 / 새 기능 분류와 목록으로 작성합니다. 날짜가 없는 개발 중 기록은 앱에서 공개하지 않습니다. 작성 후 버전 선택·뒤로가기·작은 화면 검증을 확인합니다.


### 홈·Daily 홍보 배너

`src/features/promotions/PromotionCarousel.tsx`의 목록에서 이미지·문구·대상을 관리합니다. 이미지 파일은 `public/promotions/`에 두며 테마에 따라 바꾸지 않습니다. 레트로 모드 소개는 화면 설정으로 연결하며, 기록된 버전 패치노트는 `kind: 'release'` 항목으로만 연결합니다. 앱 설정의 문구는 “Moneysheet 다운로드 (설치)”이며, 배너에는 Moneysheet / Download를 두 줄로 배치하고 입체감 있는 설치 버튼 이미지를 표시합니다. 배너 내부에 중첩 버튼을 만들지 않고 기존 클릭 동작을 유지합니다. 사용자 클릭 시 준비된 `beforeinstallprompt` 이벤트로 브라우저/시스템 설치창을 호출하며, 설치를 지원하지만 이벤트가 아직 준비되지 않은 환경에서는 버튼에 설치 준비 중을 표시하고 이벤트 수신 후 활성화합니다. 설치 이벤트는 `public/install-init.js`에서 React 렌더링 전부터 보관하며 한 번만 사용합니다. 설치 API 미지원 환경에서만 브라우저 안내창(`alert`)으로 Android Chrome의 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가와 Safari의 공유 → 홈 화면에 추가 경로를 함께 표시합니다. 기존 자동 안내·자체 설치 설명 팝업은 표시하지 않습니다. 설치창 호출 실패 후에는 소진된 이벤트를 재사용하지 않고 브라우저 메뉴의 수동 설치 방법을 안내합니다. 실패 후 버튼은 수동 안내를 다시 열 수 있으며 새 설치 이벤트가 도착하면 시스템 설치 동작으로 돌아갑니다. 최초 이벤트 대기 중에는 수동 안내를 표시하지 않습니다. 한편 실제 설치 완료는 `appinstalled` 또는 standalone 상태로 판단합니다. 광고 종류는 HTTPS 링크만 허용하며 실제 Google 광고 연동은 포함하지 않습니다.

홈의 배너 터치는 월 이동과 분리하고, Daily는 고정지출 영역 우측 1/4에 표시합니다. 여러 배너는 5초마다 자동 순환하며 하단 중앙에 점 인디케이터를 표시합니다. 숫자 페이지 표기와 재생/정지 버튼은 표시하지 않습니다. 스와이프·키보드 초점·마우스 올림·팝업·저장/설치 작업·비활성 탭에서는 전환을 제한합니다. 한 장뿐이거나 숨긴 배너에는 타이머를 유지하지 않습니다. 모바일 브라우저에서 배너 넘기기·뒤로가기 시 선택 날짜 유지·설치 후 숨김·큰 글씨를 확인합니다.

## 배너 관리자와 공개 배너 (#123)

배너 관리는 일반 앱과 별도 진입점·빌드로 제공합니다. 일반 앱에 관리자 메뉴를 추가하지 않습니다.

| 목적 | 명령 (앱 디렉터리) | 결과 |
|---|---|---|
| 일반 앱 | `pnpm build` | `dist/index.html` |
| 내부 관리자 | `pnpm build:admin` | `dist-admin/admin.html` |
| 빌드 분리 검사 | `pnpm check:admin-build` | 두 빌드 후 실행, 공개 JS에 관리자 진입 코드가 없으면 PASS |
| 관리자 개발 | `pnpm dev:admin` | `http://127.0.0.1:8444/admin.html` |

관리자 개발 프록시의 기본 대상은 `http://127.0.0.1:18081`입니다. 실제 내부 BE 연결에 맞게 실행 환경의 `MONEYSHEET_API_TARGET`으로 지정합니다. 이 값은 예시이며 서버 접속 정보나 비밀값을 저장소에 넣지 않습니다. 일반 앱 프록시는 기존 8080을 유지합니다.

`dist-admin`은 공개 FE 이미지·정적 파일 경로에 복사하지 않습니다. 관리자 서비스는 Tailscale 등 내부 연결과 별도 origin으로 제공하고, BE의 전용 커넥터·활성 관리자 권한·직접 로그인 세션 검사를 함께 적용해야 합니다. 빌드 분리는 접근 권한 검사를 대신하지 않습니다. 관리자 앱에는 가입·로그인 유지 복원·금융 화면 조회가 없으며, 변경 요청은 기존 CSRF 계약을 사용합니다. 401/권한 거부 시 보호 화면을 정리하고, 일시적인 통신 실패나 CSRF 갱신 실패에서는 편집 내용을 보존합니다.

관리자는 목록·보관 항목·변경 이력 조회, 초안 등록, 이미지 교체, 홈/Daily 미리보기, 예약 게시·중단·삭제를 사용할 수 있습니다. 앱 소식은 화면 설정·패치노트·설치로, 광고는 서버가 허용한 HTTPS 호스트로 연결합니다. 날짜 입력과 표시는 한국시간이며 요청은 UTC로 변환합니다. 이미지는 서버가 제공하는 제한을 안내하고 서버에서 최종 검증·정규화합니다. 파일 선택은 로컬 미리보기이며 저장하기 전 업로드하지 않습니다.

새 초안은 Idempotency-Key를 사용합니다. 저장 결과가 불명확하면 입력을 잠그고 동일한 요청으로 결과를 확인합니다. 저장 후 게시가 실패한 경우 기존 초안을 유지합니다. 편집은 version으로 충돌을 검사하며, 충돌 시 입력을 보존하고 최신 상세를 별도로 확인한 뒤 명시적으로 다시 불러옵니다. 변경 이력에는 API가 제공하는 동작·시각·버전·스냅샷만 표시합니다. 행위자 정보는 현재 응답에 없습니다. 관리자 입력·파일·권한 정보를 브라우저 영구 저장소에 저장하지 않습니다.

### 공개 배너 전환

기본 빌드는 `VITE_BANNER_SOURCE=static`으로 기존 배너 두 개를 유지합니다. 운영 준비가 완료되면 빌드 실행 환경에 `VITE_BANNER_SOURCE=api`를 지정하여 공개 배너 API로 전환합니다. 두 설정은 서로 다른 buildId를 생성합니다. 이 플래그는 비밀값이 아닙니다.

API 모드는 홈/Daily 진입·화면 복귀·예약 변경 시각에 목록을 갱신합니다. 목록이 비거나 조회에 실패하면 배너를 숨기며 정적 배너로 대체하지 않습니다. 금융 데이터와 로그인 세션은 배너 조회 실패에 영향을 받지 않습니다. 배너 이미지의 고유 색상과 전체 비율을 유지하고 테두리만 테마를 따릅니다. 기존 스와이프·5초 순환·숨기기·설치 동작을 유지합니다.

실제 활성화는 별도 운영 작업입니다. V18 백업·적용, 이미지 저장 볼륨, 전용 관리자 계정의 서버 권한 지정, 내부 origin 라우팅과 별도 빌드 배포를 확인한 뒤 공개 소스를 전환합니다. FE 구현·모의 API 테스트가 이 운영 절차의 완료를 의미하지 않습니다.

### 반응형 배너 소재 작성 (#123 추가)

서버 배너는 그림과 실제 제목·설명을 분리합니다. 홈은 문구 왼쪽/그림 오른쪽, Daily는 그림 위/문구 아래로 표시하며 관리자 미리보기에도 같은 컴포넌트를 사용합니다. 배너 바깥 높이와 금융 화면 배치는 유지합니다. 글씨를 이미지와 함께 축소하지 않습니다.

정사각형1:1 그림을 권장하며 가로1.91:1도 비율을 유지해 표시합니다. 사진·일러스트에 제목·로고·가짜 버튼을 합성하지 않는 원칙은 [Google 이미지 가이드](https://support.google.com/google-ads/answer/9823397?hl=en)와 [반응형 광고 작성 안내](https://support.google.com/google-ads/answer/7005917/create-a-responsive-display-ad)를 참고했습니다. Google 광고 SDK 연동이나 광고 규격 인증을 의미하지 않습니다. MoneySheet의 기존 업로드·정규화 제한은 그대로 유지합니다.

제목은30자 이내를 권장하며 서버의80자 제한을 바꾸지 않습니다. 홈 제목2줄/설명1줄, Daily 제목4줄/설명2줄을 표시하고 긴 문구는 시각적으로 생략합니다. 전체 원문은 DOM과 접근 가능한 이름/이미지 설명에 유지하며 닫기·광고·인디케이터 공간을 확보합니다. 기존 완성형 이미지를 그대로 사용하면 문구가 중복되므로 공개 API 전환 전에 글씨 없는 원본 그림으로 교체해야 합니다. 이 교체는 관리자 API의 기존 버전 충돌·게시 검증을 따르며 DB 스키마 변경은 필요하지 않습니다.

### 관리자 배너 컬러·링크

배너 편집에서8색 추천 팔레트와 직접 색상 선택을 제공합니다. 홈·Daily 미리보기는 같은 배경과 자동 대비 글자색을 사용하며, 이미지 원본 배경은 바꾸지 않습니다. 투명 PNG를 권장합니다. 앱 소식의 클릭 동작에 링크 열기를 선택할 수 있고 서버 허용 호스트의 HTTPS URL만 저장합니다. 일반 소식 링크에는 광고 표시를 붙이지 않습니다.

이 기능의 배경색 저장에는 BE V19가 필요합니다. 배포 전 해당 환경의 DB 백업·명시적 migrate/validate → 새 BE → FE 순서를 지킵니다. 구 서버가 색상을 생략하면 기존 크림색으로 표시합니다.


## Google 로그인 (개발 중)

기존 이메일/비밀번호 로그인과 함께 서버가 Google 기능을 켠 경우에만 로그인/가입 화면에 Google 버튼을 표시합니다. FE에는 client secret·Google ID/access token을 저장하지 않습니다. 고정 서버 경로로 이동하고 인증은 기존 HttpOnly 세션과 CSRF를 사용합니다.

Google 신규 가입은 닉네임·약관/개인정보 문서 확인 및 동의·만14세 이상 확인을 받습니다. 동일 이메일 계정을 자동 연결하지 않으며, 기존 비밀번호 로그인 후 MY → 계정관리에서 연결합니다. Google-only 사용자는 마지막 로그인 방법을 해제할 수 없으며 탈퇴 시 Google 재확인 후 다시 삭제 동의를 해야 합니다. 재확인 만료는 재시도할 수 있게 처리합니다.

개발 검수 포트는8460, callback은 /api/v1/auth/google/callback입니다. GoogleApi 파서·동의/연결/탈퇴 상태 테스트와 Google 인증을 모사하는 mobile Chromium/WebKit 테스트를 제공합니다. 모사 검증을 실제 Google 인증 또는 iPhone/Android 실기기 검수로 기록하지 않습니다. 앱 버전은 실제 검수 후1.9.0으로 확정할 예정이며 현재1.8.2를 유지합니다.

## 앱 진입과 로그인 유지 (1.11.0)

최초 로드·새로고침 및 hidden→visible 재진입은 POST /api/v1/auth/session?entry=true로 유효한 유지 증명의 만료를 현재+30일로 갱신합니다. 일반 업무 호출·단순 focus/online 확인은 연장하지 않습니다. 종료는 로그아웃이 아니며 명시적 로그아웃·비밀번호 변경·탈퇴의 기존 폐기는 유지합니다.

BE#78 선배포가 필요합니다. 일반 복원은 entry 생략으로 기존 동작을 유지하고, 다중 탭409는 /me를 한 번 확인합니다. 앱 설정·버전 표시와 패치노트의1.11.0에는 현재 완료한 로그인 유지 개선만 반영하며 이메일 변경·비밀번호 찾기·가이드 개편은 각 이슈 완료 시 추가합니다.

## 생활 예산 내부 명칭 전환 — #145

1.12.0 후속 리팩터링입니다. 화면·모델·mock은 LivingBudget 이름을 사용하고 예산·요약·분석만 `/api/v2`로 요청합니다. 인증과 기록 API는 `/api/v1`을 유지합니다. 계산 규칙은 바뀌지 않습니다.
배포는 BE #85의 V22 검증·적용과 BE 교체 후 FE를 적용하는 순서입니다. 이전 PWA는 BE의 v1 호환 계약을 계속 사용합니다. 자세한 내부 데이터 흐름은 [데이터 접근 구조](moneysheetFE/src/data/README.md)를 참고합니다.

사용 가이드 PNG는 배포 checkout에서 LFS 다운로드 없이 사용할 수 있도록 일반 Git 파일로 관리합니다. `pnpm guides:check`가 PNG 시그니처·치수와 미해결 LFS 포인터를 검사하며 일반/관리자 빌드 전에 실행됩니다. 가이드 이미지를 추가할 때도 `src/assets/guides/`의 런타임 예외를 유지합니다.
