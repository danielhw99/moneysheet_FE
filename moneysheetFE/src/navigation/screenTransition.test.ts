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
it('does not slide same-screen refreshes or menu tab changes',()=>{
 expect(screenSlideDirection('daily','daily')).toBe('none')
 expect(screenSlideDirection('home','my')).toBe('none')
 expect(screenSlideDirection('display-settings','monthly',true)).toBe('none')
})
