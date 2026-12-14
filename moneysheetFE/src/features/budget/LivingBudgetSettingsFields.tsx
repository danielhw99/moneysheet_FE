import AppSelect from '../../components/AppSelect'
import MoneyInput from '../../components/MoneyInput'
import type { LivingBudgetPaymentMode } from '../../data/models'

export type LivingBudgetAmounts = { weekday: string; saturday: string; sunday: string }
type Props = { mode: LivingBudgetPaymentMode; setMode: (value: LivingBudgetPaymentMode) => void; amounts: LivingBudgetAmounts; setAmounts: (value: LivingBudgetAmounts) => void; disabled?: boolean }
export default function LivingBudgetSettingsFields({mode,setMode,amounts,setAmounts,disabled=false}:Props) {
 return <section className="living-budget-settings-fields">
  <h2>생활 예산 관리</h2>
  <fieldset className="living-budget-settings-options" disabled={disabled}>
   <label className="field"><span>생활 예산 반영 방식</span><AppSelect aria-label="지급 방식" value={mode} onValueChange={value=>setMode(value as LivingBudgetPaymentMode)}><option value="threeInstallments">1·11·21일에 3회 분할</option><option value="monthStart">월 1일에 전액 반영</option></AppSelect></label>
   <p className="form-help">1️⃣1·11·21일에 반영하기<br/>생활 예산을 1일, 11일, 21일로 나누어 관리하면 과소비를 예방할 수 있어요. <br/>머니시트가 자동으로 분할하여 관리해 드립니다.<br/> <br/>2️⃣월 1일에 전액 반영하기<br/>월 1일부터 생활 예산을 전부 직접 관리합니다.</p>
   <p className="form-help">생활 예산 설정은 주중과 주말로 나누어 예산을 책정합니다. 하루에 쓸 금액을 정하고 아래에 입력해 주세요.</p>
   {([['주중 하루 예산','weekday'],['토요일 하루 예산','saturday'],['일요일 하루 예산','sunday']] as const).map(([label,key])=><label className="field" key={key}><span>{label}<small> (필수)</small></span><MoneyInput aria-label={label} required aria-required={true} value={amounts[key]} onValueChange={value=>setAmounts({...amounts,[key]:value})}/></label>)}
  </fieldset>
 </section>
}
