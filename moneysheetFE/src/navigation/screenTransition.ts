import type {Screen} from '../types/navigation'

export type SlideDirection = 'forward' | 'back' | 'none'
const roots: readonly Screen[] = ['home','daily','monthly','my']
const parents: Partial<Record<Screen,Screen>> = {
 'basic-fixed':'basic','basic-living':'basic',
 account:'my',profile:'my','profile-photo':'profile',settings:'my','display-settings':'settings',
 'service-terms':'settings','app-version':'settings','patch-notes':'app-version',
 categories:'monthly','fixed-categories':'categories','transaction-categories':'categories',
 'payment-methods':'monthly','living-budget-settings':'monthly',basic:'monthly',analysis:'monthly',
 transactions:'daily',memos:'daily','fixed-pay':'daily',income:'monthly',extra:'monthly',
}
export function screenSlideDirection(from:Screen,to:Screen,viaTab=false,patchOrigin?:Screen):SlideDirection {
 if(from===to)return 'none'
 if(roots.includes(to)&&(viaTab||roots.includes(from))){
  let origin:Screen|undefined=from
  while(origin&&!roots.includes(origin))origin=origin==='patch-notes'?patchOrigin??parents[origin]:parents[origin]
  const before=origin?roots.indexOf(origin):-1,after=roots.indexOf(to)
  if(before>=0&&before!==after)return after>before?'forward':'back'
  return 'back'
 }
 let parent:Screen|undefined=from==='patch-notes'?patchOrigin??parents[from]:parents[from]
 while(parent){if(parent===to)return 'back';parent=parents[parent]}
 return roots.includes(to)?'back':'forward'
}
