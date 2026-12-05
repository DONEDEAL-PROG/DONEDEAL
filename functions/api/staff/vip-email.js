import {staffAuth,can,result} from './_auth.js';
import {changeVipEmail} from '../admin/vip-email.js';

export async function onRequestPost({request,env}){
 const staff=await staffAuth(request,env);
 if(!staff)return result({error:'Unauthorized'},401);
 if(!can(staff,'vip_email_change'))return result({error:'VIP email change permission is required.'},403);
 return changeVipEmail({request,env,actor:{type:'staff',id:staff.id,cookie:'dd_staff='}});
}
