(() => {
 const form=document.getElementById('vip-email-change');
 if(!form)return;
 const confirm=document.getElementById('vip-email-confirm');
 const fields=form.elements;
 const submit=form.querySelector('[type=submit]');
 const reset=form.querySelector('[type=reset]');
 const status=form.querySelector('[role=status]');
 let challenge=null;
 function clear(){
  challenge=null;confirm.hidden=true;fields.code.value='';
  fields.code.required=false;fields.code.disabled=true;
  fields.current.readOnly=fields.next.readOnly=false;
  submit.textContent='Send code to new email';
 }
 form.addEventListener('reset',()=>{clear();status.textContent=''});
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  submit.disabled=reset.disabled=true;
  status.textContent='';
  try{
   const response=await fetch(form.dataset.endpoint || '/api/admin/vip-email',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:challenge?'apply':'request',current_email:fields.current.value,
      new_email:fields.next.value,identity_checked:fields.verified.checked,challenge,code:fields.code.value})
   });
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Unable to update email.');
   if(challenge){
    form.reset();
    status.textContent='VIP email updated. The member can sign in again using the new address.';
   }else{
    challenge=data.challenge;confirm.hidden=false;fields.code.disabled=false;fields.code.required=true;
    fields.current.readOnly=fields.next.readOnly=true;
    submit.textContent='Verify and change VIP email';fields.code.focus();
    status.textContent='Code sent to the new address. Enter the code supplied by the member.';
   }
  }catch(error){status.textContent=error.message}
  finally{submit.disabled=reset.disabled=false}
 });
})();
