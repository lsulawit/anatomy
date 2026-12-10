// Generated release identifier. Edit scripts/sw-template.js and rebuild with npm run prepare:offline.
const RELEASE = '71300c2944916e8a302c4f2c';
const inWorker = typeof ServiceWorkerGlobalScope !== 'undefined' && globalThis instanceof ServiceWorkerGlobalScope;

// Also imported by the settings panel. Every URL stays within the Pages project subdirectory.
let registrationPromise;
export async function registerOffline() {
  if (!globalThis.navigator?.serviceWorker || !globalThis.isSecureContext) {
    throw new Error('Offline mode requires HTTPS or localhost and service worker support.');
  }
  if (!registrationPromise) {
    registrationPromise = (async () => {
      await navigator.serviceWorker.register(new URL('./sw.js', import.meta.url), {type:'module', scope:'./'});
      const registration = await navigator.serviceWorker.ready;
      // The first page may fetch geometry before its newly installed worker takes control.
      const warm = () => {
        const urls = performance.getEntriesByType('resource').map(e => e.name).filter(u => /\/models\/.*\.glb(?:\?|$)/i.test(u));
        if (urls.length) registration.active?.postMessage({type:'WARM_URLS', urls});
      };
      warm();
      if (!navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', warm, {once:true});
      return registration;
    })().catch(error => {registrationPromise = undefined; throw error;});
  }
  return registrationPromise;
}

async function askWorker(type, onProgress) {
  const registration = await registerOffline();
  const worker = registration.active;
  if (!worker) throw new Error('The offline worker is starting.');
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    let timer;
    const finish = (callback, value) => {clearTimeout(timer);channel.port1.close();callback(value);};
    const refresh = () => {clearTimeout(timer);timer = setTimeout(() => finish(reject, new Error('The offline worker stopped responding. Open the page and retry.')), 120000);};
    channel.port1.onmessage = ({data}) => {
      refresh();
      if (data.type === 'OFFLINE_PROGRESS') {if (typeof onProgress === 'function') onProgress(data);}
      if (data.type === 'OFFLINE_READY' || data.type === 'OFFLINE_STATUS') finish(resolve, data);
      if (data.type === 'OFFLINE_ERROR') finish(reject, new Error(data.message || 'The offline download could not finish.'));
    };
    refresh();
    worker.postMessage({type}, [channel.port2]);
  });
}

export const downloadAllOffline = onProgress => askWorker('DOWNLOAD_ALL', onProgress);
export const offlineStatus = () => askWorker('CACHE_STATUS');

if (inWorker) {
  const base = self.registration.scope;
  const scopePrefix = 'lucky-anatomy:' + new URL(base).pathname + ':';
  const cacheName = scopePrefix + RELEASE;
  const absolute = path => new URL(path, base).href;
  const indexURL = absolute('cache-index.json');
  const running = new Map();
  const listeners = new Set();
  let downloading, indexed;

  function assertOK(response) {
    if (!response.ok || response.status !== 200 || response.type === 'opaque') throw Error('Offline asset is unavailable.');
    if (response.redirected && !response.url.startsWith(base)) throw Error('Please open the site online to renew access.');
    return response;
  }

  async function getIndex(cache) {
    if (!indexed) {
      indexed = (async () => {
        let response = await cache.match(indexURL);
        if (!response) {
          response = assertOK(await fetch(indexURL, {cache:'reload', credentials:'same-origin'}));
          const parsed = await response.clone().json();
          if (parsed.version !== RELEASE) throw Error('New version is being deployed. Please reload and try again.');
          await cache.put(indexURL, response.clone());
        }
        const data = await response.json();
        if (data.version !== RELEASE) throw Error('Cache index does not match this release.');
        data.byURL = new Map(data.files.map(f => [absolute(f.path), f]));
        return data;
      })().catch(error => {indexed = undefined; throw error;});
    }
    return indexed;
  }

  // A full GET is validated before entering Cache Storage. Repeated and concurrent downloads share one request.
  async function loadEntry(cache, entry, requireStorage = true) {
    const url = absolute(entry.path);
    const hit = await cache.match(url);
    if (hit) return hit;
    if (!running.has(url)) {
      const promise = (async () => {
        const response = assertOK(await fetch(url, {cache:'reload', credentials:'same-origin'}));
        const bytes = await response.clone().arrayBuffer();
        if (bytes.byteLength !== entry.bytes) throw Error('Incomplete file: ' + entry.path);
        const checksum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2,'0')).join('');
        if (checksum !== entry.sha256) throw Error('The release changed during download. Reopen online and retry.');
        let storeError;
        try {await cache.put(url, response.clone());} catch(error) {storeError = error;}
        return {response, storeError};
      })();
      running.set(url, promise);
      promise.then(() => running.delete(url), () => running.delete(url));
    }
    const result = await running.get(url);
    if (result.storeError && requireStorage) throw result.storeError;
    return result.response.clone();
  }

  async function status(cache, index) {
    const cachedURLs = new Set((await cache.keys()).map(request => request.url));
    let completed = 0, bytes = 0;
    for (const entry of index.files) {
      if (cachedURLs.has(absolute(entry.path))) {completed++;bytes += entry.bytes;}
    }
    return {release:RELEASE, completed, cached:completed, total:index.files.length, bytes, totalBytes:index.bytes};
  }

  self.addEventListener('install', event => {
    event.waitUntil((async () => {
      const cache = await caches.open(cacheName);
      const index = await getIndex(cache);
      const shell = index.files.filter(f => f.shell);
      // Limit parallel transfers to avoid memory spikes on iPad during initial activation.
      for (let i=0;i<shell.length;i+=4) await Promise.all(shell.slice(i,i+4).map(f => loadEntry(cache,f)));
      const workerURL = absolute('sw.js');
      await cache.put(workerURL, assertOK(await fetch(workerURL, {cache:'reload', credentials:'same-origin'})));
    })());
  });

  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      for (const name of await caches.keys()) if (name.startsWith(scopePrefix) && name !== cacheName) await caches.delete(name);
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(base) || req.headers.has('Range')) return;
    if (req.url.startsWith(absolute('api/'))) return;
    event.respondWith((async () => {
      const cache = await caches.open(cacheName), url = new URL(req.url);
      url.search = ''; url.hash = '';
      if (url.href === indexURL || url.href === absolute('sw.js')) return await cache.match(url.href) || fetch(req);
      const index = await getIndex(cache);
      // Both ./ and ./index.html work at root and at /repository-name/.
      const entry = index.byURL.get(url.href === base ? absolute('index.html') : url.href);
      if (!entry) return fetch(req);
      try {return await loadEntry(cache, entry, false);} catch (error) {
        // Missing offline model is a controlled load error. Never persist HTML as geometry.
        return new Response(String(error.message), {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
  });

  function broadcast(value) {for (const target of listeners) try {target.postMessage(value);} catch {listeners.delete(target);}}
  self.addEventListener('message', event => {
    const msg = event.data || {};
    const target = event.ports[0] || event.source;
    if (!['DOWNLOAD_ALL','WARM_URLS','CACHE_STATUS'].includes(msg.type)) return;
    event.waitUntil((async () => {
      const cache = await caches.open(cacheName), index = await getIndex(cache);
      if (msg.type === 'WARM_URLS') {
        const urls = Array.isArray(msg.urls) ? msg.urls.slice(0,200) : [];
        for (const raw of new Set(urls)) {
          let uri;
          try {uri = new URL(raw,base);uri.search='';uri.hash='';} catch {continue;}
          const entry = index.byURL.get(uri.href);
          if (entry && !entry.shell) await loadEntry(cache,entry,false).catch(() => undefined);
        }
        return;
      }
      if (msg.type === 'CACHE_STATUS') {target?.postMessage({type:'OFFLINE_STATUS',...await status(cache,index)});return;}
      if (target) listeners.add(target);
      if (!downloading) {
        downloading = (async () => {
          const state = await status(cache,index);
          broadcast({type:'OFFLINE_PROGRESS',...state});
          for (const entry of index.files) {
            if (!await cache.match(absolute(entry.path))) {
              await loadEntry(cache, entry);
              state.completed++;state.bytes += entry.bytes;
              broadcast({type:'OFFLINE_PROGRESS',...state});
            }
          }
          broadcast({type:'OFFLINE_READY',...await status(cache,index)});
        })().catch(error => broadcast({type:'OFFLINE_ERROR',message:error?.name==='QuotaExceededError'?'Device storage is full. Existing downloads were kept.':String(error.message)}))
          .finally(() => {downloading = undefined;listeners.clear();});
      }
      await downloading;
    })().catch(error => target?.postMessage({type:'OFFLINE_ERROR',message:String(error.message)})));
  });
}
