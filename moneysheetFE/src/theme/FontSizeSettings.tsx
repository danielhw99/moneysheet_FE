import { useId } from 'react'
import { setFontSizeStep, useFontSizeStep } from './fontSize'

export default function FontSizeSettings() {
 const step = useFontSizeStep(), id = useId()
 const description = step === 0 ? '기본 크기 (0)' : `${step > 0 ? '+' : ''}${step}`
 return <fieldset className="theme-settings font-size-settings">
  <legend>글씨 크기</legend>
  <div className="font-size-controls">
   <button type="button" aria-label="글씨 작게" disabled={step === -2} onClick={() => setFontSizeStep(step - 1)}>−</button>
   <output htmlFor={id} aria-live="polite">{description}</output>
   <button type="button" aria-label="글씨 크게" disabled={step === 3} onClick={() => setFontSizeStep(step + 1)}>+</button>
  </div>
  <input id={id} className="font-size-range" type="range" min="-2" max="3" step="1" value={step} aria-label="글씨 크기" aria-valuetext={description} onChange={event => setFontSizeStep(Number(event.target.value))}/>
  <div className="font-size-range-labels" aria-hidden="true"><span>−2</span><span>+3</span></div>
  <button className="text-button font-size-reset" type="button" aria-label="기본 크기로 복원" disabled={step === 0} onClick={() => setFontSizeStep(0)}>기본 크기로</button>
  <div className="font-size-preview" aria-label="글씨 크기 미리보기"><span>머니시트로 내 돈의 흐름을 확인하세요.</span><strong>123,456원</strong></div>
  <p>기본 글씨 크기에서 한 단계씩 조절해요. 이 기기의 브라우저에 저장돼요.</p>
 </fieldset>
}
