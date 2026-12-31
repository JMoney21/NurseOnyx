import {origin} from './site/info'
export default function sitemap(){
  return ['/','/schools','/products','/resources','/challenge','/ambassadors','/privacy','/terms']
    .map(path=>({url:origin+path}))
}
