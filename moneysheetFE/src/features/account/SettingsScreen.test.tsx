import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import SettingsScreen from './SettingsScreen'
it('separates appearance, legal and version destinations into labelled groups',()=>{
 const go=vi.fn();render(<SettingsScreen type="settings" go={go}/>)
 for(const [group,button,destination] of [['화면 설정','화면 설정','display-settings'],['서비스 약관','서비스 약관','service-terms'],['애플리케이션 정보','어플리케이션 버전 정보','app-version']]){
  fireEvent.click(within(screen.getByRole('region',{name:group})).getByRole('button',{name:button}))
  expect(go).toHaveBeenLastCalledWith(destination)
 }
})
