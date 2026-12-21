"""Integração FSJ para a cópia verificada de 20/12/2026."""
from pathlib import Path
import hashlib, os, secrets, sys, tempfile, re

MANIFEST = 'e6ffd2dc8ecbce4b0a14a2f3761c75364166801644d799860ff8473618acfdab'
BACKUP = Path.home() / 'backup-integracao-chamadas-20261220-220545'
ACTIONS = ('directory','list','create','join','poll','signal','leave','end','ringing','decline')

SERVER = '''
# Canal interno exclusivo do espectador. Não cria sessão no Reserva.
def viewer_calls(handler):
 if handler.client_address[0] != '127.0.0.1':
  return handler.reply(403)
 packet = handler.body()
 raw = packet['payload'].encode()
 key = (DATA / 'chamadas-web.key').read_bytes()
 if len(key)!=32 or not hmac.compare_digest(hmac.digest(key,raw,'sha256').hex(),packet['signature']):
  return handler.reply(403)
 msg=json.loads(raw)
 if abs(time.time()-msg['time'])>10 or msg['action'] not in ACTIONS_WEB:
  return handler.reply(403)
 uid='p:'+msg['person']
 user=authorized_call_account(uid)
 _,meta=mirror_snapshot()
 if not user or user['role']!='viewer' or meta['error'] or not meta['synced_at'] or time.time()-meta['synced_at']>300:
  return handler.reply(403,{'error':'Chamadas indisponíveis para esta sessão.'})
 action=msg['action']
 if action=='directory':
  snap,_=mirror_snapshot()
  people=[{'person_id':p['id'],'name':p.get('identificacao') or p.get('nome') or p['id'],
           'active':True,'videos_chamadas':True} for p in snap.get('people',[])
          if 'p:'+p['id']!=uid and p.get('ativo') is True and p.get('videos_chamadas') is True
          and authorized_call_account('p:'+p['id'])]
  with db() as c:
   for row in c.execute("SELECT id,display_name FROM users WHERE role='owner' AND status='active'"):
    people.append({'account':row['id'],'name':row['display_name'] or 'Proprietário',
                   'active':True,'videos_chamadas':True})
  return handler.reply(obj={'self_id':uid,'name':user['display_name'],'directory':sorted(people,key=lambda p:p['name'].casefold())})
 if action=='list':
  return handler.reply(obj={**CALLS.list(user),'self_id':uid})
 try:
  return handler.reply(obj=CALLS.post(user,action,msg['data']))
 except CallError as exc:
  return handler.reply(exc.status,{'error':str(exc)})

'''
PROXY = '''
    def viewer_calls(self, action, data):
        if action not in ACTIONS_WEB:
            return self.reply(403, {'error':'Operação não autorizada.'})
        with database(self.server.root) as conn:
            account = self.session_user(conn)
            with self.server.lock:
                current = self.server.sessions.get(self.session_key())
            if account is None or not current or current[1] <= time.monotonic():
                return self.reply(403, {'error':'Sessão expirada.'})
            person = current[2]
            if person is None:
                person = conn.execute('SELECT pessoa_id FROM mirror_links WHERE user_id=?',(account,)).fetchone()[0]
        if action != 'directory' and self.headers.get('X-FSJ-Person') != 'p:'+person:
            return self.reply(403, {'error':'Sessão alterada.'})
        raw = json.dumps(dict(person=person, action=action, data=data, time=time.time()))
        key = (self.server.root / 'dados' / 'chamadas-web.key').read_bytes()
        packet = json.dumps(dict(payload=raw, signature=hmac.digest(key,raw.encode(),'sha256').hex()))
        try:
            with closing(self.backend()) as backend:
                backend.request('POST','/internal/viewer-calls',packet,
                                {'Content-Type':'application/json','X-FSJ-Request':'1'})
                with closing(backend.getresponse()) as response:
                    return self.reply(response.status, json.loads(response.read()))
        except (OSError, http.client.HTTPException, ValueError):
            return self.reply(503, {'error':'Serviço de chamadas indisponível.'})

'''
MOBILE = """
// A biblioteca usa paginação também no desktop. A posição segue o modo celular.
function positionViewerCalls() {
  const panel = get('content');
  const target = fsjMobileDevice || fsjMobileLibrary.matches ? fsjLibrary : get('logout');
  if (panel.nextElementSibling !== target) target.before(panel);
}
positionViewerCalls();
fsjMobileLibrary.addEventListener('change', positionViewerCalls);
"""

# A página de chamada mantém os elementos de mídia e a sessão na mesma aba.
CALL_SCREEN = """
const tvPage=$('tv').closest('main');
const livePage=document.createElement('main');
livePage.id='fsjCallPage';
livePage.hidden=true;
livePage.setAttribute('aria-labelledby','callTitleLive');
tvPage.after(livePage);
const originalTitle=document.title;
const anchor=document.createComment('posição dos controles de chamada');
$('callLive').before(anchor);
livePage.append($('callLive'));
let oldScroll=0;
function restoreTV(){
 if(livePage.hidden)return;
 livePage.hidden=true;
 anchor.after($('callStatus'));
 tvPage.hidden=false;
 document.title=originalTitle;
 if(history.state?.fsjLive)history.back();
 window.scrollTo(0,oldScroll);
}
document.addEventListener('fsj:call-joined',()=>{
 if(!$('screen').hidden)home();
 oldScroll=window.scrollY;
 livePage.append($('callStatus'));
 tvPage.hidden=true;
 livePage.hidden=false;
 document.title=room.mode==='audio'?'Chamada de voz — FSJ':'Videochamada — FSJ';
 try{history.pushState({fsjLive:true},'', '#chamada');}catch{}
 $('callTitleLive').tabIndex=-1;
 $('callTitleLive').focus();
 window.scrollTo(0,0);
});
window.addEventListener('popstate',()=>{
 if(!livePage.hidden&&!history.state?.fsjLive)leave();
 else if(history.state?.fsjLive&&!room)history.back();
});
window.addEventListener('pageshow',()=>{
 if(!room&&history.state?.fsjLive)history.back();
});
"""

RING = """
const tones=new Set();
const soundButton=document.createElement('button');
soundButton.id='fsjEnableCallSound';
soundButton.type='button';
soundButton.hidden=true;
soundButton.textContent='Ativar toque de chamadas';
$('poster').after(soundButton);
function stopTones(){
 for(const tone of tones){try{tone.stop();tone.disconnect();}catch{}}
 tones.clear();
}
function soundStatus(){
 const ready=incomingAudio?.state==='running';
 soundButton.hidden=!user||ready;
 if(incomingDialog?.open){
  const hint=$('fsjRingHint');
  hint.hidden=ready;
 }
}
function incomingUnlock(){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!incomingAudio&&Audio){
   incomingAudio=new Audio();
   incomingAudio.onstatechange=()=>{
    soundStatus();
    if(incomingId&&!tones.size&&Date.now()<incomingDeadline)incomingBeep();
   };
  }
  if(incomingAudio?.state!=='running')incomingAudio?.resume().catch(soundStatus);
 }catch{}
 soundStatus();
}
function incomingBeep(){
 if(incomingAudio?.state!=='running'||tones.size)return;
 const now=incomingAudio.currentTime;
 for(const delay of [0,.5]){
  for(const frequency of [660,880]){
   const tone=incomingAudio.createOscillator(), gain=incomingAudio.createGain();
   tone.frequency.value=frequency;
   gain.gain.setValueAtTime(0,now+delay);
   gain.gain.linearRampToValueAtTime(.17,now+delay+.025);
   gain.gain.linearRampToValueAtTime(.17,now+delay+.27);
   gain.gain.linearRampToValueAtTime(0,now+delay+.33);
   tone.connect(gain);gain.connect(incomingAudio.destination);
   tones.add(tone);
   tone.onended=()=>{tones.delete(tone);tone.disconnect();gain.disconnect();};
   tone.start(now+delay);tone.stop(now+delay+.35);
  }
 }
}
function incomingTone(){
 if(!incomingId||Date.now()>incomingDeadline){clearInterval(incomingTimer);return;}
 try{navigator.vibrate?.([300,150,300]);}catch{}
 incomingUnlock();
 incomingBeep();
}
soundButton.onclick=()=>{
 incomingUnlock();
 incomingAudio?.resume().then(()=>{if(user&&!room&&!joining)incomingBeep();}).catch(soundStatus);
};
function enableOnGesture(event){
 if(user&&!room&&!joining&&event.target!==soundButton&&incomingAudio?.state!=='running')incomingUnlock();
}
for(const type of ['click','touchend','keydown'])document.addEventListener(type,enableOnGesture,{passive:true});
document.addEventListener('fsj:session',()=>queueMicrotask(()=>{if(user)incomingUnlock();}));
document.addEventListener('visibilitychange',()=>{if(user&&!document.hidden&&!room)incomingUnlock();});
document.addEventListener('fsj:logout',()=>{soundButton.hidden=true;stopTones();});
"""

def call_screen(js):
    start=js.index("document.addEventListener('fsj:call-joined'")
    js=js[:start]+CALL_SCREEN+js[js.index("window.addEventListener('pageshow'",start):]
    js=js[:js.index('// FSJ_LOCAL_CALLS_V2')]+RING+js[js.index('function incomingUpdate('):]
    js=js.replace('function incomingStop(){','function incomingStop(){stopTones();')
    js=js.replace("try{if(incomingAudio?.state==='running')await incomingAudio.suspend();}catch{}",'')
    js=js.replace("$('callEnd').hidden=user.id!==room.owner;", "$('callEnd').hidden=true;")
    js=js.replace('function cleanupMedia(){','function cleanupMedia(){restoreTV();')
    js=js.replace('incomingDialog.append(title,info,accept,later);',"""
 const hint=document.createElement('p');
 hint.id='fsjRingHint';
 hint.textContent='O navegador pausou o som. Toque nesta mensagem para ativar o toque.';
 incomingDialog.append(title,info,hint,accept,later);""")
    return js

def group_calls(src):
    # Somente CallHub. As salas de exibição de vídeos continuam independentes.
    start=src.index(' def _prune(self):')
    end=src.index(' def _room(',start)
    src=src[:start]+"""
 def _depart(self,room,uid):
  present=room['peers'].pop(uid,None)
  if uid in room['invited']:room['invited'].remove(uid)
  if not present and uid!=room['owner']:return
  if len(room['peers'])<2:
   self.rooms.pop(room['id'],None)
  elif uid==room['owner']:
   # Referência para sinalização somente. Não transfere o perfil do usuário.
   room['owner']=next(iter(room['peers']))
   room['recording']=False
   room['started']=True
   room['continued']=True

 def _prune(self):
  now=time.time()
  for ident,room in list(self.rooms.items()):
   if room['expires']<now:
    self.rooms.pop(ident,None)
    continue
   for uid,peer in list(room['peers'].items()):
    if peer['seen']<now-45 or not self.account(uid):self._depart(room,uid)
   if ident in self.rooms and not self.account(room['owner']):
    self._depart(room,room['owner'])
"""+src[end:]
    start=src.index(' def revoke(self,uid):')
    end=src.index(' def post(',start)
    src=src[:start]+""" def revoke(self,uid):
  with self.lock:
   for room in list(self.rooms.values()):
    if uid in room['invited']:self._depart(room,uid)
"""+src[end:]
    src=src.replace("    room['peers'].pop(user['id'],None)\n    if user['id']==room['owner']:self.rooms.pop(room['id'],None)",
                    "    self._depart(room,user['id'])",1)
    src=src.replace("    self.rooms.pop(room['id'],None);return {'ok':True}",
                    """    if user['role']=='owner' and not room.get('continued'):
     self.rooms.pop(room['id'],None)
    else:
     self._depart(room,user['id'])
    return {'ok':True}""",1)
    src=src.replace("if user['role']!='owner' or user['id']!=room['owner']", "if room.get('continued') or user['role']!='owner' or user['id']!=room['owner']",1)
    return src

WAV = """
def call_chime():
    import io, math, struct, wave
    stream = io.BytesIO()
    rate = 16000
    with wave.open(stream,'wb') as audio:
        audio.setparams((1,2,rate,0,'NONE','not compressed'))
        samples = bytearray()
        for i in range(rate):
            t = i / rate
            phase = t % 0.5
            envelope = max(0,min(1,phase/.015,(.37-phase)/.04))
            note = 740 if t < .5 else 988
            sample = sum(math.sin(2*math.pi*f*t) for f in (note, note*1.25))
            samples.extend(struct.pack('<h',int(12500*envelope*sample)))
        audio.writeframes(samples)
    return stream.getvalue()

CALL_CHIME = call_chime()
"""

MEDIA = """
const bell=new Audio();
bell.id='fsjCallBell';
bell.preload='auto';
bell.hidden=true;
const report=document.createElement('span');
report.id='fsjSoundReport';
report.setAttribute('role','status');
soundButton.after(report,bell);
let playback=0;
function soundStatus(){
 soundButton.hidden=report.hidden=!user;
 soundButton.textContent='Ativar e testar toque';
 if(user&&!bell.getAttribute('src'))bell.src='/espectador/chamada.wav';
}
function explainSound(text){
 if(incomingDialog?.open){
  const hint=$('fsjRingHint');
  hint.hidden=false;
  hint.textContent=text;
 }else report.textContent=text;
}
function playBell(test=false){
 const attempt=++playback;
 const valid=()=>attempt===playback&&user&&!room&&!joining&&(test||incomingId);
 bell.volume=1;
 bell.muted=false;
 bell.currentTime=0;
 let timer;
 function fallback(){
  if(!valid())return;
  ++playback;
  bell.pause();
  if(incomingAudio?.state==='running'){
   incomingBeep();
   explainSound('Toque alternativo iniciado. Confira o volume de mídia.');
  }else explainSound('Som bloqueado. Toque em Ativar e testar toque.');
 }
 try{
  timer=setTimeout(fallback,1600);
  bell.play().then(()=>{
   clearTimeout(timer);
   if(valid())explainSound(test?'Teste iniciado. Ouviu os dois sinais?':'Toque iniciado. Confira o volume de mídia.');
  },()=>{clearTimeout(timer);fallback();});
 }catch{clearTimeout(timer);fallback();}
}
function testBell(){
 if(!user||room||joining)return;
 stopTones();
 incomingUnlock();
 playBell(true);
}
"""

def media_ring(js):
    begin=js.index('function soundStatus(){')
    end=js.index('function incomingUnlock()',begin)
    js=js[:begin]+MEDIA+js[end:]
    js=js.replace("function stopTones(){","function stopTones(){\n ++playback;bell.pause();")
    js=js.replace("    if(incomingId&&!tones.size&&Date.now()<incomingDeadline)incomingBeep();","")
    begin=js.index(' incomingBeep();\n}',js.index('function incomingTone(){'))
    end=js.index('function enableOnGesture',begin)
    js=js[:begin]+" playBell();\n}\nsoundButton.onclick=testBell;\n"+js[end:]
    js=js.replace("incomingDialog.append(title,info,hint,accept,later);","""
 const test=document.createElement('button');
 test.type='button';
 test.id='fsjTestIncoming';
 test.textContent='Ativar e testar toque';
 test.onclick=testBell;
 incomingDialog.append(title,info,hint,accept,later,test);""")
    js=js.replace("hint.textContent='O navegador pausou o som. Toque nesta mensagem para ativar o toque.';", "hint.setAttribute('role','status');")
    js=js.replace('if(!call){incomingStop();return;}', 'if(!call){if(incomingId)incomingStop();return;}')
    js=js.replace('incomingDialog.showModal();', "$('fsjRingHint').textContent='';incomingDialog.showModal();")
    js=js.replace("soundButton.hidden=true;stopTones();","soundButton.hidden=report.hidden=true;report.textContent='';stopTones();")
    return js

PREPARE = """
const setupPage=document.createElement('main');
setupPage.id='fsjCallSetup';
setupPage.hidden=true;
setupPage.setAttribute('aria-label','Chamadas de vídeo e voz');
tvPage.after(setupPage);
const panel=$('content');
const trigger=panel.querySelector('summary');
const triggerLabel=trigger.textContent;
const heading=$('callPanel').querySelector('h1');
heading.textContent=triggerLabel;
heading.tabIndex=-1;
function showSetup(){
 if(!user||panel.hidden||room||!setupPage.hidden)return;
 if(!$('screen').hidden)home();
 oldScroll=window.scrollY;
 tvPage.hidden=true;
 setupPage.append(panel);
 trigger.textContent='Voltar à TV FSJ';
 panel.open=true;
 setupPage.hidden=false;
 document.title=triggerLabel+' — FSJ';
 heading.focus();
 window.scrollTo(0,0);
}
function hideSetup(){
 if(setupPage.hidden)return;
 setupPage.hidden=true;
 panel.open=false;
 trigger.textContent=triggerLabel;
 positionViewerCalls();
 tvPage.hidden=false;
 document.title=originalTitle;
 trigger.focus({preventScroll:true});
 window.scrollTo(0,oldScroll);
}
trigger.addEventListener('click',event=>{
 event.preventDefault();
 if(!setupPage.hidden){
  if(history.state?.fsjSetup)history.back();
  else hideSetup();
 }else if(user&&!panel.hidden&&!room){
  history.pushState({fsjSetup:true},'', '#chamadas');
  showSetup();
 }
});
window.addEventListener('popstate',()=>{
 if(history.state?.fsjSetup)showSetup();
 else hideSetup();
});
document.addEventListener('fsj:logout',()=>{
 hideSetup();
 if(history.state?.fsjSetup)history.back();
});
"""

def setup_screen(js):
    js=js.replace('let oldScroll=0;', 'let oldScroll=0;'+PREPARE)
    js=js.replace(" oldScroll=window.scrollY;\n livePage.append", """ const preparing=!setupPage.hidden;
 if(preparing)hideSetup();
 else oldScroll=window.scrollY;
 livePage.append""")
    return js.replace("history.pushState({fsjLive:true},'', '#chamada');",
                      "history[history.state?.fsjSetup?'replaceState':'pushState']({fsjLive:true},'', '#chamada');")

AUTO_BELL = """
const bell=new Audio();
bell.id='fsjCallBell';
bell.preload='auto';
bell.hidden=true;
document.body.append(bell);
let playback=0;
function soundStatus(){
 if(user&&!bell.getAttribute('src'))bell.src='/espectador/chamada.wav';
}
function playBell(){
 const attempt=++playback;
 const valid=()=>attempt===playback&&user&&incomingId&&!room&&!joining;
 const hint=$('fsjRingHint');
 hint.hidden=true;
 let timer;
 function fallback(){
  if(!valid())return;
  ++playback;
  bell.pause();
  if(incomingAudio?.state==='running'){
   incomingBeep();
  }else{
   hint.textContent='Som pausado pelo navegador. Toque aqui para liberar o áudio.';
   hint.hidden=false;
  }
 }
 try{
  bell.currentTime=0;
  timer=setTimeout(fallback,1600);
  bell.play().then(()=>clearTimeout(timer),()=>{clearTimeout(timer);fallback();});
 }catch{clearTimeout(timer);fallback();}
}
"""

def automatic_ring(js):
    start=js.index("const soundButton=document.createElement")
    end=js.index("function incomingUnlock()",start)
    js=js[:start]+js[js.index("function stopTones()",start):js.index("const bell=new Audio()",start)]+AUTO_BELL+js[end:]
    js=js.replace("soundButton.onclick=testBell;",'').replace("event.target!==soundButton&&",'')
    js=js.replace("soundButton.hidden=report.hidden=true;report.textContent='';",'')
    start=js.index(" const test=document.createElement('button');",js.index("hint.id='fsjRingHint'"))
    end=js.index('incomingDialog.append(title,info,hint,accept,later,test);',start)
    return js[:start]+"""
 hint.hidden=true;
 hint.onclick=()=>{
  if(!incomingId||Date.now()>incomingDeadline)return;
  incomingUnlock();
  playBell();
 };
 incomingDialog.append(title,info,hint,accept,later);
"""+js[end+len('incomingDialog.append(title,info,hint,accept,later,test);'):]

PICKER = """
let invited=[];
function renderGuests(roster,chosen){
 const host=$('callParticipants');
 const available=roster.filter(p=>!p.disabled);
 invited=available.filter(p=>chosen.has(p.uid)).slice(0,3).map(p=>p.id);
 const picker=document.createElement('select');
 picker.id='fsjInviteList';
 picker.setAttribute('aria-label','Adicionar participante');
 picker.add(new Option(invited.length===3?'Três convidados selecionados':'Selecione um participante',''));
 for(const person of available){
  if(!invited.includes(person.id))picker.add(new Option(person.name,person.id));
 }
 picker.disabled=invited.length===3||picker.length===1;
 function update(ids){
  renderGuests(roster,new Set(ids));
  saveDraft();
  if(!$('fsjInviteList').disabled)$('fsjInviteList').focus();
 }
 picker.onchange=()=>{if(picker.value)update([...invited,picker.value]);};
 const selected=document.createElement('div');
 selected.id='fsjSelectedGuests';
 selected.setAttribute('aria-live','polite');
 for(const id of invited){
  const name=available.find(p=>p.id===id).name;
  const remove=document.createElement('button');
  remove.type='button';
  remove.textContent=name+' ×';
  remove.setAttribute('aria-label','Remover '+name);
  remove.onclick=()=>update(invited.filter(value=>value!==id));
  selected.append(remove);
 }
 host.replaceChildren(picker,selected);
}
"""

def invitation_list(js):
    start=js.index("$('callParticipants').addEventListener('change'")
    js=js[:start]+PICKER+js[js.index("$('callSaveDraft').onclick",start):]
    selector="[...document.querySelectorAll('[name=callParticipant]:checked')]"
    js=js.replace(selector+'.map(x=>x.value)','invited.slice()')
    js=js.replace(selector+'.map(x=>x.dataset.uid||x.value)','invited.slice()')
    js=js.replace("participantOwner='';$('callParticipants').replaceChildren()", "participantOwner='';invited=[];$('callParticipants').replaceChildren()")
    start=js.index("   $('callParticipants').replaceChildren(...roster")
    return js[:start]+"   renderGuests(roster,chosen);"+js[js.index('\n',start):]

PHONE_GRID = """
body:has(#fsjIncomingTitle) dialog[open]:has(#fsjIncomingTitle)::backdrop { background:#f2f8f4 }
body:has(dialog[open] #fsjIncomingTitle) > main { visibility:hidden }

#callInviteActions fieldset { min-width:0 }
#fsjSelectedGuests button { max-width:96%; overflow-wrap:anywhere }
#content #fsjAlerts { vertical-align:middle; width:20px; height:20px }
@media (max-width:850px), (pointer:coarse) and (hover:none) {
 #fsjCallPage { padding:12px; overflow-wrap:anywhere }
 #fsjCallPage #callGrid, #fsjCallPage .call-controls {
   display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px;
 }
 #fsjCallPage #callGrid figure { min-width:0; text-align:center; }
 #fsjCallPage #callGrid video {
   display:block; aspect-ratio:3/4; max-height:45dvh; object-fit:contain; border-radius:10px;
 }
 #fsjCallPage #callGrid .voice-peer video { display:none }
 #fsjCallPage figcaption { padding:5px 0; font-size:.9rem; font-weight:600 }
 #fsjCallPage .call-controls, #fsjCallPage #callPlayAudio { margin-top:10px }
 #fsjCallPage button {
   min-width:0; min-height:48px; width:100%; padding:9px 5px;
   background:#00552f; border:1px solid #00552f; color:white; font-weight:700;
 }
 #fsjCallPage #callLeave, #fsjCallPage #callMic:has(+ #callCamera[hidden]) { grid-column:1/-1 }
}
"""

VAPID = r"""
import subprocess
def vapid_command(*args, data=b''):
 try:
  return subprocess.run(['/usr/bin/openssl',*args],input=data,stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,check=True,timeout=8).stdout
 except subprocess.SubprocessError as exc:
  raise OSError('OpenSSL indisponível para Web Push') from exc

def vapid_generate():
 return vapid_command('genpkey','-algorithm','EC','-pkeyopt','ec_paramgen_curve:prime256v1')

def vapid_public(key):
 der=vapid_command('pkey','-in',str(key),'-pubout','-outform','DER')
 # SubjectPublicKeyInfo P-256 com ponto não comprimido.
 if len(der)!=91 or not der.startswith(bytes.fromhex('3059301306072a8648ce3d020106082a8648ce3d03010703420004')):
  raise ValueError('Chave VAPID incompatível')
 return der[-65:]

def vapid_sign(key,message):
 # OpenSSL produz DER. ES256 no JWT usa dois inteiros de 32 bytes.
 der=vapid_command('dgst','-sha256','-sign',str(key),data=message)
 if not 8<=len(der)<=72 or der[:2]!=bytes([48,len(der)-2]):raise ValueError()
 pos=2
 output=bytearray()
 for _ in range(2):
  if pos+2>len(der) or der[pos]!=2:raise ValueError()
  size=der[pos+1]
  pos+=2
  if not 1<=size<=33 or pos+size>len(der):raise ValueError()
  value=int.from_bytes(der[pos:pos+size],'big',signed=True)
  if not 0<value<2**256:raise ValueError()
  output.extend(value.to_bytes(32,'big'))
  pos+=size
 if pos!=len(der):raise ValueError()
 return bytes(output)
"""

def check_vapid():
    helpers={}
    exec(VAPID,helpers)
    try:
        with tempfile.TemporaryDirectory() as scratch:
            key=Path(scratch)/'test.pem'
            atomic(key,helpers['vapid_generate'](),0o600)
            helpers['vapid_public'](key)
            helpers['vapid_sign'](key,b'FSJ')
    except (OSError,ValueError):
        raise SystemExit('Falha no teste local do OpenSSL. Nenhum arquivo do FSJ alterado.')
    print('OpenSSL verificado para notificações.')

PUSH_BACKEND = VAPID + r"""
# Web Push sem dados pessoais no corpo. Somente Chrome/FCM.
import base64, http.client
from contextlib import closing
PUSH_LOCK=threading.Lock()
def b64url(data):
 return base64.urlsafe_b64encode(data).rstrip(b'=').decode()
def push_key():
 path=DATA/'chamadas-vapid.pem'
 with PUSH_LOCK:
  if not path.exists():
   key=vapid_generate()
   with os.fdopen(os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as f:
    f.write(key)
  if path.is_symlink() or path.stat().st_mode & 0o077:raise ValueError()
  return path,b64url(vapid_public(path))
def push_store():
 path=DATA/'chamadas-push.sqlite'
 if not path.exists():
  os.close(os.open(path,os.O_CREAT|os.O_WRONLY,0o600))
 conn=sqlite3.connect(path,timeout=3)
 conn.execute('CREATE TABLE IF NOT EXISTS subscriptions(endpoint TEXT PRIMARY KEY,uid TEXT,expires INTEGER)')
 return conn
def valid_endpoint(endpoint):
 return isinstance(endpoint,str) and re.fullmatch(r'https://fcm\.googleapis\.com/(?:fcm/send|wp/[A-Za-z0-9_-]+)/[A-Za-z0-9:_-]{20,2048}',endpoint)
def push_settings(handler,uid,data):
 try:
  op=data.get('op')
  if op=='key':return handler.reply(obj={'key':push_key()[1]})
  endpoint=data.get('endpoint')
  if op not in ('on','off','status') or not valid_endpoint(endpoint):return handler.reply(400)
  with closing(push_store()) as conn,conn:
   conn.execute('DELETE FROM subscriptions WHERE expires<=?',(time.time(),))
   if op=='on':
    push_key()
    conn.execute('INSERT OR REPLACE INTO subscriptions VALUES(?,?,?)',(endpoint,uid,int(time.time())+2592000))
   elif op=='off':
    conn.execute('DELETE FROM subscriptions WHERE uid=? AND endpoint=?',(uid,endpoint))
   active=bool(conn.execute('SELECT 1 FROM subscriptions WHERE uid=? AND endpoint=?',(uid,endpoint)).fetchone())
  return handler.reply(obj={'active':active})
 except (ImportError,OSError,ValueError,sqlite3.Error):
  return handler.reply(503,{'error':'Notificações indisponíveis no servidor.'})

def send_chrome(endpoint):
 if not valid_endpoint(endpoint):return 400
 key,public=push_key()
 claims={'aud':'https://fcm.googleapis.com','exp':int(time.time())+3600,'sub':'https://github.com/urbanopos/Assistente.FSJ'}
 token=b64url(b'{"typ":"JWT","alg":"ES256"}')+'.'+b64url(json.dumps(claims).encode())
 token+='.'+b64url(vapid_sign(key,token.encode()))
 with closing(http.client.HTTPSConnection('fcm.googleapis.com',timeout=6)) as client:
  client.request('POST',urlparse(endpoint).path,b'',{'TTL':'20','Urgency':'high','Authorization':'vapid t='+token+', k='+public})
  with closing(client.getresponse()) as response:return response.status

def notify_calls(hub,ident):
 try:
  if not (DATA/'chamadas-push.sqlite').exists():return
  with hub.lock:
   room=hub.rooms.get(ident)
   if not room:return
   targets=set(room['invited'])-set(room['peers'])
  with closing(push_store()) as conn:
   for uid in targets:
    rows=conn.execute('SELECT endpoint FROM subscriptions WHERE uid=? AND expires>?',(uid,time.time())).fetchall()
    for endpoint, in rows:
     with hub.lock:
      room=hub.rooms.get(ident)
      if not room or uid not in room['invited'] or uid in room['peers'] or uid in room.get('notified',{}):break
     _,meta=mirror_snapshot()
     if meta['error'] or not meta['synced_at'] or time.time()-meta['synced_at']>300 or not authorized_call_account(uid):continue
     try:
      result=send_chrome(endpoint)
      if result in (404,410):
       with conn:conn.execute('DELETE FROM subscriptions WHERE endpoint=? AND uid=?',(endpoint,uid))
      elif result not in (200,201,202):print('FSJ Web Push HTTP',result,flush=True)
     except Exception:print('FSJ Web Push indisponível',flush=True)
 except Exception:print('FSJ Web Push sem acesso às inscrições',flush=True)

class WebCallHub(CallHub):
 def post(self,user,action,data):
  result=super().post(user,action,data)
  if action=='join' and result['call']['owner']==user['id']:
   timer=threading.Timer(3,notify_calls,args=(self,result['call']['id']))
   timer.daemon=True
   timer.start()
  return result
"""

PUSH_WORKER = """
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('Chamada FSJ',{
 body:'Abra para conferir o convite.',tag:'fsj-call',renotify:true,silent:false,vibrate:[300,150,300]
})));
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil((async()=>{
  const tabs=await clients.matchAll({type:'window',includeUncontrolled:true});
  const tab=tabs.find(t=>new URL(t.url).pathname==='/espectador');
  if(tab)return tab.focus();
  return clients.openWindow('/espectador#chamadas');
 })());
});
"""

PUSH_CLIENT = """
function configureAlerts(){
 if(!('serviceWorker' in navigator)||!window.PushManager||!window.Notification||$('fsjAlerts'))return;
 const label=document.createElement('label'),box=document.createElement('input');
 const info=document.createElement('p');
 info.setAttribute('role','status');
 box.id='fsjAlerts';box.type='checkbox';
 label.append(box,' Avisar neste aparelho com a TV fechada (30 dias)');
 $('callPanel').append(label,info);
 const explain='O Android controla o som. O aviso não mantém sua sessão aberta.';
 info.textContent=explain;
 let reg;
 box.disabled=true;
 (async()=>{
  reg=await navigator.serviceWorker.register('/espectador/alertas.js',{scope:'/espectador/'});
  const sub=await reg.pushManager.getSubscription();
  if(sub){
   const result=await api('push',{op:'status',endpoint:sub.endpoint});
   box.checked=result.active;
   if(!result.active)await sub.unsubscribe();
  }
  box.disabled=false;
 })().catch(()=>{info.textContent='Avisos em segundo plano indisponíveis neste navegador.';});
 box.onchange=async()=>{
  const enable=box.checked;
  box.disabled=true;
  try{
   if(enable&&await Notification.requestPermission()!=='granted')throw Error('Permita notificações do site no Chrome.');
   let sub=await reg.pushManager.getSubscription();
   if(enable&&!sub){
    const {key}=await api('push',{op:'key'});
    const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
    sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   }
   if(sub){
    const state=await api('push',{op:enable?'on':'off',endpoint:sub.endpoint});
    if(state.active!==enable)throw Error('Inscrição indisponível.');
    if(!enable)await sub.unsubscribe();
   }
   info.textContent=enable?'Avisos ativados. '+explain:'Avisos desativados.';
  }catch(e){box.checked=!enable;info.textContent='Não foi possível alterar os avisos. '+e.message;}
  finally{box.disabled=false;}
 };
}
async function disableAlerts(){
 try{
  const reg=await navigator.serviceWorker?.getRegistration('/espectador/');
  const sub=await reg?.pushManager.getSubscription();
  if(sub){
   try{await api('push',{op:'off',endpoint:sub.endpoint});}finally{await sub.unsubscribe();}
  }
 }catch{}
}
window.fsjDisableAlerts=disableAlerts;
"""

def separate_views(js):
    # Um único item do histórico para preparação e conversa.
    js=js.replace(" if(history.state?.fsjLive)history.back();", """ if(user&&!panel.hidden){
  if(history.state?.fsjLive)history.replaceState({fsjSetup:true},'', '#chamadas');
  if(history.state?.fsjSetup)showSetup();
 }else if(history.state?.fsjLive)history.back();""")
    js=js.replace(" const connected=await join(c);", """ if(setupPage.hidden){
  history.pushState({fsjSetup:true},'', '#chamadas');
  showSetup();
 }
 const connected=await join(c);""")
    js=js.replace("  configureAlerts();", """  configureAlerts();
  if(location.hash==='#chamadas'&&setupPage.hidden&&!room){
   if(!history.state?.fsjSetup){
    history.replaceState({},'',location.pathname+location.search);
    history.pushState({fsjSetup:true},'', '#chamadas');
   }
   showSetup();
  }""")
    return js

def enable_push(server,tv,js):
    server=server.replace('CALLS=CallHub(',PUSH_BACKEND+'\nCALLS=WebCallHub(')
    server=server.replace(" if action=='directory':"," if action=='push':return push_settings(handler,uid,msg['data'])\n if action=='directory':",1)
    server=server.replace('ACTIONS_WEB='+repr(ACTIONS),'ACTIONS_WEB='+repr(ACTIONS+('push',)))
    tv=tv.replace('ACTIONS_WEB='+repr(ACTIONS),'ACTIONS_WEB='+repr(ACTIONS+('push',)))
    tv=tv.replace("default-src 'none'; script-src", "default-src 'none'; worker-src 'self'; script-src")
    tv=tv.replace("        if path in ASSETS:", "        if path == '/espectador/alertas.js':return self.response(200,"+repr(PUSH_WORKER.encode())+",'text/javascript; charset=utf-8')\n        if path in ASSETS:")
    js=js.replace("let epoch=0;",PUSH_CLIENT+"\nlet epoch=0;")
    js=js.replace("  window.fsjMirrorData=d;","  window.fsjMirrorData=d;\n  configureAlerts();")
    return server,tv,js

def build(base,live=True,media=True,setup=True,automatic=True,push=True):
    manifest=(base/'SHA256SUMS').read_bytes()
    if hashlib.sha256(manifest).hexdigest()!=MANIFEST:
        raise SystemExit('Manifesto divergente')
    src={}
    for line in manifest.decode().splitlines():
        digest,path=line.split()
        raw=(base/path).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=digest:
            raise SystemExit('Backup divergente: '+path)
        src[path]=raw.decode()
    server=src['reserva/server.py'].replace('class Handler(', 'ACTIONS_WEB='+repr(ACTIONS)+'\n'+SERVER+'class Handler(')
    server=server.replace(' def post(self):',' def post(self):\n  if self.path=="/internal/viewer-calls":return viewer_calls(self)')
    # Permitir o envelope assinado apenas no canal interno.
    server=server.replace('0<n<=32768','0<n<=(65536 if self.path=="/internal/viewer-calls" else 32768)')
    tv=src['espectador/espectador.py'].replace('import argparse','import argparse, http.client\nACTIONS_WEB='+repr(ACTIONS))
    tv=tv.replace('    def do_POST(self):', PROXY+'    def do_POST(self):')
    tv=tv.replace("if path not in ('/espectador/api/login'", "calls = path.startswith('/espectador/api/calls/')\n        if not calls and path not in ('/espectador/api/login'")
    tv=tv.replace('length <= 4096','length <= (32768 if calls else 4096)')
    tv=tv.replace("            if path.endswith('/sair'):", "            if calls:\n                return self.viewer_calls(path[len('/espectador/api/calls/'):],data)\n            if path.endswith('/sair'):")
    tv=tv.replace("'camera=(), microphone=(), display-capture=()'", "'camera=(self), microphone=(self), display-capture=()' if urlsplit(self.path).path=='/espectador' else 'camera=(), microphone=(), display-capture=()'")
    html=src['reserva/static/index.html']
    bar=re.search('<div id="activeCallBar".*?</div>',html,re.S)[0]
    panel=re.search('<section id="callPanel".*?</section>',html,re.S)[0]
    panel=re.sub('<button id="callRecord".*?</button></div></div><form id="recordSave".*?</canvas>', '</div></div>',panel,flags=re.S)
    page=src['espectador/index.html'].replace('  <button id="logout"', '''
  <details hidden id="content"><summary>Chamadas de vídeo e voz</summary>'''+bar+panel+'''</details>
  <button id="logout"''')
    css=src['espectador/tv.css']+"""
#content { margin:12px 0; padding:12px; background:white; border-radius:10px }
#content summary { font-weight:700; cursor:pointer; padding:10px }
#content label { display:block; margin:6px 0 }
#content input:not([type=checkbox]), #content select { width:100% }
#content input[type=checkbox] { min-height:0; margin-right:8px }
#callParticipants { max-height:32vh; overflow:auto }
#callGrid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr)); gap:6px }
#callGrid figure { margin:0 }
#callGrid video { width:100%; max-height:48vh; background:#111 }
#content button, dialog button { margin:3px }
#recordNotice { color:#a00; font-weight:bold }
"""
    js=viewer_js(src['reserva/static/calls.js'])
    if live:js=call_screen(js)
    if live and media:
        css+="""
#content > summary {
  background:#00552f;
  color:#fff;
  border:1px solid #00552f;
  border-radius:8px;
  min-height:44px;
  padding:.65rem .75rem;
}
#content > summary:focus-visible { outline:3px solid #edc34d; outline-offset:2px }
#fsjSoundReport:not([hidden]):not(:empty) { display:block; margin:.4rem 0 }
"""
        js=media_ring(js)
        tv=tv.replace('class Handler(', WAV+'class Handler(')
        tv=tv.replace('        if path in ASSETS:', """        if path == '/espectador/chamada.wav':
            return self.response(200, CALL_CHIME, 'audio/wav')
        if path in ASSETS:""")
    app=src['espectador/tv.js'].replace('tv.hidden = false;', 'tv.hidden = false;\n  startViewerCalls();')
    app=app.replace("await api('sair', {});","stopViewerCalls();\n    await api('sair', {});")
    app=app.replace('const fsjFolderList =', MOBILE+'const fsjFolderList =')
    if live and media and automatic:
        js=automatic_ring(js)
    if live and media and setup:
        js=setup_screen(js)
        app=app.replace("  const panel = get('content');", '''  const panel = get('content');
  if(panel.closest('#fsjCallSetup:not([hidden])'))return;''')
    if live and media and setup and automatic and push:
        js=invitation_list(js)
        css+=PHONE_GRID
        server,tv,js=enable_push(server,tv,js)
        js=separate_views(js)
        app=app.replace('stopViewerCalls();','await window.fsjDisableAlerts?.();stopViewerCalls();')
    return {'reserva/calls.py':group_calls(src['reserva/calls.py']) if live else src['reserva/calls.py'],
            'reserva/server.py':server,'espectador/espectador.py':tv,'espectador/tv.css':css,
            'espectador/index.html':page,'espectador/tv.js':app+'\n;'+js}

def viewer_js(js):
    js=js[:js.index('function stopRecording()')]+js[js.index("document.addEventListener('fsj:session',e=>session"):]
    js=js.replace("$('recordSave').hidden=true;",'').replace("$('callRecord').hidden=user.role!=='owner'||room.mode==='audio';",'')
    js=js.replace("if(!user||user.role!=='owner')return;", "if(!user)return;")
    js=js.replace("id:'p:'+p.person_id,uid:p.user_id||'p:'+p.person_id","id:p.account||'p:'+p.person_id,uid:p.account||'p:'+p.person_id")
    js=js.replace("if($('status').textContent!==text)$('status').textContent=text;",'')
    js=js.replace("$('callRefresh').onclick=()=>session(user);","$('callRefresh').onclick=()=>startViewerCalls();")
    js=js.replace("fetch('/api/calls/leave',{","fetch('/espectador/api/calls/leave',{").replace("keepalive:true,headers:{","keepalive:true,headers:{'X-FSJ-Person':user.id,")
    js=js.replace("await api('list');user.id", "await api('list');if(!user)return;user.id")
    js=js[:js.index('async function api(')]+"""
let epoch=0;
async function api(action,data={}){
 const response=await fetch('/espectador/api/calls/'+action,{
  method:'POST',headers:{'X-FSJ-Request':'1','Content-Type':'application/json','X-FSJ-Person':user?.id||''},
  body:JSON.stringify(data),signal:AbortSignal.timeout(10000)
 });
 if([401,403].includes(response.status))stopViewerCalls();
 const result=await response.json();
 if(!response.ok)throw Object.assign(Error(result.error||'Chamadas indisponíveis.'),{status:response.status});
 return result;
}
window.stopViewerCalls=()=>{
 ++epoch;
 $('content').hidden=true;
 $('content').open=false;
 pendingCall=null;
 window.fsjMirrorData=null;
 document.dispatchEvent(new Event('fsj:logout'));
};
window.startViewerCalls=async()=>{
 const current=++epoch;
 try{
  const d=await api('directory');
  if(current!==epoch||$('tv').hidden)return;
  if(user&&user.id!==d.self_id){stopViewerCalls();return;}
  window.fsjMirrorData=d;
  $('content').hidden=false;
  document.dispatchEvent(new CustomEvent('fsj:session',{detail:{id:d.self_id,display_name:d.name,role:'viewer',tv_allowed:true}}));
 }catch(error){say(error.message);}
};
document.addEventListener('fsj:call-joined',()=>{
 if(!$('screen').hidden)home();
 $('content').open=true;
 $('callLive').scrollIntoView({block:'nearest'});
});
window.addEventListener('pageshow',e=>{if(e.persisted&&!$('tv').hidden)startViewerCalls();});
"""+js[js.index('\n',js.index('async function api(')):]
    return js

def atomic(path,data,mode):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as out:
        out.write(data)
        os.fchmod(out.fileno(),mode)
    os.replace(out.name,path)

def deploy(base,reserva,viewer,revert=False,upgrade=False):
    files=build(base)
    for name in ('reserva/static/calls.js','reserva/static/index.html',
                 'reserva/static/app.js','reserva/static/style.css','reserva/device_calls.py',
                 'reserva/version.json','espectador/owner_proxy.py'):
        group,filename=name.split('/',1)
        target=(reserva if group=='reserva' else viewer)/filename
        if not revert and target.read_bytes()!=(base/name).read_bytes():
            raise SystemExit('Dependência divergente: '+name)
    installed=build(base,live=False) if upgrade else {}
    if upgrade=='avisos':
        installed=build(base,automatic=False)
        earlier=build(base,automatic=False,setup=False)
        marker=reserva/'dados/versao-antes-avisos'
        if not revert and (viewer/'tv.js').read_bytes()!=files['espectador/tv.js'].encode():
            origin=(viewer/'tv.js').read_bytes()
            if origin not in (installed['espectador/tv.js'].encode(),earlier['espectador/tv.js'].encode()):
                raise SystemExit('tv.js divergente')
            atomic(marker,hashlib.sha256(origin).digest(),0o600)
        if marker.exists() and marker.read_bytes()==hashlib.sha256(earlier['espectador/tv.js'].encode()).digest():
            installed=earlier
    if upgrade=='som':
        installed=build(base,media=False)
    changes=[]
    for name,code in files.items():
        group,filename=name.split('/',1)
        dest=(reserva if group=='reserva' else viewer)/filename
        if filename.endswith('.py'):
            compile(code,filename,'exec')
        old=installed[name].encode() if upgrade else (base/name).read_bytes()
        new=code.encode()
        if revert:
            old,new=new,old
        if dest.is_symlink() or dest.resolve().is_relative_to(base.resolve()):
            raise SystemExit('Destino inválido: '+str(dest))
        actual=dest.read_bytes()
        if actual==new:continue
        if not upgrade and name=='espectador/tv.js':
            previous=build(base,live=False)[name]
            if actual in (previous.encode(),previous.replace(MOBILE,'').encode()):
                old=actual
        if actual!=old:raise SystemExit('Versão divergente: '+str(dest))
        changes.append((dest,old,new,dest.stat().st_mode & 0o777))
    key=reserva/'dados/chamadas-web.key'
    if not revert:
        if not key.exists():
            with os.fdopen(os.open(key,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as out:
                out.write(secrets.token_bytes(32))
        if key.is_symlink() or len(key.read_bytes())!=32 or key.stat().st_mode & 0o077:
            raise SystemExit('Verifique a chave local de chamadas.')
    done=[]
    try:
        for dest,old,new,mode in changes:
            atomic(dest,new,mode)
            done.append((dest,old,mode))
    except BaseException:
        for item in reversed(done):atomic(*item)
        raise
    print(len(done),'arquivos atualizados. Nenhum serviço reiniciado.')

def position_only(base,viewer,undo=False,setup=False):
    target=viewer/'tv.js'
    if setup=='automatico':
        current=build(base,push=False)['espectador/tv.js']
        previous=build(base,automatic=False)['espectador/tv.js']
        if target.read_bytes()==build(base,setup=False,automatic=False)['espectador/tv.js'].encode():
            if undo:return
            previous=build(base,setup=False,automatic=False)['espectador/tv.js']
    elif setup:
        current=build(base,automatic=False)['espectador/tv.js']
        previous=build(base,setup=False,automatic=False)['espectador/tv.js']
    else:
        current=build(base,live=False)['espectador/tv.js']
        previous=current.replace(MOBILE,'')
    old,new=(current,previous) if undo else (previous,current)
    if target.is_symlink() or target.resolve().is_relative_to(base.resolve()):
        raise SystemExit('Destino inválido')
    data=target.read_bytes()
    if data==new.encode():
        print('Versão já aplicada.')
        return
    if data!=old.encode():
        raise SystemExit('tv.js divergente. Nenhum arquivo alterado.')
    atomic(target,new.encode(),target.stat().st_mode & 0o777)
    print('tv.js atualizado. Nenhum serviço reiniciado.')

if __name__=='__main__':
    if len(sys.argv)==2 and sys.argv[1] in ('avisos','desfazer-avisos'):
        if sys.argv[1]=='avisos':
            check_vapid()
        deploy(BACKUP,Path.home()/'fsj-video-v001',Path.home()/'.local/share/fsj-tv-espectador',
               revert=sys.argv[1]=='desfazer-avisos',upgrade='avisos')
        sys.exit(0)
    if len(sys.argv)==2 and sys.argv[1] in ('automatico','desfazer-automatico'):
        position_only(BACKUP,Path.home()/'.local/share/fsj-tv-espectador',sys.argv[1]=='desfazer-automatico',setup='automatico')
        sys.exit(0)
    if len(sys.argv)==2 and sys.argv[1] in ('tela','desfazer-tela'):
        position_only(BACKUP,Path.home()/'.local/share/fsj-tv-espectador',sys.argv[1]=='desfazer-tela',setup=True)
        sys.exit(0)
    if len(sys.argv)==2 and sys.argv[1] in ('som','desfazer-som'):
        deploy(BACKUP,Path.home()/'fsj-video-v001',Path.home()/'.local/share/fsj-tv-espectador',
               revert=sys.argv[1]=='desfazer-som',upgrade='som')
        sys.exit(0)
    if len(sys.argv)==2 and sys.argv[1] in ('toque','desfazer-toque'):
        deploy(BACKUP,Path.home()/'fsj-video-v001',Path.home()/'.local/share/fsj-tv-espectador',
               revert=sys.argv[1]=='desfazer-toque',upgrade=True)
        sys.exit(0)
    if len(sys.argv)==2 and sys.argv[1] in ('posicao','desfazer-posicao'):
        position_only(BACKUP,Path.home()/'.local/share/fsj-tv-espectador',sys.argv[1].startswith('desfazer-'))
        sys.exit(0)
    if len(sys.argv)!=1 and not (len(sys.argv)==4 and sys.argv[1] in ('aplicar','reverter')):
        raise SystemExit('Uso: python3 integrar.py [aplicar|reverter DIR_RESERVA DIR_ESPECTADOR]')
    if len(sys.argv)==4 and sys.argv[1] in ('aplicar','reverter'):
        deploy(BACKUP,Path(sys.argv[2]),Path(sys.argv[3]),sys.argv[1]=='reverter')
    else:
        folder=Path(tempfile.mkdtemp(prefix='fsj-homologacao-',dir=Path.home()))
        for name,code in build(BACKUP).items():
            dest=folder/name
            dest.parent.mkdir(exist_ok=True,parents=True)
            if name.endswith('.py'):compile(code,name,'exec')
            dest.write_text(code)
        print('Cópia de homologação:',folder)
