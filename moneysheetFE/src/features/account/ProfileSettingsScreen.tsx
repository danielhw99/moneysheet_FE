import { useRef, useState } from 'react'
import Header from '../../components/Header'
import type { Screen } from '../../types/navigation'
import { useAuth } from '../auth/AuthProvider'
import MyAccountMenu from './MyAccountMenu'
import ProfileAvatar from './ProfileAvatar'
import NicknameDialog from './NicknameDialog'

export default function ProfileSettingsScreen({go}:{go:(screen:Screen)=>void}) {
 const auth=useAuth(),[editingName,setEditingName]=useState(false),nameTrigger=useRef<HTMLButtonElement>(null)
 return <main className="detail-shell profile-settings-screen">
  <Header title="프로필 설정" onBack={()=>{if(!auth.busy)go('my')}} right={<MyAccountMenu/>}/>
  <div className="profile-settings-body">
   <section className="profile-centered" aria-label="프로필">
    <ProfileAvatar url={auth.profile?.avatarUrl} nickname={auth.profile?.nickname ?? ''}/>
    <b>{auth.profile?.nickname}</b>
    <button className="secondary-button" disabled={auth.busy} onClick={()=>go('profile-photo')}>프로필 사진 편집</button>
   </section>
   <section className="profile-name-summary" aria-label="닉네임 설정">
    <div><span>닉네임</span><strong>{auth.profile?.nickname}</strong></div>
    <button ref={nameTrigger} className="secondary-button" disabled={auth.busy} onClick={()=>setEditingName(true)}>닉네임 수정</button>
   </section>
  </div>
  {editingName && <NicknameDialog triggerRef={nameTrigger} close={()=>setEditingName(false)}/>}
 </main>
}
