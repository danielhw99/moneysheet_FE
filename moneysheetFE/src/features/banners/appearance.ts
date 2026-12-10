import type { CSSProperties } from 'react'
export const defaultBannerColor='#fff4df'
export const bannerColors=[
 {name:'크림',value:'#fff4df'},{name:'흰색',value:'#ffffff'},{name:'회색',value:'#e8e8e8'},
 {name:'하늘',value:'#e4f0ff'},{name:'민트',value:'#dff3e7'},{name:'분홍',value:'#ffe7ed'},
 {name:'라벤더',value:'#eee5ff'},{name:'차콜',value:'#252525'},
] as const
export function bannerStyle(value:string=defaultBannerColor):CSSProperties&{'--banner-background':string;'--banner-foreground':string} {
 const color=/^#[0-9a-fA-F]{6}$/.test(value)?value.toLowerCase():defaultBannerColor
 const [r,g,b]=color.slice(1).match(/../g)!.map(h=>parseInt(h,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
 const luminance=r*.2126+g*.7152+b*.0722
 const foreground=(luminance+.05)/.05>=1.05/(luminance+.05)?'#000000':'#ffffff'
 return {'--banner-background':color,'--banner-foreground':foreground}
}
