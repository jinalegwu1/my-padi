/** Existing authenticated HTTP transport is supplied by the app. */
function createConversationAPI(API_URL, APIError, requestJSON) {
  function chatBody(messages, memoryRevision, greetingLanguage) {
    return {
      messages,
      memory_revision: memoryRevision,
      delivery: 'text',
      ...(greetingLanguage !== undefined && { greeting: true }),
      ...(greetingLanguage && { language: greetingLanguage }),
    };
  }

  function sendChat(token, messages, memoryRevision = 0, signal, greetingLanguage) {
    return requestJSON('/v1/chat', chatBody(messages, memoryRevision, greetingLanguage), {
      token,
      timeoutMs: 155_000,
      signal,
    });
  }

  /** @param {(delta: string) => void} onText
   * @returns {Promise<{reply: string, memory_revision: number}>} */
  function streamChat(token, messages, memoryRevision, signal, onText, greetingLanguage) {
    return new Promise((resolve, reject) => {
      if (!API_URL) {
        reject(new Error('The PADI backend address is not configured in this app build.'));
        return;
      }
      if (signal.aborted) {
        reject(Object.assign(new Error('Cancelled'), {
          name: 'AbortError'
        }));
        return;
      }
      const xhr = new XMLHttpRequest();
      let settled = false;
      let readOffset = 0;
      let buffered = '';
      let eventName = '';
      let eventData = [];
      let reply = '';
      let completed = null;
      const finish = error => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        signal.removeEventListener('abort', abort);
        xhr.onload = xhr.onerror = xhr.onabort = xhr.ontimeout = xhr.onprogress = null;
        if (error) reject(error);else if (completed) resolve(completed);else reject(new Error('PADI ended the streamed response before it was complete.'));
      };
      const abort = () => xhr.abort();
      const timeout = setTimeout(() => xhr.abort(), 155_000);
      const failFromBody = (raw, status) => {
        let payload = {};
        try {
          payload = JSON.parse(raw);
        } catch {/* use the standard message */}
        finish(new APIError(typeof payload.message === 'string' ? payload.message : 'PADI could not get a response right now. Please try again.', status, typeof payload.error === 'string' ? payload.error : 'provider_unavailable'));
      };
      const dispatch = () => {
        if (!eventName || eventData.length === 0) {
          eventName = '';
          eventData = [];
          return;
        }
        const name = eventName;
        const raw = eventData.join('\n');
        eventName = '';
        eventData = [];
        let data;
        try {
          data = JSON.parse(raw);
        } catch {
          throw new Error('PADI returned an invalid streamed response.');
        }
        if (!data || typeof data !== 'object') throw new Error('PADI returned an invalid streamed response.');
        const value = data;
        if (name === 'delta') {
          if (typeof value.text !== 'string' || !value.text) throw new Error('PADI returned invalid streamed text.');
          reply += value.text;
          if (reply.length > 200_000) throw new Error('PADI returned an oversized streamed response.');
          onText(value.text);
        } else if (name === 'error') {
          throw new APIError(typeof value.message === 'string' ? value.message : 'PADI could not get a response right now. Please try again.', 502, typeof value.error === 'string' ? value.error : 'provider_unavailable');
        } else if (name === 'done') {
          if (typeof value.reply !== 'string' || value.reply !== reply || !Number.isSafeInteger(value.memory_revision) || Number(value.memory_revision) < 0) {
            throw new Error('PADI returned an invalid completed response.');
          }
          completed = {
            reply: value.reply,
            memory_revision: Number(value.memory_revision)
          };
        } else {
          throw new Error('PADI returned an unsupported streamed event.');
        }
      };
      const consume = chunk => {
        buffered += chunk;
        let newline = buffered.indexOf('\n');
        while (newline >= 0) {
          const line = buffered.slice(0, newline).replace(/\r$/, '');
          buffered = buffered.slice(newline + 1);
          if (!line) dispatch();else if (line.startsWith('event:')) eventName = line.slice(6).trim();else if (line.startsWith('data:')) eventData.push(line.slice(5).trimStart());
          newline = buffered.indexOf('\n');
        }
      };
      const readProgress = () => {
        if (settled) return;
        try {
          const raw = xhr.responseText.slice(readOffset);
          readOffset = xhr.responseText.length;
          consume(raw);
        } catch (error) {
          finish(error instanceof Error ? error : new Error('PADI returned an invalid streamed response.'));
          xhr.abort();
        }
      };
      xhr.open('POST', `${API_URL}/v1/chat`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.timeout = 155_000;
      xhr.onprogress = readProgress;
      xhr.onerror = () => finish(new Error('The chat connection was interrupted. Please try again.'));
      xhr.ontimeout = () => finish(new Error('PADI took too long to respond. Please try again.'));
      xhr.onabort = () => finish(Object.assign(new Error('Cancelled'), {
        name: 'AbortError'
      }));
      xhr.onload = () => {
        if (settled) return;
        if (xhr.status < 200 || xhr.status >= 300) {
          failFromBody(xhr.responseText, xhr.status);
          return;
        }
        if (!xhr.getResponseHeader('Content-Type')?.toLowerCase().includes('text/event-stream')) {
          finish(new Error('PADI did not return a streamed response.'));
          return;
        }
        try {
          readProgress();
          if (buffered) {
            const line = buffered.replace(/\r$/, '');
            buffered = '';
            if (line.startsWith('data:')) eventData.push(line.slice(5).trimStart());else if (line.startsWith('event:')) eventName = line.slice(6).trim();
          }
          dispatch();
          if (completed && completed.reply.trim()) finish();else finish(new Error('PADI ended the streamed response before it was complete.'));
        } catch (error) {
          finish(error instanceof Error ? error : new Error('PADI returned an invalid streamed response.'));
        }
      };
      signal.addEventListener('abort', abort, {
        once: true
      });
      try {
        xhr.send(JSON.stringify({ ...chatBody(messages, memoryRevision, greetingLanguage), stream: true }));
      } catch (error) {
        finish(error instanceof Error ? error : new Error('The chat request could not be sent.'));
      }
    });
  }
  return { sendChat, streamChat };
}

module.exports = { createConversationAPI };
