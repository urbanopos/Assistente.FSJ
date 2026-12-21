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

def build(base):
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
    app=src['espectador/tv.js'].replace('tv.hidden = false;', 'tv.hidden = false;\n  startViewerCalls();')
    app=app.replace("await api('sair', {});","stopViewerCalls();\n    await api('sair', {});")
    app=app.replace('const fsjFolderList =', MOBILE+'const fsjFolderList =')
    return {'reserva/server.py':server,'espectador/espectador.py':tv,'espectador/tv.css':css,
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

def deploy(base,reserva,viewer,revert=False):
    files=build(base)
    for name in ('reserva/calls.py','reserva/static/calls.js','reserva/static/index.html',
                 'reserva/static/app.js','reserva/static/style.css','reserva/device_calls.py',
                 'reserva/version.json','espectador/owner_proxy.py'):
        group,filename=name.split('/',1)
        target=(reserva if group=='reserva' else viewer)/filename
        if not revert and target.read_bytes()!=(base/name).read_bytes():
            raise SystemExit('Dependência divergente: '+name)
    changes=[]
    for name,code in files.items():
        group,filename=name.split('/')
        dest=(reserva if group=='reserva' else viewer)/filename
        if filename.endswith('.py'):
            compile(code,filename,'exec')
        old=(base/name).read_bytes()
        new=code.encode()
        if revert:
            old,new=new,old
        if dest.is_symlink() or dest.resolve().is_relative_to(base.resolve()):
            raise SystemExit('Destino inválido: '+str(dest))
        actual=dest.read_bytes()
        if actual==new:continue
        if name=='espectador/tv.js':
            previous=code.replace(MOBILE,'').encode()
            if actual==previous:
                old=previous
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

def position_only(base,viewer,undo=False):
    target=viewer/'tv.js'
    current=build(base)['espectador/tv.js']
    previous=current.replace(MOBILE,'')
    old,new=(current,previous) if undo else (previous,current)
    if target.is_symlink() or target.resolve().is_relative_to(base.resolve()):
        raise SystemExit('Destino inválido')
    data=target.read_bytes()
    if data==new.encode():
        print('Posição já atualizada.')
        return
    if data!=old.encode():
        raise SystemExit('tv.js divergente. Nenhum arquivo alterado.')
    atomic(target,new.encode(),target.stat().st_mode & 0o777)
    print('Posição atualizada em tv.js. Nenhum serviço reiniciado.')

if __name__=='__main__':
    if len(sys.argv)==2 and sys.argv[1] in ('posicao','desfazer-posicao'):
        position_only(BACKUP,Path.home()/'.local/share/fsj-tv-espectador',sys.argv[1]=='desfazer-posicao')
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
