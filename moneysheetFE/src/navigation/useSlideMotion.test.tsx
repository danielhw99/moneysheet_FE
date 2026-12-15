import * as React from 'react'
import {act,fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {useSlideMotion} from './useSlideMotion'
it('keeps the DOM and input while cancelling unfinished slides on rapid navigation',()=>{
 const animations:{cancel:ReturnType<typeof vi.fn>}[]=[]
 const animate=vi.fn((_frames:Keyframe[],_options:KeyframeAnimationOptions)=>{const animation={cancel:vi.fn(),finished:new Promise<void>(()=>{})};animations.push(animation);return animation})
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false})))
 const descriptor=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate')
 Object.defineProperty(HTMLElement.prototype,'animate',{value:animate,configurable:true})
 try{
  function View({route}:{route:string}){const ref=useSlideMotion<HTMLDivElement>(route,()=>route==='detail'?'forward':'back');return <div ref={ref}><input aria-label="draft" defaultValue="kept"/></div>}
  const view=render(<View route="list"/>),input=screen.getByRole('textbox',{name:'draft'})
  input.focus();view.rerender(<View route="detail"/>);expect(animate.mock.calls[0][0]).toEqual([{transform:'translateX(100%)'},{transform:'translateX(0)'}])
  expect(document.querySelector('[data-slide-snapshot]')).toHaveAttribute('inert');expect(document.querySelector('[data-slide-snapshot]')).toHaveAttribute('aria-hidden','true')
  expect(animate.mock.calls[1][0]).toEqual([{transform:'translateX(0)'},{transform:'translateX(-100%)'}])
  view.rerender(<View route="list"/>);expect(animations[0].cancel).toHaveBeenCalledOnce();expect(screen.getByRole('textbox',{name:'draft'})).toBe(input);expect(input).toHaveFocus()
  expect(animations[1].cancel).toHaveBeenCalledOnce();expect(document.querySelectorAll('[data-slide-snapshot]')).toHaveLength(1)
  view.unmount();expect(animations[2].cancel).toHaveBeenCalledOnce();expect(animations[3].cancel).toHaveBeenCalledOnce();expect(document.querySelector('[data-slide-snapshot]')).toBeNull()
 }finally{if(descriptor)Object.defineProperty(HTMLElement.prototype,'animate',descriptor);else Reflect.deleteProperty(HTMLElement.prototype,'animate');vi.unstubAllGlobals()}
})
it('does not animate for reduced motion or missing animation support',()=>{
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 const animate=vi.fn(),descriptor=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate')
 Object.defineProperty(HTMLElement.prototype,'animate',{value:animate,configurable:true})
 try{
  function View({route}:{route:string}){const ref=useSlideMotion<HTMLDivElement>(route,()=> 'forward');return <div ref={ref}/>}
  const view=render(<View route="list"/>);view.rerender(<View route="detail"/>);expect(animate).not.toHaveBeenCalled()
  Reflect.deleteProperty(HTMLElement.prototype,'animate');view.rerender(<View route="other"/>)
 }finally{if(descriptor)Object.defineProperty(HTMLElement.prototype,'animate',descriptor);else Reflect.deleteProperty(HTMLElement.prototype,'animate');vi.unstubAllGlobals()}
})

it('captures the latest input and scroll when a sibling tab is clicked',()=>{
 const animate=vi.fn(()=>({cancel:vi.fn(),finished:new Promise<void>(()=>{})}))
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false})))
 const descriptor=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'animate')
 Object.defineProperty(HTMLElement.prototype,'animate',{value:animate,configurable:true})
 try{
  function View(){const [route,setRoute]=React.useState('home');const ref=useSlideMotion<HTMLDivElement>(route,()=> 'forward',true);return <div ref={ref}><main><input aria-label="capture draft" defaultValue="old"/></main><button onClick={()=>setRoute('daily')}>tab</button></div>}
  const view=render(<View/>),input=screen.getByRole('textbox',{name:'capture draft'}) as HTMLInputElement
  fireEvent.change(input,{target:{value:'latest'}});input.parentElement!.scrollTop=45
  fireEvent.click(screen.getByRole('button',{name:'tab'}))
  const snapshot=document.querySelector('[data-slide-snapshot]')!
  expect(snapshot.querySelector('input')).toHaveValue('latest');expect(snapshot.scrollTop).toBe(45)
  view.unmount()
 }finally{if(descriptor)Object.defineProperty(HTMLElement.prototype,'animate',descriptor);else Reflect.deleteProperty(HTMLElement.prototype,'animate');vi.unstubAllGlobals()}
})
