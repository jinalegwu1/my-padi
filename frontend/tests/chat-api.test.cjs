const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTS } = require('./helpers/load-ts.cjs');
const api = loadTS('src/lib/api.ts', { '@/lib/config': { API_URL: 'https://padi.test' } });

test('greeting metadata uses the existing text chat endpoint without altering ordinary sends', async () => {
  const previous = global.fetch;
  const bodies = [];
  global.fetch = async (url, request) => {
    assert.equal(url, 'https://padi.test/v1/chat');
    bodies.push(JSON.parse(request.body));
    return { ok: true, status: 200, text: async () => JSON.stringify({ reply: 'Hey!', memory_revision: 0 }) };
  };
  try {
    const messages = [{ role: 'user', content: 'Hi' }];
    await api.sendChat('token', messages, 0, undefined, 'en-NG');
    await api.sendChat('token', messages, 0);
    assert.equal(bodies[0].greeting, true);
    assert.equal(bodies[0].language, 'en-NG');
    assert.equal(Object.hasOwn(bodies[1], 'greeting'), false);
    assert.equal(Object.hasOwn(bodies[1], 'language'), false);
    assert.equal(bodies[0].delivery, 'text');
  } finally { global.fetch = previous; }
});

test('external cancellation aborts the chat request', async () => {
  const previous = global.fetch;
  global.fetch = async (_url, request) => new Promise((_resolve, reject) => {
    const aborted = () => reject(Object.assign(new Error('Cancelled'), { name: 'AbortError' }));
    request.signal.addEventListener('abort', aborted, { once: true });
    if (request.signal.aborted) aborted();
  });
  try {
    const controller = new AbortController();
    const request = api.sendChat('token', [{ role: 'user', content: 'Hello' }], 0, controller.signal);
    controller.abort();
    await assert.rejects(request, { name: 'AbortError', message: 'Cancelled' });
  } finally { global.fetch = previous; }
});

test('network failures become a clear retryable message', async () => {
  const previous = global.fetch;
  global.fetch = async () => { throw new TypeError('Failed to fetch'); };
  try {
    await assert.rejects(api.loginAccount('+2348095550147', 'secret'), {
      message: 'PADI could not reach the server. Check your connection and try again.',
    });
  } finally { global.fetch = previous; }
});

test('text chat sends an authenticated streaming request and exposes deltas before completion',async()=>{
  const previous=global.XMLHttpRequest;
  const chunks=[
    'event: delta\ndata: {"text":"Hello "}\n\n',
    'event: delta\ndata: {"text":"there."}\n\n',
    'event: done\ndata: {"reply":"Hello there.","memory_revision":7}\n\n',
  ];
  let request;
  global.XMLHttpRequest=class {
    responseText='';status=0;timeout=0;headers={};
    open(method,url){this.method=method;this.url=url;}
    setRequestHeader(name,value){this.headers[name]=value;}
    getResponseHeader(){return 'text/event-stream; charset=utf-8';}
    send(body){
      this.body=JSON.parse(body);request=this;
      for(const chunk of chunks){this.responseText+=chunk;this.onprogress();}
      this.status=200;this.onload();
    }
    abort(){this.onabort?.();}
  };
  const received=[];
  try {
    const result=await api.streamChat('session-token',[{role:'user',content:'Hello'}],7,new AbortController().signal,text=>received.push(text));
    assert.equal(request.url,'https://padi.test/v1/chat');
    assert.equal(request.method,'POST');
    assert.equal(request.headers.Authorization,'Bearer session-token');
    assert.equal(request.body.delivery,'text');assert.equal(request.body.stream,true);
    assert.deepEqual(received,['Hello ','there.']);
    assert.deepEqual(result,{reply:'Hello there.',memory_revision:7});
    assert.equal(Object.hasOwn(request.body,'greeting'),false);
    await api.streamChat('session-token',[{role:'user',content:'Hi'}],7,new AbortController().signal,()=>{},'en-NG');
    assert.equal(request.body.greeting,true);
    assert.equal(request.body.language,'en-NG');
  } finally {global.XMLHttpRequest=previous;}
});

test('unfinished streamed text is never resolved as a completed response',async()=>{
  const previous=global.XMLHttpRequest;
  try {
    for(const ending of ['', 'event: error\ndata: {"error":"incomplete_provider_response","message":"Response interrupted before it finished."}\n\n']) {
      global.XMLHttpRequest=class {
        responseText='';status=200;
        open(){} setRequestHeader(){} getResponseHeader(){return 'text/event-stream';}
        send(){
          this.responseText='event: delta\ndata: {"text":"That’s great news—"}\n\n'+ending;
          this.onprogress?.();this.onload?.();
        }
        abort(){this.onabort?.();}
      };
      const drafts=[];
      await assert.rejects(api.streamChat('token',[{role:'user',content:'PADI, I bought a new phone today.'}],0,new AbortController().signal,delta=>drafts.push(delta)),/complete|interrupted/);
      assert.deepEqual(drafts,['That’s great news—']);
    }
  }finally{global.XMLHttpRequest=previous;}
});
