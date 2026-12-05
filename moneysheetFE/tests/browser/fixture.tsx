import { InlineCreationGroup } from '../../src/components/InlineCreationGroup'
import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import AppSelect from '../../src/components/AppSelect'
import CategoryPicker from '../../src/components/CategoryPicker'
import PaymentMethodPicker from '../../src/components/PaymentMethodPicker'
import { DataProvider, useDataAccess } from '../../src/data/DataProvider'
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
 const [counts,setCounts]=useState({category:0,payment:0,fixed:0})
 const { pending, mutate }=useDataAccess()
 const release=useRef<(()=>void)|null>(null)
 const count=(key:keyof typeof counts)=>setCounts(previous=>({...previous,[key]:previous[key]+1}))
 const toggleLock=()=>{
  if(release.current){release.current();release.current=null;return}
  // Hold a synthetic mutation open to exercise the provider's actual pending state.
  void mutate(()=>new Promise<void>(resolve=>{release.current=resolve}))
 }
 const fixedLayout=new URLSearchParams(location.search).get('layout')==='fixed'
 const fixedPicker=<label className="field"><span>고정비 항목</span><AppSelect aria-label="고정비 항목" value={fixed} disabled={pending} onValueChange={value=>{setFixed(value);count('fixed')}}><option value="">항목 선택</option><option value="rent">월세</option><option value="phone">통신비</option><option value="blocked" disabled>선택 불가</option></AppSelect></label>
 return <main className="prototype" style={{padding:16,justifyContent:'flex-start',gap:12}}>
  <HomeMonthHeader month={currentMonth()} changeMonth={()=>{}}/>
  <label className="field"><span>내용</span><input aria-label="내용" /></label>
  <div className="record-selection-row">
   {fixedLayout ? fixedPicker : <CategoryPicker scope="mainTransaction" direction="expense" value={category} onChange={value=>{setCategory(value);count('category')}}/>}
   <PaymentMethodPicker value={payment} onChange={value=>{setPayment(value);count('payment')}}/>
  </div>
  {!fixedLayout && fixedPicker}
  <button type="button" aria-pressed={pending} onClick={toggleLock}>입력 잠금 전환</button>
  <output style={{display:'block',overflowWrap:'anywhere'}} aria-label="선택 결과">{JSON.stringify({category,payment,fixed})}</output>
  <output style={{display:'block',overflowWrap:'anywhere'}} aria-label="선택 횟수">{JSON.stringify(counts)}</output>
 </main>
}
createRoot(document.getElementById('root')!).render(<StrictMode><DataProvider implementation={api}><InlineCreationGroup><Fixture/></InlineCreationGroup></DataProvider></StrictMode>)
