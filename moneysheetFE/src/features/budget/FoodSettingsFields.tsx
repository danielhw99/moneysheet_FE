import AppSelect from '../../components/AppSelect'
import MoneyInput from '../../components/MoneyInput'
import type { FoodPaymentMode } from '../../data/models'

export type FoodAmounts = { weekday: string; saturday: string; sunday: string }
type Props = { mode: FoodPaymentMode; setMode: (value: FoodPaymentMode) => void; amounts: FoodAmounts; setAmounts: (value: FoodAmounts) => void; disabled?: boolean }
export default function FoodSettingsFields({mode,setMode,amounts,setAmounts,disabled=false}:Props) {
 return <section className="food-settings-fields">
  <h2>식비 관리</h2>
  <fieldset className="food-settings-options" disabled={disabled}>
   <label className="field"><span>식비 예산 반영 방식</span><AppSelect aria-label="지급 방식" value={mode} onValueChange={value=>setMode(value as FoodPaymentMode)}><option value="threeInstallments">1·11·21일에 3회 분할</option><option value="monthStart">월 1일에 전액 반영</option></AppSelect></label>
   <p className="form-help">1️⃣1·11·21일에 반영하기<br/>식비 예산을 1일, 11일, 21일로 나누어 관리하면 과소비를 예방할 수 있어요. <br/>머니시트가 자동으로 분할하여 관리해 드립니다.<br/> <br/>2️⃣월 1일에 전액 반영하기<br/>월 1일부터 식비 예산을 전부 직접 관리합니다.</p>
   <p className="form-help">식비 설정은 주중과 주말로 나누어 예산을 책정합니다. 하루에 식비를 얼마나 사용할지 정해보고 아래 식비칸을 채워주세요.</p>
   {([['주중 하루 식비','weekday'],['토요일 하루 식비','saturday'],['일요일 하루 식비','sunday']] as const).map(([label,key])=><label className="field" key={key}><span>{label}<small> (필수)</small></span><MoneyInput aria-label={label} required aria-required={true} value={amounts[key]} onValueChange={value=>setAmounts({...amounts,[key]:value})}/></label>)}
  </fieldset>
 </section>
}
