# FE 번들 크기

`moneysheetFE/`에서 Node 22와 잠금 파일의 pnpm 버전으로 `pnpm build` 후 `pnpm bundle:report`를 실행합니다. 보고서는 Vite manifest의 entry와 정적 imports를 따라 초기 JavaScript를 합산합니다. 동적 imports는 초기 합계에서 제외하고 청크별로 표시합니다. gzip은 같은 Node zlib 기본 설정으로 각 파일을 압축한 크기이며, 서버 압축 설정이나 Vite 로그와 다를 수 있습니다. CSS·이미지와 실제 실행 시간은 이 수치에 포함하지 않습니다.

## #167 기준값

2027-01-02, Node 22.23.5, pnpm 10.34.3, 공개 FE production 빌드 기준입니다.

| 구분 | 초기 JS 원본 | 초기 JS gzip |
|---|---|---|
| 최적화 전 | 748,237 bytes | 191,842 bytes |

기준 빌드의 JavaScript는 단일 entry이며 사용 가이드와 월별 분석을 정적 import합니다. 관리자 FE는 별도 entry와 산출물 디렉터리를 사용합니다. 분리 후의 크기와 동작 검증 결과는 후속 변경에서 기록합니다.
