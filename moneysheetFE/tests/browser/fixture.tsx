import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import AppSelect from '../../src/components/AppSelect'
import CategoryPicker from '../../src/components/CategoryPicker'
import PaymentMethodPicker from '../../src/components/PaymentMethodPicker'
import { DataProvider } from '../../src/data/DataProvider'
import { createMockDataAccess } from '../../src/data/mock/createMockDataAccess'
import { HomeMonthHeader } from '../../src/features/home/HomeScreen'
import { currentMonth } from '../../src/utils/date'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'
const api=createMockDataAccess()
function Fixture() {
 const [category,setCategory]=useState<string|null>(null)
 const [payment,setPayment]=useState<string|null>(null)
 const [fixed,setFixed]=useState('')
 const [disabled,setDisabled]=useState(false)
 return <DataProvider implementation={api}><main className="prototype" style={{padding:16,justifyContent:'flex-start',gap:12}}>
  <HomeMonthHeader month={currentMonth()} changeMonth={()=>{}}/>
  <label className="field"><span>내용</span><input aria-label="내용" /></label>
  <CategoryPicker scope="mainTransaction" direction="expense" value={category} onChange={setCategory} pending={disabled}/>
  <PaymentMethodPicker value={payment} onChange={setPayment} pending={disabled}/>
  <label className="field"><span>고정비 항목</span><AppSelect aria-label="고정비 항목" value={fixed} disabled={disabled} onValueChange={setFixed}><option value="">항목 선택</option><option value="rent">월세</option><option value="phone">통신비</option><option value="blocked" disabled>선택 불가</option></AppSelect></label>
  <button type="button" onClick={()=>setDisabled(!disabled)}>입력 잠금 전환</button>
  <output style={{display:'block',overflowWrap:'anywhere'}} aria-label="선택 결과">{JSON.stringify({category,payment,fixed})}</output>
 </main></DataProvider>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Fixture/></StrictMode>)
