import {origin} from './site/info'
export default function robots(){
  return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/account','/learn','/clinical','/student','/instructor','/monitor']},sitemap:origin+'/sitemap.xml'}
}
