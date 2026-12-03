import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import AnalysisHelp from './AnalysisHelp'

it('shows explanations on hover or tap and closes on Escape or outside touch',()=>{
 render(<AnalysisHelp term="총지출">고정비·식비 예산과 그 외 지출의 합계예요.</AnalysisHelp>)
 const trigger=screen.getByRole('button',{name:'총지출'})
 expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
 fireEvent.mouseEnter(trigger)
 expect(screen.getByRole('tooltip')).toHaveTextContent('고정비·식비 예산과 그 외 지출의 합계예요.')
 fireEvent.keyDown(document,{key:'Escape'})
 expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
 fireEvent.click(trigger)
 expect(screen.getByRole('tooltip')).toBeInTheDocument()
 fireEvent.pointerDown(document.body)
 expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
