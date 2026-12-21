const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{test}=require('node:test');
const code=fs.readFileSync(__dirname+'/join.js','utf8');
function setup(options={}){
 let stopped=0,captures=0,left=0,text='',calls=0;
 const nodes=new Map();const stream={getTracks:()=>[{stop:()=>stopped++}]};
 const ctx={window:{RTCPeerConnection:function(){}},navigator:{mediaDevices:{getUserMedia:async()=>{captures++;return options.capture?options.capture(captures,stream):stream}}},incomingAudio:null,incomingStop(){},cleanupMedia(){if(ctx.local){ctx.local.getTracks().forEach(t=>t.stop());ctx.local=null;}},tile(){if(options.tileFailure)throw Error('video falhou')},say:t=>text=t,$:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)},document:{dispatchEvent(){}},Event:class{},setTimeout:fn=>{fn();},listCalls:async()=>{},poll:async()=>{},api:async action=>{if(action==='leave'){left++;return {}}calls++;if(options.apiFailure)throw Error('servidor indisponivel');return {call:{id:'room',mode:'audio',owner:'owner',title:'Teste'},nonce:'test',cursor:0}},user:{id:'regina',role:'viewer'},room:null,nonce:'',cursor:0,joining:false,joinGeneration:0,local:null};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,stream,get stopped(){return stopped},get captures(){return captures},get left(){return left},get text(){return text},get calls(){return calls}};
}
test('entrada bem-sucedida preserva captura e libera protecao de atualizacao',async()=>{const f=setup();assert(await f.ctx.join({id:'room',mode:'audio'}));assert.equal(f.stopped,0);assert.equal(f.ctx.room.id,'room');assert.equal(f.ctx.window.fsjCallConnecting,false);});
test('falha posterior a captura libera microfone sem deixar sala ativa',async()=>{const f=setup({apiFailure:true});assert.equal(await f.ctx.join({id:'room',mode:'audio'}),false);assert.equal(f.stopped,1);assert.equal(f.ctx.room,null);assert(f.text.includes('entrada na sala'));});
test('falha ao preparar video apos admissao libera microfone e sai da sala',async()=>{const f=setup({tileFailure:true});assert.equal(await f.ctx.join({id:'room',mode:'audio'}),false);assert.equal(f.stopped,1);assert.equal(f.left,1);assert.equal(f.ctx.room,null);});
test('erro transitorio tenta apenas mais uma vez; permissao negada nao repete',async()=>{const f=setup({capture:(n,s)=>{if(n===1)throw Object.assign(Error('falha'),{name:'NotReadableError'});return s;}});assert(await f.ctx.join({id:'room',mode:'audio'}));assert.equal(f.captures,2);const g=setup({capture:()=>{throw Object.assign(Error('negada'),{name:'NotAllowedError'});}});assert.equal(await g.ctx.join({id:'room',mode:'audio'}),false);assert.equal(g.captures,1);});
test('cancelamento durante permissao impede entrada tardia e fecha captura',async()=>{let resolve;const f=setup({capture:()=>new Promise(r=>resolve=r)});const p=f.ctx.join({id:'room',mode:'audio'});f.ctx.joinGeneration++;resolve(f.stream);assert.equal(await p,false);assert.equal(f.stopped,1);assert.equal(f.calls,0);});

for (const [role, mode, initiator, canRecord] of [
 ['viewer', 'video', true, false],
 ['viewer', 'video', false, false],
 ['owner', 'video', true, true],
 ['owner', 'video', false, true],
 ['owner', 'audio', true, false],
]) {
 test(`Controles de ${mode} para ${role} como ${initiator ? 'criador' : 'convidado'}`, async () => {
  const {ctx, stream} = setup();
  ctx.user.role = role;
  const call = {id:'room', mode, owner:initiator ? ctx.user.id : 'other', title:'Teste'};
  ctx.api = async () => ({call, nonce:'test', cursor:0});
  let constraints;
  ctx.navigator.mediaDevices.getUserMedia = async options => {
   constraints = options;
   return stream;
  };
  assert.equal(await ctx.join(call), true);
  assert.ok(constraints.audio);
  assert.equal(Boolean(constraints.video), mode === 'video');
  assert.equal(ctx.$('callCamera').hidden, mode === 'audio');
  assert.equal(ctx.$('callRecord').hidden, !canRecord);
  assert.equal(ctx.$('callEnd').hidden, !initiator);
 });
}

test('Admissão negada libera câmera e microfone sem exibir a sala', async () => {
 const {ctx} = setup();
 const stopped = [];
 ctx.navigator.mediaDevices.getUserMedia = async () => ({
  getTracks: () => ['audio','video'].map(kind => ({stop: () => stopped.push(kind)}))
 });
 ctx.api = async () => { throw Error('Acesso negado'); };
 ctx.$('callLive').hidden = true;
 assert.equal(await ctx.join({id:'room', mode:'video'}), false);
 assert.deepEqual(stopped.sort(), ['audio','video']);
 assert.equal(ctx.$('callLive').hidden, true);
 assert.equal(ctx.room, null);
});
