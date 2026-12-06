
(()=>{
'use strict';

const $=id=>document.getElementById(id);

const sessionChangeKey='dd-member-session-change';
let memberId=null;
let sessionCheck=0;
let conversationScope=0;
const storageKey=()=>`dd_support_member_v2:${memberId}`;
const historyKey=()=>`dd_support_member_history_v2:${memberId}`;

let ticket=null;
let mode='ticket';
let refreshingTicket=null;
let checkingLive=false;
let checkingAvailability=false;
let lastAvailability=null;
let sending=false;
let creating=false;
let lastMessages='';
let currentStep=0;

const note=message=>{
  $('notice').textContent=ticket? '':message;
  $('chatNotice').textContent=ticket?message:'';
};

const form=$('newTicket');
const steps=[...form.querySelectorAll('[data-support-step]')];
const markers=[...document.querySelectorAll('.support-steps li')];

function subject(){
  const value=form.elements.topic.value;
  return value==='other'?$('subject').value:value;
}

function syncTopic(){
  const other=form.elements.topic.value==='other';
  $('otherConcern').hidden=!other;
  $('subject').disabled=!other;
  $('subject').required=other;
}

function requestMessage(){
  const order=$('supportOrder').value.trim();
  const message=$('initial').value.trim();
  return order?'Order number: '+order+'\n\n'+message:message;
}

function feedback(message){
  $('ticketFeedback').textContent=message;
  $('ticketFeedback').hidden=!message;
}

function validStep(index){
  if(index===1){
    const draft=$('initial');
    $('name').setCustomValidity($('name').value.trim()?'':'Enter your name.');
    draft.setCustomValidity(!draft.value.trim()?'Enter a message.':
      requestMessage().length>2000?'Shorten your message so the order number and message total 2,000 characters or less.':'');
  }
  for(const field of steps[index].querySelectorAll('input,select,textarea')){
    if(!field.reportValidity())return false;
  }
  return true;
}

function review(){
  const rows=[
    ['Concern',subject()],['Name',$('name').value.trim()],['Email',$('email').value.trim()],
    ['Phone',mode==='live'?$('phone').value.trim():''],['Order number',$('supportOrder').value.trim()],
    ['Message',$('initial').value.trim()]
  ];
  const list=$('supportReview');
  list.replaceChildren();
  for(const [label,value] of rows){
    if(!value)continue;
    const name=document.createElement('dt');
    const detail=document.createElement('dd');
    name.textContent=label;
    detail.textContent=value;
    list.append(name,detail);
  }
}

function showStep(index,focus=true){
  currentStep=index;
  feedback('');
  steps.forEach((panel,i)=>{panel.hidden=i!==index});
  markers.forEach((marker,i)=>{
    if(i===index)marker.setAttribute('aria-current','step');
    else marker.removeAttribute('aria-current');
    marker.classList.toggle('complete',i<index);
    marker.firstElementChild.textContent=i<index?'✓':String(i+1);
  });
  $('supportBack').hidden=index===0;
  $('supportNext').hidden=index===2;
  $('supportNext').textContent=index===1?'Review request':'Continue';
  $('startSubmit').hidden=index!==2;
  if(index===2)review();
  if(focus)steps[index].querySelector('h3').focus();
}

form.addEventListener('change',event=>{
  if(event.target.name==='topic')syncTopic();
});
form.addEventListener('input',()=>{
  $('initial').setCustomValidity('');
  $('name').setCustomValidity('');
  feedback('');
});
function nextStep(){
  if(currentStep<2&&validStep(currentStep))showStep(currentStep+1);
}
$('supportBack').onclick=()=>{if(!creating)showStep(currentStep-1)};
$('supportNext').onclick=nextStep;

const compose=$('message');
function resizeComposer(){
  compose.style.height='46px';
  compose.style.height=Math.min(112,Math.max(46,compose.scrollHeight))+'px';
}
function resetComposer(){
  compose.value='';
  $('sendFeedback').textContent='';
  $('retryMessage').hidden=true;
  $('sendMessage').disabled=true;
  resizeComposer();
}
compose.addEventListener('input',()=>{
  $('sendMessage').disabled=sending||!compose.value.trim();
  resizeComposer();
});

const dateFormat=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'});
const timeFormat=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
function messageDate(value){
  const raw=typeof value==='string'?value:'';
  return new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)?raw.replace(' ','T')+'Z':raw);
}

function appendMessage(list,message){
  const mine=message.sender==='guest';
  const div=document.createElement('article');
  div.className='bubble'+(mine?' mine':'');
  const author=document.createElement('strong');
  author.textContent=mine?'You':'DONEDEAL Support';
  const text=document.createElement('div');
  text.textContent=message.body;
  div.append(author,text);
  const date=messageDate(message.created_at);
  if(!Number.isNaN(date.getTime())){
    const time=document.createElement('time');
    time.dateTime=date.toISOString();
    time.textContent=timeFormat.format(date);
    div.append(time);
  }
  list.append(div);
}

function showTicketStatus(status,messages){
  const badge=$('conversationMode');
  const last=messages.at(-1);
  const closed=status==='closed';
  const live=ticket?.mode==='live'
    ? {waiting:'Waiting for agent',accepted:'Agent connected',ended:'Chat ended',cancelled:'Cancelled'}[ticket.liveState]
    : '';
  badge.textContent=closed?'Closed':live|| (last?.sender==='guest'?'Awaiting reply':last?'Support replied':'Open');
  badge.className='status '+(closed||['ended','cancelled'].includes(ticket?.liveState)?'ended':
    ticket?.liveState==='accepted'||(!live&&last&&last.sender!=='guest')?'accepted':'');
  $('send').classList.toggle('hidden',closed);
}

async function json(url,options={}){
  const response=await fetch(url,{
    cache:'no-store',
    ...options
  });

  let data;

  try{
    data=await response.json();
  }catch{
    throw Error('Support service unavailable');
  }

  if(!response.ok){
    throw Error(data.error||'Request failed');
  }

  return data;
}

function validSavedTicket(item){
  return !!(
    item&&
    typeof item.id==='string'&&
    /^SUP-[0-9a-f-]{36}$/i.test(item.id)&&
    typeof item.access==='string'&&
    item.access.length>0
  );
}

function normalizeTicket(item){
  return {
    id:item.id,
    access:item.access,
    mode:item.mode==='live'?'live':'ticket',
    subject:typeof item.subject==='string'
      ?item.subject.slice(0,140)
      :'',
    savedAt:typeof item.savedAt==='string'
      ?item.savedAt
      :new Date().toISOString()
  };
}

function readHistory(){
  if(!memberId)return [];
  try{
    const raw=JSON.parse(
      localStorage.getItem(historyKey())||'[]'
    );

    if(!Array.isArray(raw))return [];

    const seen=new Set();
    const items=[];

    for(const item of raw){
      if(!validSavedTicket(item))continue;
      if(seen.has(item.id))continue;

      seen.add(item.id);
      items.push(normalizeTicket(item));

      if(items.length>=20)break;
    }

    return items;
  }catch{
    return [];
  }
}

function saveTicket(){
  if(!memberId)return;
  try{
    if(ticket){
      localStorage.setItem(
        storageKey(),
        JSON.stringify(ticket)
      );
    }else{
      localStorage.removeItem(storageKey());
    }
  }catch{}
}

function saveHistory(item){
  if(!memberId||!validSavedTicket(item))return;

  const saved=normalizeTicket(item);

  const updated=[
    saved,
    ...readHistory().filter(
      old=>old.id!==saved.id
    )
  ].slice(0,20);

  try{
    localStorage.setItem(
      historyKey(),
      JSON.stringify(updated)
    );
  }catch{}

  renderHistory();
}

function renderHistory(){
  const container=$('conversationHistory');
  const count=$('conversationCount');

  if(!container||!count)return;

  const history=readHistory();
  count.hidden=!memberId;

  // Include the current ticket even if it was
  // created before history storage existed.
  if(
    memberId&&validSavedTicket(ticket)&&
    !history.some(item=>item.id===ticket.id)
  ){
    history.unshift(normalizeTicket(ticket));
  }

  count.textContent=String(history.length)+' saved';

  container.replaceChildren();

  if(history.length===0){
    const empty=document.createElement('div');
    empty.className='info-box';

    const title=document.createElement('strong');
    title.textContent=memberId?'No saved conversations yet':'Sign in to view saved conversations';

    const description=document.createElement('p');
    description.textContent=
      memberId?'Your support conversations will appear here after you create one.':'You can still create a ticket or start live support from this page.';

    empty.append(title,description);
    container.append(empty);
    return;
  }

  for(const item of history){
    const card=document.createElement('div');
    card.className='history-item';

    const details=document.createElement('div');
    details.className='history-details';

    const title=document.createElement('strong');

    title.textContent=item.subject|| (item.mode==='live'?'Live support':'Support ticket');

    const reference=document.createElement('small');
    reference.textContent=item.mode==='live'?'Live support conversation':'Support ticket';

    const date=document.createElement('small');

    const parsed=new Date(item.savedAt);

    date.textContent=Number.isNaN(parsed.getTime())
      ?'Saved'
      :parsed.toLocaleDateString('en-PH',{month:'short',day:'numeric'});

    details.append(title,reference,date);

    const button=document.createElement('button');
    button.type='button';
    button.className='history-open';

    const isCurrent=ticket?.id===item.id;

    button.textContent='Open';button.setAttribute('aria-label','Open '+title.textContent);card.classList.toggle('current',isCurrent);

    button.addEventListener('click',()=>{
      if(isCurrent){show();refreshAll();return}openSavedConversation(item);
    });

    card.append(details,button);
    container.append(card);
  }
}

function setMode(next){
  mode=next==='live'?'live':'ticket';

  const live=mode==='live';

  $('chooseLive').classList.toggle(
    'active',
    live
  );

  $('chooseTicket').classList.toggle(
    'active',
    !live
  );

  $('chooseLive').setAttribute(
    'aria-pressed',
    String(live)
  );

  $('chooseTicket').setAttribute(
    'aria-pressed',
    String(!live)
  );

  $('startTitle').textContent=live
    ?'Chat with a Live Agent'
    :'Create a Support Ticket';

  $('startDescription').textContent=live
    ?'Tell us how we can help. Your conversation will join the Live Agent waiting queue.'
    :'Describe your concern and our support team can reply here.';

  $('startModeLabel').textContent=live
    ?'Live Agent'
    :'Ticket Support';

  $('startModeLabel').className=live
    ?'status'
    :'status ended';

  $('startSubmit').textContent=live
    ?'Join Live Agent Queue'
    :'Create Support Ticket';

  $('livePhone').hidden=!live;
  if(currentStep===2)review();

  $('liveFormNotice').classList.toggle(
    'hidden',
    !live
  );
}

function show(){
  const hasTicket=!!ticket;
  document.body.classList.toggle('dd-support-chat',hasTicket);
  const isLive=hasTicket&&ticket.mode==='live';

  $('supportChoices').classList.toggle(
    'hidden',
    hasTicket
  );

  $('start').classList.toggle('hidden',hasTicket);
  $('myConversationsPanel').classList.toggle('hidden',hasTicket);

  $('conversation').classList.toggle(
    'hidden',
    !hasTicket
  );

  $('liveWaitingPanel').classList.toggle(
    'hidden',
    !isLive
  );

  $('conversationMode').textContent=isLive
    ?'Live Agent'
    :'Support Ticket';

  $('conversationMode').className='status ended';
  if(hasTicket)$('send').classList.add('hidden');

  renderHistory();
}

function updateBusyNotice(){
  const waiting=
    ticket?.mode==='live'&&
    ticket.liveState==='waiting';

  const noAgents=
    lastAvailability?.available===false;

  $('agentsBusyNotice').classList.toggle(
    'hidden',
    !(waiting&&noAgents)
  );
}

function renderLiveState(state,message){
  if(!ticket||ticket.mode!=='live')return;

  ticket.liveState=state;
  if(!$('send').classList.contains('hidden'))showTicketStatus('open',[]);

  const badge=$('liveQueueStatus');
  const info=$('liveQueueMessage');

  badge.className='status';

  if(state==='accepted'){
    badge.textContent='Agent Connected';
    badge.classList.add('accepted');

    info.textContent=message||
      'A support agent has accepted your chat.';

    $('waitForAgent').hidden=true;
    $('createTicketInstead').hidden=true;

  }else if(state==='waiting'){
    badge.textContent='Waiting for Agent';

    info.textContent=message||
      'Waiting for an available support agent.';

    $('waitForAgent').hidden=false;
    $('createTicketInstead').hidden=false;

  }else{
    badge.textContent='Chat '+(
      state==='ended'?'Ended':
      state==='cancelled'?'Cancelled':
      'Unavailable'
    );

    badge.classList.add('ended');

    info.textContent=message||
      'This live chat is no longer in the queue.';

    $('waitForAgent').hidden=true;
    $('createTicketInstead').hidden=false;
  }

  updateBusyNotice();
}

async function refreshAvailability(){
  if(checkingAvailability)return;

  checkingAvailability=true;

  try{
    const data=await json(
      '/api/support/availability'
    );

    if(typeof data.available!=='boolean'){
      throw Error('Invalid availability response');
    }

    lastAvailability={
      available:data.available,
      status:data.status
    };

  }catch(error){
    lastAvailability=null;

    console.warn(
      'Availability check failed:',
      error.message
    );
  }finally{
    checkingAvailability=false;
    updateBusyNotice();
  }
}

async function refreshLive(){
  if(
    !ticket||
    ticket.mode!=='live'||
    checkingLive
  )return;

  const active=ticket;
  checkingLive=true;

  try{
    const data=await json(
      '/api/support/live?id='+
      encodeURIComponent(active.id),
      {
        headers:{
          'X-Support-Access':active.access
        }
      }
    );

    if(ticket!==active)return;

    renderLiveState(
      data.state,
      data.message
    );

  }catch(error){
    if(ticket?.id===active.id){
      $('liveQueueMessage').textContent=
        'Unable to check live status: '+
        error.message;
    }
  }finally{
    checkingLive=false;
  }
}

async function refresh(){
  if(!ticket||refreshingTicket===ticket)return;

  const active=ticket;
  refreshingTicket=active;

  try{
    const data=await json(
      '/api/support/conversation?id='+
      encodeURIComponent(active.id),
      {
        headers:{
          'X-Support-Access':active.access
        }
      }
    );

    if(ticket!==active)return;

    $('ticketInfo').textContent='Ticket '+data.ticket.id+' · '+data.ticket.subject;

    if(
      data.ticket.subject&&
      ticket.subject!==data.ticket.subject
    ){
      ticket.subject=data.ticket.subject;
      saveTicket();
      saveHistory(ticket);
    }

    const list=$('messages');
    const messages=data.messages;
    const signature=JSON.stringify(messages.map(message=>[message.id,message.body,message.sender,message.created_at]));
    if(signature!==lastMessages){
      const nearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<70;
      const prefix=list.querySelectorAll('.bubble').length;
      const appendOnly=lastMessages&&JSON.stringify(messages.slice(0,prefix).map(message=>
        [message.id,message.body,message.sender,message.created_at]))===lastMessages;
      const start=appendOnly?prefix:0;
      if(!appendOnly)list.replaceChildren();
      let previousDate=start?messageDate(messages[start-1].created_at).toDateString():null;
      for(const message of messages.slice(start)){
        const date=messageDate(message.created_at);
        const day=date.toDateString();
        if(day!==previousDate&&!Number.isNaN(date.getTime())){
          const divider=document.createElement('p');
          divider.className='support-chat-date';
          divider.textContent=day===new Date().toDateString()?'Today':dateFormat.format(date);
          list.append(divider);
        }
        previousDate=day;
        appendMessage(list,message);
      }
      if(nearBottom||!lastMessages)list.scrollTop=list.scrollHeight;
      lastMessages=signature;
    }
    showTicketStatus(data.ticket.status,messages);

  }catch(error){
    if(ticket?.id===active.id){
      note(error.message);
    }
  }finally{
    if(refreshingTicket===active)refreshingTicket=null;
  }
}

async function refreshAll(){
  if(!ticket)return;

  await Promise.all([
    refresh(),
    ticket.mode==='live'
      ?refreshLive()
      :Promise.resolve()
  ]);
}

function openSavedConversation(item){
  if(!validSavedTicket(item))return;

  if(ticket){
    saveHistory(ticket);
  }

  ticket=normalizeTicket(item);

  lastAvailability=null;

  resetComposer();
  lastMessages='';
  $('messages').replaceChildren();
  $('ticketInfo').textContent='Loading conversation...';

  saveTicket();
  saveHistory(ticket);

  setMode(ticket.mode);
  show();

  if(ticket.mode==='live'){
    renderLiveState(
      'waiting',
      'Checking your Live Agent status...'
    );

    refreshAvailability();
  }

  note('');
  refreshAll();

  $('conversation').scrollIntoView({
    behavior:'smooth',
    block:'start'
  });
}

function startNewConversation(nextMode){
  if(ticket){
    saveHistory(ticket);
  }

  ticket=null;
  lastAvailability=null;

  saveTicket();

  resetComposer();
  form.reset();
  $('initial').setCustomValidity('');
  $('name').setCustomValidity('');
  lastMessages='';
  $('messages').replaceChildren();
  $('ticketInfo').textContent='';
  syncTopic();
  showStep(0,false);

  setMode(nextMode||'ticket');
  show();
  note('');

  window.scrollTo({
    top:0,
    behavior:'smooth'
  });
}

function chooseMode(next){
  if(creating)return;
  if(ticket)startNewConversation(next);
  else{
    setMode(next);
    note('');
  }
}
$('chooseLive').addEventListener('click',()=>chooseMode('live'));
$('chooseTicket').addEventListener('click',()=>chooseMode('ticket'));

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(creating)return;
  if(currentStep!==2){
    nextStep();
    return;
  }
  for(let i=0;i<2;i++){
    showStep(i,false);
    if(!validStep(i))return;
  }
  showStep(2,false);

  creating=true;
  const button=$('startSubmit');
  button.disabled=$('supportBack').disabled=$('chooseLive').disabled=$('chooseTicket').disabled=true;
  feedback('Submitting request…');

  const selectedMode=mode;
  const scope=conversationScope;
  const endpoint=selectedMode==='live'?'/api/support/live':'/api/support/tickets';
  const payload={
    name:$('name').value.trim(),
    email:$('email').value.trim(),
    subject:subject(),
    message:requestMessage()
  };
  if(selectedMode==='live')payload.phone=$('phone').value.trim();

  try{
    const data=await json(endpoint,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
    });
    if(scope!==conversationScope)return;
    ticket={
      id:data.id,access:data.access,mode:selectedMode,subject:payload.subject,savedAt:new Date().toISOString()
    };
    resetComposer();
    lastMessages='';
    $('messages').replaceChildren();
    $('ticketInfo').textContent='Ticket '+ticket.id+' · '+ticket.subject;
    saveTicket();
    saveHistory(ticket);
    show();
    $('chatTitle').focus();
    if(selectedMode==='live')renderLiveState(data.state||'waiting',data.message);
    note(selectedMode==='live'?'Live Agent request created. Keep this page open while waiting.':'Ticket created.');
    await Promise.all([refreshAll(),selectedMode==='live'?refreshAvailability():Promise.resolve()]);
  }catch(error){
    if(scope===conversationScope)feedback(error.message);
  }finally{
    creating=false;
    button.disabled=$('supportBack').disabled=$('chooseLive').disabled=$('chooseTicket').disabled=false;
  }
});

async function sendMessage(){
  const message=compose.value.trim();
  if(!ticket||!message||sending||$('send').classList.contains('hidden'))return;
  const active=ticket;
  sending=true;
  $('sendMessage').disabled=true;
  $('retryMessage').hidden=true;
  $('sendFeedback').textContent='Sending…';
  try{
    await json('/api/support/conversation',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:active.id,access:active.access,message})
    });
    if(ticket!==active)return;
    if(compose.value.trim()===message){
      compose.value='';
      resizeComposer();
    }
    $('sendFeedback').textContent='Sent';
    await refreshAll();
  }catch(error){
    if(ticket!==active)return;
    $('sendFeedback').textContent='Could not send: '+error.message;
    $('retryMessage').hidden=false;
  }finally{
    sending=false;
    $('sendMessage').disabled=!compose.value.trim();
  }
}
$('send').addEventListener('submit',event=>{
  event.preventDefault();
  sendMessage();
});
$('retryMessage').onclick=sendMessage;

$('waitForAgent').addEventListener(
  'click',
  async()=>{
    note('Checking your Live Agent status...');

    await Promise.all([
      refreshLive(),
      refreshAvailability()
    ]);

    note('');
  }
);

$('createTicketInstead').addEventListener(
  'click',
  ()=>{
    const proceed=window.confirm(
      'Create a separate support ticket? '+
      'Your Live Agent conversation will remain open '+
      'and its access will be saved in this browser.'
    );

    if(!proceed)return;

    startNewConversation('ticket');
  }
);

$('newConversation').addEventListener(
  'click',
  ()=>{
    const proceed=window.confirm(
      'Start another conversation? '+
      'Your current conversation access will be saved '+
      'in this browser.'
    );

    if(!proceed)return;

    startNewConversation('ticket');
  }
);

const embedded=new URLSearchParams(location.search).get('widget')==='1';
if(embedded)document.documentElement.classList.add('dd-support-embedded');
function dock(action){try{if(action==='close')sessionStorage.removeItem('ddSupportDock');else sessionStorage.setItem('ddSupportDock','minimized')}catch{}if(embedded){parent.postMessage({type:'dd-support-dock',action},location.origin)}else{showInbox();window.dispatchEvent(new CustomEvent('dd-support-dock',{detail:action}))}}
$('minimizeSupport').onclick=()=>dock('minimize');$('closeSupport').onclick=()=>dock('close');
function showInbox(){
  document.body.classList.remove('dd-support-chat');
  $('myConversationsPanel').classList.remove('hidden');
  $('supportChoices').classList.remove('hidden');
  $('myConversationsPanel').scrollIntoView({block:'start'});
}
$('backToInbox').onclick=showInbox;
function syncViewport(){
  const viewport=window.visualViewport;
  if(!viewport)return;
  document.documentElement.style.setProperty('--support-height',viewport.height+'px');
  document.documentElement.style.setProperty('--support-offset',viewport.offsetTop+'px');
}
window.visualViewport?.addEventListener('resize',syncViewport);
window.visualViewport?.addEventListener('scroll',syncViewport);
syncViewport();
syncTopic();
showStep(0,false);
resetComposer();
function setMember(next){
  if(next===memberId)return;
  memberId=next;
  conversationScope++;
  ticket=null;
  lastMessages='';
  $('messages').replaceChildren();
  $('ticketInfo').textContent='';
  resetComposer();
  form.reset();
  syncTopic();
  showStep(0,false);
  feedback('');
  note('');
  $('chatNotice').textContent='';

  if(memberId){
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey())||'null');
      if(validSavedTicket(saved))ticket=normalizeTicket(saved);
    }catch{}
  }
  setMode(ticket?.mode||'ticket');
  show();
  if(ticket){
    refreshAll();
    if(ticket.mode==='live')refreshAvailability();
  }
}

async function checkMember(){
  const check=++sessionCheck;
  let next=null;
  try{
    const response=await fetch('/api/vip/session',{cache:'no-store',credentials:'same-origin'});
    if(response.ok){
      const session=await response.json();
      if(session.vip_linked===true&&typeof session.customer?.id==='string')next=session.customer.id;
    }
  }catch{}
  if(check===sessionCheck)setMember(next);
}

window.addEventListener('storage',event=>{
  if(event.key!==sessionChangeKey)return;
  setMember(null);
  checkMember();
});
window.addEventListener('pageshow',event=>{if(event.persisted)checkMember()});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible')checkMember();
});
setMode('ticket');
show();
checkMember();

// Refresh messages and queue every 5 seconds.
setInterval(()=>{
  if(
    ticket&&
    document.visibilityState==='visible'
  ){
    refreshAll();
  }
},5000);

// Refresh agent availability every 15 seconds.
setInterval(()=>{
  if(
    ticket?.mode==='live'&&
    document.visibilityState==='visible'
  ){
    refreshAvailability();
  }
},15000);

document.addEventListener(
  'visibilitychange',
  ()=>{
    if(document.visibilityState!=='visible'){
      return;
    }

    if(ticket){
      refreshAll();

      if(ticket.mode==='live'){
        refreshAvailability();
      }
    }
  }
);

// A recovery link opens a fresh, unsent ticket draft; existing conversations stay in history.
(function prefillPinRecovery(){
 const params=new URLSearchParams(location.search);if(params.get('intent')!=='pin-recovery')return;
 startNewConversation('ticket');
 const reference=params.get('recovery_ref')||'';
 const validReference=/^[0-9a-f-]{36}$/i.test(reference)?reference:'';
 form.querySelector('[value="other"]').checked=true;
 syncTopic();
 $('subject').value='Website Concern';
 showStep(1,false);
 $('initial').value='PIN RECOVERY REQUEST\n\nHello Done Deal Customer Support, I forgot my 6-digit customer PIN and would like assistance with a staff-approved reset.\n\n'+(validReference?'Recovery request reference: '+validReference+'\n\n':'A recovery reference is not available yet. Please help me check whether this browser has a registered recovery backup.\n\n')+'Please verify my identity through my previously registered contact details before approving recovery. I understand I should not share my PIN or password in this ticket.';
 const banner=document.createElement('div');banner.className='panel';banner.setAttribute('role','status');const title=document.createElement('strong');title.textContent='PIN recovery message prepared';const text=document.createElement('p');text.textContent='Review the message, enter your contact email, and continue to Review before sending. Your PIN has not been reset.';const back=document.createElement('a');back.href='/pin-recovery.html';back.textContent='View recovery request';banner.append(title,text,back);$('start').before(banner);
 note('Your PIN recovery ticket is ready to review. Nothing has been sent yet.');
 $('start').scrollIntoView({behavior:'smooth',block:'start'});
})();

(function prefillVipEmailChange(){
 if(new URLSearchParams(location.search).get('intent')!=='vip-email-change')return;
 startNewConversation('ticket');
 form.querySelector('[value="General Inquiry"]').checked=true;
 syncTopic();
 $('initial').value='I would like help changing the email address I use to sign in to my DONEDEAL VIP membership.';
 showStep(1,false);
 note('Customer Support will verify your identity before an admin changes your VIP login email.');
})();

})();
