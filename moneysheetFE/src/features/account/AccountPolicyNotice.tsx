import type {AccountPolicyState} from './useAccountPolicy'
import './account-policy.css'

export default function AccountPolicyNotice({policy,id,menu=false}:{policy:AccountPolicyState;id?:string;menu?:boolean}){
 if(policy.error)return <div id={id} className="account-policy-notice" role="alert">
  <p>계정 보호 상태를 확인하지 못했어요.</p>
  <button type="button" role={menu?'menuitem':undefined} className="secondary-button" disabled={policy.loading} onClick={()=>void policy.refresh()}>다시 확인</button>
 </div>
 if(!policy.protectedAccount)return null
 return <div id={id} className="account-policy-notice" role="status">
  <strong>시연 계정</strong>
  <p>비밀번호, 이메일 변경과 회원 탈퇴가 제한된 계정입니다.</p>
 </div>
}
