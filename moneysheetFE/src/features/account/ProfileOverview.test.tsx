import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from '../auth/AuthProvider'
import { createAuthApi } from '../auth/authApi'
import { ApiError } from '../../api/httpClient'
import { mockDialog } from '../../test/mockDialog'
import ProfileSettingsScreen from './ProfileSettingsScreen'
mockDialog()
const profile={id:'7',email:'demo@example.com',nickname:'Nick',avatarUrl:null}
function setup(){
 const go=vi.fn(),api={...createAuthApi(),me:vi.fn().mockResolvedValue(profile),updateProfile:vi.fn().mockResolvedValue({...profile,nickname:'NewNick'})}
 function View(){const auth=useAuth();return auth.profile?<ProfileSettingsScreen go={go}/>:null}
 render(<AuthProvider api={api}><View/></AuthProvider>);return {go,api}
}
it('opens a dedicated photo screen and a separate nickname dialog',async()=>{
 const {go}=setup()
 fireEvent.click(await screen.findByRole('button',{name:'프로필 사진 편집'}))
 expect(go).toHaveBeenCalledWith('profile-photo')
 expect(screen.queryByLabelText('사진 선택')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'닉네임 수정'}))
 expect(screen.getByRole('dialog',{name:'닉네임 수정'})).toBeInTheDocument()
 expect(screen.getByLabelText('닉네임')).toHaveValue('Nick')
 fireEvent.click(screen.getByRole('button',{name:'취소'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:'닉네임 수정'})).toHaveFocus()
})
it('preserves a duplicate nickname on error and prevents duplicate submissions',async()=>{
 const {api}=setup();let reject!:(error:unknown)=>void
 api.updateProfile.mockImplementationOnce(()=>new Promise((_,r)=>{reject=r}))
 fireEvent.click(await screen.findByRole('button',{name:'닉네임 수정'}))
 fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'NewNick'}})
 fireEvent.click(screen.getByRole('button',{name:'닉네임 저장'}))
 fireEvent.click(screen.getByRole('button',{name:'닉네임 저장'}))
 expect(api.updateProfile).toHaveBeenCalledOnce()
 await act(async()=>reject(new ApiError(409,'CONFLICT','중복',[{field:'nickname',message:'이미 사용 중인 닉네임이에요.'}])))
 expect(screen.getByLabelText('닉네임')).toHaveValue('NewNick')
 expect(screen.getByRole('dialog')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'닉네임 저장'}))
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
 expect(screen.getAllByText('NewNick')).toHaveLength(2)
})
