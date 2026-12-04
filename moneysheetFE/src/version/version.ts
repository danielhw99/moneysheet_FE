import { version } from '../../package.json'

// Only stable x.y.z releases are used by the public application.
export function parseVersion(value: unknown): string {
 if(typeof value !== 'string' || value.length > 40 || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value) || value.trim() !== value)throw new Error('올바른 버전 정보가 아니에요.')
 return value
}
declare const __APP_BUILD_ID__: string
export const currentBuildId = typeof __APP_BUILD_ID__ === 'string' ? __APP_BUILD_ID__ : 'development'
export type Release = {version:string;buildId:string|null}
export function normalizeRelease(value:string|Release):Release {
 const row=typeof value==='string'?{version:value,buildId:null}:value
 const version=parseVersion(row.version)
 if(row.buildId!==null && row.buildId!==undefined && (typeof row.buildId!=='string' || !/^[a-f0-9]{64}$/.test(row.buildId)))throw new Error('올바른 배포 정보가 아니에요.')
 return {version,buildId:row.buildId??null}
}
export const currentVersion = parseVersion(version)
export function compareVersions(left: string, right: string): -1 | 0 | 1 {
 const a=parseVersion(left).split('.').map(BigInt),b=parseVersion(right).split('.').map(BigInt)
 for(let index=0;index<3;index++){if(a[index]>b[index])return 1;if(a[index]<b[index])return -1}
 return 0
}
export async function loadLatestRelease(signal: AbortSignal): Promise<Release> {
 const base=new URL(import.meta.env.BASE_URL,window.location.origin)
 const url=new URL('version.json',base)
 url.searchParams.set('check',String(Date.now()))
 const response=await fetch(url.href,{cache:'no-store',credentials:'omit',redirect:'error',signal,headers:{Accept:'application/json'}})
 if(!response.ok)throw new Error('버전 정보를 불러오지 못했어요.')
 const data: unknown=await response.json()
 if(!data || typeof data!=='object' || !('version' in data))throw new Error('버전 정보를 확인하지 못했어요.')
 return normalizeRelease({version:parseVersion(data.version),buildId:'buildId' in data ? data.buildId as string : null})
}

export async function loadLatestVersion(signal:AbortSignal):Promise<string>{return (await loadLatestRelease(signal)).version}
