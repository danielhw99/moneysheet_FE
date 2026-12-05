import changelog from '../../../../CHANGELOG.md?raw'

export const releaseGroups = ['업데이트', '개선', '버그수정', '대규모업데이트', '새 기능'] as const
export type ReleaseGroup = typeof releaseGroups[number]
export type ReleaseNote = {
 version: string
 date: string
 sections: { title: ReleaseGroup; items: string[] }[]
 notes: string[]
}

// CHANGELOG.md is the single source for both repository and in-app release notes.
export function parseReleaseNotes(source: string): ReleaseNote[] {
 const releases: ReleaseNote[] = []
 let release: ReleaseNote | undefined
 let section: ReleaseNote['sections'][number] | undefined
 for (const raw of source.split(/\r?\n/)) {
  const line=raw.trim()
  const heading=/^## (\d+\.\d+\.\d+) — (\d{4}-\d{2}-\d{2})$/.exec(line)
  if(heading) {
   release={version:heading[1],date:heading[2],sections:[],notes:[]}
   releases.push(release);section=undefined
  } else if(line.startsWith('## ')) { release=undefined;section=undefined }
  else if(release && line.startsWith('### ')) {
   const title=line.slice(4) as ReleaseGroup
   section=releaseGroups.includes(title)?{title,items:[]}:undefined
   if(section)release.sections.push(section)
  } else if(release && section && line.startsWith('- ')) section.items.push(line.slice(2))
  else if(release && line && !line.startsWith('#')) release.notes.push(line)
 }
 return releases
}
export const releaseNotes = parseReleaseNotes(changelog)
