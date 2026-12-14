# 데이터 접근 구조

## 진입점

- DataProvider는 HTTP 구현을 기본으로 선택합니다.
- MoneySheetDataAccess.ts와 models.ts는 화면에서 사용하는 Promise 계약과 모델을 정의합니다.
- http/createHttpDataAccess.ts와 도메인별 API 모듈은 BE DTO를 검사하고 화면 모델로 변환합니다.
- api/httpClient.ts는 동일 출처 요청(예산·요약·분석은 /api/v2, 나머지는 /api/v1), 세션 쿠키, CSRF, 공통 오류를 처리합니다.
- useDataQuery는 조회 상태·재시도·요청 공유를 담당합니다. 저장 후 조회 갱신은 DataProvider를 따릅니다.
- mock/은 테스트에서 주입할 수 있는 구현입니다. 서버 오류를 mock 성공으로 대체하지 않습니다.

## 데이터와 입력

최종 금액 집계·소유권·영속 저장은 BE에서 처리합니다. 화면은 요약 응답을 표시하고 입력 문자열·미저장 편집값·선택 상태를 관리합니다.
비교용 실제 계좌 잔액과 잠금 상태는 계정·날짜별로 서버에 저장합니다.

예산은 준비 API로 초안을 만들고 설정 API로 완료합니다. 고정비 목록은 비워 둘 수 있고 생활 예산은 필수입니다.
첫 관리 월의 livingBudgetStartDate는 준비 계약의 수정 가능 여부를 따르며, 설정 완료 후 변경할 수 없습니다.
시작일 이전 Daily 기록은 조회할 수 있고 해당 기간의 생활 예산은 0원입니다.

신규 생성은 writeAttempt의 요청 키를재사용해 응답 유실 후 재시도를 처리합니다. 실패 시 입력을 유지하고 이전 날짜·사용자의 지연 응답이 현재 화면을 덮지 않게 합니다.
새 API를 연결할 때는 DTO 검증, null과 ID 표현, 조회 키, 오류 처리, 저장 후 갱신을 함께 확인합니다.

## 검증

앱 루트에서 pnpm test, pnpm typecheck, pnpm build를 실행합니다.
응답 대역을 사용하는 화면 테스트와 실제 BE·DB 검증 결과는 구분해 기록합니다.

## 생활 예산 계약 전환 (#145 / BE #85)

도메인 이름은 `LivingBudget`, `livingBudgetStartDate`, `livingBudgetSummary`, 숫자 요약은 `livingBudgetAmount`를 사용합니다.
v2 예산·요약·분석은 새 BE가 선행 배포되어야 합니다. v1 인증·카테고리·결제수단·기록 API는 그대로 사용하며 하나의 httpClient가 세션/CSRF 상태를 공유합니다.
v2 실패 시 v1 저장을 자동 재시도하지 않습니다. 서버 오류를 mock 성공이나 0원으로 대체하지 않습니다.
기존 PWA는 새 BE의 v1 호환 계층을 사용합니다. v1 호환 계층 제거는 별도 배포 검증과 이슈가 필요합니다.
