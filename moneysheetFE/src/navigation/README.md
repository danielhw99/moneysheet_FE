# Android 설치 앱 뒤로가기 — #109

Chrome의 CloseWatcher가 있고 standalone/fullscreen으로 실행된 경우 합성 history 항목 없이 Android Back 신호를 받습니다. 열린 native dialog는 브라우저에 처리를 맡기고 공통 감시자는 잠시 해제합니다. 일반 하위 화면은 기존 뒤로가기 버튼을 실행하며 최상위 홈에서만 종료 확인을 표시합니다.

종료 취소 시 감시자를 복원합니다. 종료 확인 시 감시를 해제하고 window.close를 한 번 호출합니다. 브라우저가 닫기를 거부하면 다음 기본 Back을 가로막지 않고 안내하며, 계속 사용 버튼으로 다시 감시를 켤 수 있습니다. 강제 종료를 보장하거나 성공한 것으로 표시하지 않습니다. 지원 API가 없는 브라우저는 기존 history 경로를 사용합니다. 저장 중 차단과 미저장 이탈 확인은 공통 규칙을 유지합니다.

검증: CloseWatcher 모킹으로 history 미추가·하위 이동·취소 재등록·닫힘 거부 후 재확인 반복 방지·계속 사용을 확인합니다. 실제 Android의 홈 화면 설치 앱에서 OS 뒤로가기 및 종료 결과는 기기 검수가 필요합니다.

참고: https://developer.mozilla.org/en-US/docs/Web/API/CloseWatcher
