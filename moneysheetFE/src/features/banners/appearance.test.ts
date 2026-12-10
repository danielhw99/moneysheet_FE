import { expect, it } from 'vitest'
import { bannerColors, bannerStyle } from './appearance'
import { parsePublicBanners } from './model'
const banner={id:'1',title:'소식',description:'',imageAlt:'소개',kind:'announcement',imageUrl:'/api/v1/banners/1/image',imageVersion:'a'.repeat(64),target:{type:'external',url:'https://moneysheet.site/privacy/'}}
it('keeps legacy background and accepts safe announcement links',()=>{
 expect(parsePublicBanners({items:[banner],nextChangeAt:null}).items[0].backgroundColor).toBe('#fff4df')
 expect(parsePublicBanners({items:[{...banner,backgroundColor:'#AABBCC'}],nextChangeAt:null}).items[0].backgroundColor).toBe('#aabbcc')
 for(const color of ['red','#fff','#123456;display:none'])expect(()=>parsePublicBanners({items:[{...banner,backgroundColor:color}],nextChangeAt:null})).toThrow()
})
it('provides contrasting text for every palette shade and custom colors',()=>{
 expect(bannerStyle('#000000')['--banner-foreground']).toBe('#ffffff')
 expect(bannerStyle('#ffffff')['--banner-foreground']).toBe('#000000')
 for(const color of [...bannerColors.map(c=>c.value),'#777777','#ff0000','#001122']){
  const rgb=color.slice(1).match(/../g)!.map(h=>parseInt(h,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
  const l=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722
  expect(bannerStyle(color)['--banner-foreground']==='#ffffff'?1.05/(l+.05):(l+.05)/.05).toBeGreaterThanOrEqual(4.5)
 }
 expect(bannerStyle('red;display:none')['--banner-background']).toBe('#fff4df')
})
