import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BannerCreative, BannerPreview } from './BannerCreative'

const creative={image:'/api/v1/banners/1/image',imageAlt:'레트로 컴퓨터 그림',title:'배너를 관리자 모드로 진행합니다!',description:'관리자에서 문구와 그림을 따로 바꿀 수 있어요.',advertisement:false}
it('renders title and description as visible text separate from artwork',()=>{
 const {container}=render(<BannerCreative {...creative}/>)
 expect(screen.getByText(creative.title).closest('.remote-banner-copy')).not.toBeNull()
 expect(screen.getByText(creative.description).closest('.remote-banner-copy')).not.toBeNull()
 expect(screen.getByRole('img',{name:creative.imageAlt})).toHaveAttribute('src',creative.image)
 expect(container.querySelector('.remote-banner-copy')).not.toHaveClass('remote-banner-caption')
})
it('previews entered copy even before selecting a file',()=>{
 render(<BannerPreview {...creative} placement="daily" image={null}/>)
 expect(screen.getByText(creative.title)).toBeVisible()
 expect(screen.getByText(creative.description)).toBeVisible()
 expect(screen.getByText('이미지를 선택해 주세요.')).toBeVisible()
})
it('keeps copy literal and image failures observable',()=>{
 const onError=vi.fn();const {container}=render(<BannerCreative {...creative} title={'<img src=x onerror=alert(1)>'} description="" advertisement onError={onError}/>)
 expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeVisible()
 expect(container.querySelectorAll('img')).toHaveLength(1)
 expect(screen.getByText('광고')).toBeVisible()
 fireEvent.error(screen.getByRole('img',{name:creative.imageAlt}));expect(onError).toHaveBeenCalledOnce()
})
