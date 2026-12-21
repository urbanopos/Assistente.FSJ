"""Teste isolado. Python, Chromium, Playwright e openssl apenas no ambiente de desenvolvimento."""
import http.client, json, shutil, ssl, subprocess, sys, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from integrar import deploy, build

tmp=tempfile.TemporaryDirectory()
base=Path(sys.argv[1]).resolve()
build(base)
site=Path(tmp.name)/'site'
shutil.copytree(base,site)
root=site/'reserva'
web=site/'espectador'
(root/'dados').mkdir()
deploy(base,root,web)
deploy(base,root,web)
deploy(base,root,web,True)
for name in build(base):
    assert (site/name).read_bytes()==(base/name).read_bytes()
deploy(base,root,web)
sys.path[:0]=[str(root),str(web)]
from types import SimpleNamespace
for name in ("library_videos","tv_library_form","maria_bridge"):
    sys.modules[name]=SimpleNamespace(install=lambda env:None,metadata=None)
import server as s, espectador as tv
people=[dict(id=i,nome=i,ativo=True,videos_chamadas=i!='bloqueado') for i in ('gestor','executor','visitante','bloqueado')]
def snapshot():
    with s.db() as db:
        db.execute('replace into mirror_state values(1,?,?,null)',(json.dumps(dict(people=people)),time.time()))
with s.db() as db:
    db.executescript("""
    create table users(id,name,display_name,role,status);
    insert into users values('titular','titular','Proprietário','owner','active');
    create table mirror_links(user_id,pessoa_id);
    create table mirror_state(id primary key,payload,imported,error);
    create table videos(id,title,mime,institutional,allowed,created);
    create table library_metadata(video_id,theme);
    create table tv_library_sources(video_id,youtube_id);
    """)
snapshot()
backend=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler)
front=tv.Server(('127.0.0.1',0),root,'127.0.0.1')
tv.Handler.backend=lambda self:http.client.HTTPConnection(*backend.server_address)
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-subj','/CN=localhost','-keyout','test.key','-out','test.crt'],cwd=site,check=True,stderr=subprocess.DEVNULL)
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(site/'test.crt',site/'test.key')
front.socket=ctx.wrap_socket(front.socket,server_side=True)
for service in (backend,front):
    threading.Thread(target=service.serve_forever,daemon=True).start()
url='https://127.0.0.1:'+str(front.server_port)
for p in people:front.sessions[p['id']]=('',time.monotonic()+300,p['id'])
def post(who,action,body={},origin=url):
    c=http.client.HTTPSConnection(*front.server_address,context=ssl._create_unverified_context())
    c.request('POST','/espectador/api/calls/'+action,json.dumps(body),{'Origin':origin,'Cookie':tv.COOKIE+'='+who,'X-FSJ-Person':'p:'+who,'Content-Type':'application/json','X-FSJ-Request':'1'})
    r=c.getresponse()
    return r.status,json.loads(r.read())
assert post('anon','directory')[0]==403
assert post('bloqueado','directory')[0]==403
assert post('gestor','directory',origin='https://invalid.example')[0]==403
assert post('gestor','record')[0]==403
assert post('gestor','create',dict(participants=['p:bloqueado']))[0]==400
assert post('visitante','directory')[0]==200
owner=s.call_account('titular')
room=s.CALLS.post(owner,'create',dict(participants=['p:executor']))['call']['id']
nonce=s.CALLS.post(owner,'join',dict(room=room))['nonce']
assert post('executor','join',dict(room=room))[0]==200
assert post('gestor','join',dict(room=room))[0]==410
assert s.CALLS.post(owner,'record',dict(room=room,nonce=nonce,recording=True))['ok']
assert post('executor','list')[1]['calls'][0]['recording']
s.CALLS.post(owner,'end',dict(room=room))
room=post('executor','create',dict(participants=['titular'],role='owner'))[1]['call']
assert room['owner']=='p:executor'
assert s.CALLS.post(owner,'join',dict(room=room['id']))
post('executor','end',dict(room=room['id']))
print('OK acesso, convites, bloqueio de gravação, interoperabilidade com Proprietário')
# Com dois, qualquer saída fecha ambos. Em grupo, contam apenas os conectados.
for participants in (2,3,4):
    for first in range(participants):
        users=[owner]+[s.authorized_call_account('p:'+i) for i in ('gestor','executor','visitante')]
        hub=s.CALLS
        rid=hub.post(owner,'create',dict(participants=[u['id'] for u in users[1:]]))['call']['id']
        peers=users[:participants]
        tokens={u['id']:hub.post(u,'join',dict(room=rid))['nonce'] for u in peers}
        def send(u,action,**kwargs):
            return hub.post(u,action,dict(room=rid,nonce=tokens[u['id']],**kwargs))
        send(owner,'record',recording=True)
        gone=peers.pop(first)
        send(gone,'leave')
        assert not hub.list(gone)['calls']
        if participants>2:
            for u in peers:
                current=send(u,'poll')['call']
                assert sum(m['present'] for m in current['members'])==participants-1
                assert current['recording']==(first!=0)
            send(peers[0],'signal',to=peers[1]['id'],signal=dict(type='offer',sdp='test'))
            assert send(peers[1],'poll')['events'][0]['from']==peers[0]['id']
            if not first:
                try:send(peers[0],'record',recording=True)
                except s.CallError as err:assert err.status==403
                else:raise AssertionError('Gravação transferida')
            while len(peers)>1:send(peers.pop(0),'leave')
        assert rid not in hub.rooms
        try:send(peers[0],'poll')
        except s.CallError as err:assert err.status==410
        else:raise AssertionError('Sala vazia não encerrada')
print('OK 9 combinações de saída, incluindo iniciador, com 2 a 4 participantes')

assert post('bloqueado','push',dict(op='key'))[0]==403
assert post('gestor','push',dict(op='key'))[1]['key']
assert post('gestor','push',dict(op='on',endpoint='https://example.org/test'))[0]==400
endpoint='https://fcm.googleapis.com/fcm/send/'+'fake'*12
assert post('executor','push',dict(op='on',endpoint=endpoint))[1]['active']
from unittest.mock import patch
with patch.object(s.http.client,'HTTPSConnection') as client:
    result=client.return_value.getresponse.return_value
    result.status=201
    assert s.send_chrome(endpoint)==201
    method,path,payload,headers=client.return_value.request.call_args.args
    assert not payload and headers['Urgency']=='high' and headers['Authorization'].startswith('vapid t=')
with patch.object(s,'send_chrome',return_value=201) as sender:
    rid=s.CALLS.post(owner,'create',dict(participants=['p:executor']))['call']['id']
    s.CALLS.post(owner,'join',dict(room=rid))
    time.sleep(3.3)
    sender.assert_called_once_with(endpoint)
    s.CALLS.post(owner,'end',dict(room=rid))
assert not post('executor','push',dict(op='off',endpoint=endpoint))[1]['active']
print('OK inscrição autorizada, envio simulado sem conteúdo e cancelamento')

with sync_playwright() as pw:
    import base64,hashlib
    public=subprocess.check_output(['openssl','pkey','-in',str(site/'test.key'),'-pubout','-outform','DER'])
    pin=base64.b64encode(hashlib.sha256(public).digest()).decode()
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--ignore-certificate-errors-spki-list='+pin,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--no-sandbox'])
    errors=[]
    def page(who,width):
        context=browser.new_context(ignore_https_errors=True,viewport=dict(width=width,height=820))
        context.add_cookies([dict(name=tv.COOKIE,value=who,url=url,secure=True)])
        tab=context.new_page()
        tab.set_default_timeout(12000)
        tab.add_init_script("""window.pcs=[];window.RTCPeerConnection=class extends RTCPeerConnection{constructor(c){super(c);pcs.push(this)}}""")
        tab.on('pageerror',lambda err: (print(err),errors.append(str(err))))
        tab.add_init_script('''window.rings=[];window.bells=0;
        document.addEventListener('playing',e=>{if(e.target.id==='fsjCallBell')bells++},true);
        window.AudioContext=class extends AudioContext{
          createOscillator(){
            const node=super.createOscillator();
            const start=node.start.bind(node);
            node.start=(...args)=>{rings.push([node.frequency.value,this.state]);return start(...args)};
            return node;
          }
        }''')
        tab.goto(url+'/espectador')
        tab.wait_for_selector('#tv')
        assert not tab.query_selector('#callRecord,#recordSave')
        return tab
    blocked=page('bloqueado',375)
    blocked.wait_for_timeout(300)
    assert not blocked.is_visible('#content')
    a=page('gestor',380)
    a.wait_for_selector('#fsjAlerts',state='attached')
    a.wait_for_timeout(600)
    assert a.evaluate("async()=>!!(await navigator.serviceWorker.getRegistration('/espectador/'))?.active")
    b=page('executor',1280)
    def above(tab):
        return tab.evaluate("""() => {
            const button=document.querySelector('#content summary');
            const title=document.querySelector('#fsjLibraryTitle');
            return title.textContent==='Selecione uma pasta' &&
                button.getBoundingClientRect().bottom<=title.getBoundingClientRect().top;
        }""")
    for tab in (a,b):
        tab.wait_for_selector('#content')
        assert tab.locator('#content > summary').evaluate('''button=>{
            const css=getComputedStyle(button);
            return css.color==='rgb(255, 255, 255)' && css.backgroundColor==='rgb(0, 85, 47)'
                && button.getBoundingClientRect().height>=44
        }''')
    assert above(a) and not above(b)
    b.set_viewport_size(dict(width=390,height=844))
    b.wait_for_selector('#content + #library')
    assert above(b)
    b.set_viewport_size(dict(width=1280,height=820))
    b.wait_for_selector('#library + #content')
    assert not above(b)
    assert b.locator('#content').count()==1
    print('OK posição celular e desktop')
    b.set_viewport_size(dict(width=390,height=844))
    b.wait_for_selector('#content + #library')
    assert not b.query_selector('#fsjEnableCallSound')
    for tab in (a,b):
        tab.click('summary')
        tab.wait_for_selector('#fsjCallSetup #callCreate')
        assert not tab.is_visible('#library') and not tab.is_visible('#poster')
        assert tab.url.endswith('#chamadas') and not tab.evaluate('pcs.length')
        tab.get_by_text('Voltar à TV FSJ',exact=True).filter(visible=True).click()
        tab.wait_for_selector('#library')
    a.click('summary')
    a.fill('#callNewTitle','Conversa de teste')
    a.go_back()
    a.wait_for_selector('#library')
    a.click('summary')
    assert a.input_value('#callNewTitle')=='Conversa de teste'
    print('OK página de preparação, retorno e rascunho')
    assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not a.query_selector('#callParticipants input[type=checkbox]')
    assert not a.query_selector('#fsjInviteList [value="p:bloqueado"]')
    for uid in ('titular','p:visitante','p:executor'):
        a.select_option('#fsjInviteList',uid)
    assert a.is_disabled('#fsjInviteList')
    assert a.locator('#fsjSelectedGuests button').count()==3
    a.get_by_role('button',name='Remover Proprietário').click()
    a.get_by_role('button',name='Remover visitante').click()
    assert not a.query_selector('#fsjInviteList [value="p:executor"]')
    print('OK lista, remoção, limite e prevenção de duplicidade')
    a.click('#callStart')
    b.wait_for_selector('#fsjIncomingAccept')
    b.wait_for_timeout(3700)
    assert b.evaluate('bells>=2')
    assert not b.is_visible('#library')
    assert not b.query_selector('#fsjTestIncoming') and not b.is_visible('#fsjRingHint')
    b.click('#fsjIncomingAccept')
    for t in (a,b):
        t.wait_for_selector('#fsjCallPage #callLive')
        assert t.url.endswith('#chamada')
        assert not t.is_visible('#library') and not t.is_visible('#poster')
        assert t.is_visible('#callMic') and t.is_visible('#callLeave')
    print('OK toque repetido em contexto ativo e tela separada')
    count=b.evaluate('bells')
    for t in (a,b):
        for attempt in range(60):
            if t.evaluate("""pcs.length===1 && pcs[0].remoteDescription!==null &&
                document.querySelectorAll('#callGrid video').length===2 &&
                document.querySelector('#callGrid video').videoWidth>0"""):break
            t.wait_for_timeout(250)
        else:raise AssertionError(t.inner_text("#callStatus"))
    for tab,width in ((a,320),(b,390)):
        tab.set_viewport_size(dict(width=width,height=820))
        for size in (2,3,4):
            assert tab.evaluate("""size=>{
              const grid=document.querySelector('#callGrid'),extra=[];
              while(grid.children.length<size){
                const tile=grid.firstElementChild.cloneNode(true);
                tile.removeAttribute('id');
                tile.querySelector('figcaption').textContent='Participante com nome longo';
                grid.append(tile);extra.push(tile);
              }
              const rect=n=>n.getBoundingClientRect();
              const figures=[...grid.children].map(rect);
              const buttons=['callMic','callCamera','callLeave'].map(id=>document.getElementById(id));
              const [mic,cam,end]=buttons.map(rect);
              const ok=figures[0].top===figures[1].top && figures[0].right<figures[1].left &&
                (size<3||figures[2].top>=figures[0].bottom) &&
                (size<4||figures[3].top===figures[2].top) &&
                mic.top>=rect(grid).bottom && mic.top===cam.top && mic.right<cam.left &&
                end.top>=mic.bottom && end.width>mic.width && document.documentElement.scrollWidth<=innerWidth &&
                buttons.every(x=>getComputedStyle(x).backgroundColor==='rgb(0, 85, 47)' && rect(x).height>=48);
              extra.forEach(x=>x.remove());return ok;
            }""",size)
    print('OK duas colunas e controles verdes em 320 e 390 px, 2 a 4 quadros')
    if all(t.evaluate("pcs[0].iceGatheringState==='complete' && !pcs[0].localDescription.sdp.includes('candidate:')") for t in (a,b)):
        print('PARCIAL: SDP e captura local OK. Nenhum candidato ICE. Mídia remota sem validação.')
    else:
        for t in (a,b):
            for attempt in range(100):
                if t.evaluate("[...document.querySelectorAll('#callGrid video')].every(v=>v.videoWidth>0)"):break
                t.wait_for_timeout(250)
            else:raise AssertionError('Vídeo remoto indisponível')
        print('OK vídeo bilateral')
    b.wait_for_timeout(3600)
    assert b.evaluate('bells')==count and b.evaluate('document.querySelector("#fsjCallBell").paused')
    a.click('#callMic')
    a.click('#callCamera')
    b.evaluate("window.tracks=document.querySelector('#callGrid video').srcObject.getTracks()")
    people[1]['videos_chamadas']=False
    snapshot()
    b.wait_for_selector('#content[hidden]',state='attached')
    b.wait_for_selector('#library')
    assert b.evaluate("tracks.every(t=>t.readyState==='ended')")
    a.wait_for_selector('#fsjCallSetup')
    assert not a.is_visible('#library') and b.is_visible('#library')
    a.click('#callRefresh')
    a.wait_for_selector('[value="p:executor"]',state='detached')
    c=page('visitante',390)
    c.wait_for_selector('#content')
    c.click('summary')
    c.go_back()
    c.wait_for_selector('#library')
    a.select_option('#callMode','audio')
    a.select_option('#fsjInviteList','p:visitante')
    a.click('#callStart')
    c.wait_for_selector('#fsjIncomingDecline')
    c.wait_for_timeout(600)
    assert c.evaluate('bells>=1')
    previous_bells=c.evaluate('bells')
    c.click('#fsjIncomingDecline')
    for attempt in range(30):
        if all('p:visitante' not in r['invited'] for r in list(s.CALLS.rooms.values())):break
        a.wait_for_timeout(150)
    assert not a.is_visible('#callCamera')
    assert all('p:visitante' not in r['invited'] for r in s.CALLS.rooms.values())
    a.click('#callLeave')
    a.wait_for_selector('#callLive',state='hidden')
    print('OK voz, recusa e atualização da lista')
    a.wait_for_selector('#fsjCallSetup')
    a.click('#callStart')
    c.wait_for_selector('#fsjIncomingAccept')
    c.wait_for_timeout(600)
    assert c.evaluate('bells')>previous_bells
    print('OK toque em dois convites consecutivos sem teste manual')
    c.click('#fsjIncomingAccept')
    c.wait_for_selector('#fsjCallPage #callLive')
    assert not c.is_visible('#callCamera')
    c.go_back()
    c.wait_for_selector('#library')
    assert not c.is_visible('#callLive')
    a.wait_for_selector('#fsjCallSetup')
    print('OK voltar à biblioteca pelo navegador')
    c.evaluate("() => { document.querySelector('#fsjCallBell').play=()=>Promise.reject(new Error('blocked')); }")
    people[1]['videos_chamadas']=True
    snapshot()
    b.reload()
    b.wait_for_selector('#content')
    a.click('#callRefresh')
    a.select_option('#fsjInviteList','p:executor')
    assert a.locator('#fsjSelectedGuests button').count()==2
    a.click('#callStart')
    b.click('#fsjIncomingAccept')
    b.wait_for_selector('#fsjCallPage #callLive')
    c.wait_for_selector('#fsjIncomingAccept')
    c.wait_for_timeout(450)
    assert c.evaluate('rings.length>=4')
    c.click('#fsjIncomingAccept')
    c.wait_for_selector('#fsjCallPage #callLive')
    a.click('#callLeave')
    a.wait_for_selector('#fsjCallSetup')
    b.wait_for_timeout(2000)
    assert b.is_visible('#callLive') and c.is_visible('#callLive')
    assert len(next(iter(s.CALLS.rooms.values()))['peers'])==2
    b.click('#callLeave')
    for tab in (a,b,c):
        tab.wait_for_selector('#fsjCallSetup')
        assert not tab.is_visible('#library')
        tab.click('summary')
        tab.wait_for_selector('#library')
    assert not s.CALLS.rooms
    print('OK três navegadores, saída do iniciador e desligamento final em dupla')
    assert not errors
    # Evento local do Chromium sem tráfego para FCM. A TV é fechada antes do aviso.
    ctx=a.context
    ctx.grant_permissions(['notifications'],origin=url)
    observer=ctx.new_page()
    observer.goto(url+'/espectador/alertas.js')
    a.close()
    client=ctx.new_cdp_session(observer)
    registrations=[]
    client.on('ServiceWorker.workerRegistrationUpdated',lambda e:registrations.extend(e['registrations']))
    client.send('ServiceWorker.enable')
    observer.wait_for_timeout(500)
    rid=next(r['registrationId'] for r in registrations if r['scopeURL']==url+'/espectador/')
    client.send('ServiceWorker.deliverPushMessage',dict(origin=url,registrationId=rid,data=''))
    observer.wait_for_timeout(1000)
    titles=observer.evaluate("""async()=>{
        const reg=await navigator.serviceWorker.getRegistration('/espectador/');
        const entries=await reg.getNotifications();
        return entries.map(n=>{n.close();return n.title});
    }""")
    assert 'Chamada FSJ' in titles,titles
    print('OK notificação no Chromium após fechar a TV, evento local simulado')
    browser.close()
print('OK revogação, liberação de mídia e encerramento')
