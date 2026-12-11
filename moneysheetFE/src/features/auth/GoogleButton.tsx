import GoogleMark from './GoogleMark'
export default function GoogleButton({children,disabled,onClick}:{children?:React.ReactNode;disabled?:boolean;onClick:()=>void}){
 return <button type="button" className="google-signin" disabled={disabled} onClick={onClick}>
  <GoogleMark/>
  <span>{children??'Google 계정으로 계속하기'}</span>
 </button>
}
