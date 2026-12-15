import {expect,it} from 'vitest'
import {screenSlideDirection} from './screenTransition'
it('moves into child screens rightward and returns to their parents leftward',()=>{
 expect(screenSlideDirection('my','settings')).toBe('forward')
 expect(screenSlideDirection('settings','display-settings')).toBe('forward')
 expect(screenSlideDirection('profile-photo','my')).toBe('back')
 expect(screenSlideDirection('display-settings','settings')).toBe('back')
 expect(screenSlideDirection('daily','memos')).toBe('forward')
 expect(screenSlideDirection('memos','daily')).toBe('back')
 expect(screenSlideDirection('patch-notes','home',false,'home')).toBe('back')
})
it('keeps same-screen refreshes still and follows tab order',()=>{
 expect(screenSlideDirection('daily','daily')).toBe('none')
 expect(screenSlideDirection('home','my')).toBe('forward')
 expect(screenSlideDirection('display-settings','monthly',true)).toBe('back')
})

it('uses horizontal order for every pair of bottom tabs and each section child',()=>{
 const tabs=['home','daily','monthly','my'] as const
 for(let from=0;from<tabs.length;from++)for(let to=0;to<tabs.length;to++)expect(screenSlideDirection(tabs[from],tabs[to],true)).toBe(from===to?'none':to>from?'forward':'back')
 expect(screenSlideDirection('transactions','monthly',true)).toBe('forward')
 expect(screenSlideDirection('analysis','daily',true)).toBe('back')
 expect(screenSlideDirection('profile-photo','my',true)).toBe('back')
 expect(screenSlideDirection('patch-notes','my',true,'daily')).toBe('forward')
})
