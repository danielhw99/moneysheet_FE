import { createHttpClient, type HttpClient } from '../api/httpClient'
import { parsePublicBanners, type Placement } from '../features/banners/model'

// Public banner failures never invalidate the financial application's session.
export function createBannerApi(client:HttpClient=createHttpClient()) {
 return {async list(placement:Placement){return parsePublicBanners(await client.get(`/banners?placement=${placement}`,{notifyUnauthorized:false}))}}
}
export const bannerApi=createBannerApi()
