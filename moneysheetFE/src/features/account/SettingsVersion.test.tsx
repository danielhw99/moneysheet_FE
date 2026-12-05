import { AppVersionProvider } from '../../version/AppVersionProvider'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { version } from '../../../package.json'
import SettingsScreen from './SettingsScreen'
import { mockDialog } from '../../test/mockDialog'
mockDialog()

it('opens separate service terms and application version screens from settings',()=>{
 const go=vi.fn()
 render(<SettingsScreen type="settings" go={go}/>)
 fireEvent.click(screen.getByRole('button',{name:'서비스 약관'}))
 expect(go).toHaveBeenLastCalledWith('service-terms')
 fireEvent.click(screen.getByRole('button',{name:'앱 정보'}))
 expect(go).toHaveBeenLastCalledWith('app-version')
 expect(screen.queryByRole('button',{name:'이용약관'})).not.toBeInTheDocument()
 expect(screen.queryByRole('region',{name:'앱 버전'})).not.toBeInTheDocument()
})
it('opens each legal document within service terms and returns to settings',()=>{
 const go=vi.fn()
 render(<SettingsScreen type="service-terms" go={go}/>)
 for(const name of ['이용약관','개인정보처리방침','오픈소스 라이선스']){
  fireEvent.click(screen.getByRole('button',{name}))
  expect(screen.getByRole('dialog')).toHaveAccessibleName(name)
  fireEvent.click(screen.getByRole('button',{name:'닫기'}))
 }
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(go).toHaveBeenCalledWith('settings')
})
it('shows the current and latest release versions in application version information',async()=>{
 const go=vi.fn()
 render(<AppVersionProvider load={()=>Promise.resolve(version)}><SettingsScreen type="app-version" go={go}/></AppVersionProvider>)
 expect(await screen.findByText('최신 버전입니다.')).toBeInTheDocument()
 expect(screen.getAllByText(version)).toHaveLength(2)
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(go).toHaveBeenCalledWith('settings')
})

it('opens release notes from app information',async()=>{
 const go=vi.fn()
 render(<AppVersionProvider load={()=>Promise.resolve(version)}><SettingsScreen type="app-version" go={go}/></AppVersionProvider>)
 await screen.findByText('최신 버전입니다.')
 fireEvent.click(screen.getByRole('button',{name:'패치노트'}))
 expect(go).toHaveBeenCalledWith('patch-notes')
})
