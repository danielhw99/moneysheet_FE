import { cleanup } from '@testing-library/react'
import { beforeEach, afterEach, vi } from 'vitest'
export function mockDialog() {
 const original=Object.getOwnPropertyDescriptors(HTMLDialogElement.prototype)
 beforeEach(()=>{
  Object.defineProperty(HTMLDialogElement.prototype,'showModal',{configurable:true,writable:true,value:vi.fn(function(this:HTMLDialogElement){this.setAttribute('open','')})})
  Object.defineProperty(HTMLDialogElement.prototype,'close',{configurable:true,writable:true,value:vi.fn(function(this:HTMLDialogElement){this.removeAttribute('open')})})
 })
 afterEach(()=>{cleanup();for(const name of ['showModal','close']){if(original[name])Object.defineProperty(HTMLDialogElement.prototype,name,original[name]);else Reflect.deleteProperty(HTMLDialogElement.prototype,name)}})
}
