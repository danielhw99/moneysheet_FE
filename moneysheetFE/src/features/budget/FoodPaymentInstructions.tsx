import type { FoodPaymentMode } from '../../data/models'

export default function FoodPaymentInstructions({mode}:{mode:FoodPaymentMode}) {
 return <>
   <b>식비는 어떻게 입금하나요?</b>
   <p>{mode==='monthStart'?'월 1일에 한 달 식비 전액을 Main 계산 잔액에 반영해요. 표시된 월 전체 금액을 Main 계좌에 직접 입금해 주세요.':'1차는 1일(1~10일 식비), 2차는 11일(11~20일 식비), 3차는 21일(21일~말일 식비)에 반영해요. 각 회차에 표시된 금액을 Main 계좌에 직접 입금해 주세요.'}</p>
   <p>첫 관리 월에는 설정한 식비 시작일부터 계산해요.</p>
   <p>머니시트가 실제 은행 이체를 하지는 않아요. 이 식비를 Daily 일반 입금으로 다시 기록하면 중복 반영될 수 있어요.</p>
 </>
}
