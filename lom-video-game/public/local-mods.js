const imageTypes=/\.(?:png|jpe?g|webp|gif|avif|svg|ico)$/i;
const exactTextAttributes=['alt','title','aria-label','aria-description','data-tooltip'];
const excluded='script,style,textarea,[contenteditable],.mods-panel,[data-act="mods"]';

export async function readModLibrary(entries) {
  const folders=new Map();
  for (const [path,file] of entries) {
    const slash=path.indexOf('/');
    if (slash<1) continue;
    const id=path.slice(0,slash);
    if (!folders.has(id)) folders.set(id,new Map());
    folders.get(id).set(path.slice(slash+1),file);
  }
  const mods=[],errors=[];
  for (const [id,files] of [...folders].sort(([a],[b])=>a.localeCompare(b))) {
    if (!files.has('mod.json')) continue;
    try {
      const info=JSON.parse(await files.get('mod.json').text());
      const name=typeof info?.name==='string'?info.name.trim():'';
      const icon=info?.icon;
      if (!name||name.length>100||typeof icon!=='string'||icon.includes('/')||!imageTypes.test(icon)||!files.has(icon)) {
        throw Error('mod.json needs a name and an image filename that exists.');
      }
      const text=files.has('text.json')?JSON.parse(await files.get('text.json').text()):{};
      if (!text||typeof text!=='object'||Array.isArray(text)||
          Object.entries(text).some(([key,value])=>!key.trim()||typeof value!=='string')) {
        throw Error('text.json must map displayed text to replacement text.');
      }
      const art=new Map();
      for (const [path,file] of files) {
        if (!/^(art|assets)\//.test(path)||!imageTypes.test(path)) continue;
        art.set(path,file);
        if (path.startsWith('assets/')) {
          const route=path.replace(imageTypes,'');
          if (art.has(route)) throw Error('More than one image replaces '+route+'.');
          art.set(route,file);
        }
      }
      mods.push({id,name,icon:files.get(icon),text:new Map(Object.entries(text)),art});
    } catch (error) {
      errors.push(id+' · '+(error instanceof SyntaxError?'Invalid JSON.':error.message));
    }
  }
  return {mods,errors};
}

export async function readModFolder(handle) {
  const files=[];
  async function walk(folder,prefix) {
    for await (const entry of folder.values()) {
      const path=prefix+entry.name;
      if (entry.kind==='directory'&&!entry.name.startsWith('.')) await walk(entry,path+'/');
      else if (entry.kind==='file'&&imageTypes.test(entry.name)) files.push([path,await entry.getFile()]);
    }
  }
  for await (const folder of handle.values()) {
    if (folder.kind!=='directory'||folder.name.startsWith('.')) continue;
    const entries=new Map();
    for await (const entry of folder.values()) entries.set(entry.name,entry);
    if (entries.get('mod.json')?.kind!=='file') continue;
    const prefix=folder.name+'/';
    for (const entry of entries.values()) {
      if (entry.kind==='file'&&(entry.name==='mod.json'||entry.name==='text.json'||imageTypes.test(entry.name))) {
        files.push([prefix+entry.name,await entry.getFile()]);
      } else if (entry.kind==='directory'&&['art','assets'].includes(entry.name)) await walk(entry,prefix+entry.name+'/');
    }
  }
  return readModLibrary(files);
}

let database;
function openModLibrary() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('myria-local-mods',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('libraries');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return database;
}

export async function modLibraryPreference(owner,preference) {
  const db=await openModLibrary();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('libraries',preference?'readwrite':'readonly');
    const store=transaction.objectStore('libraries');
    const request=preference?store.put(preference,owner):store.get(owner);
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error);
  });
}

export function localModPresentation(gameBase) {
  let art=new Map(),text=new Map(),urls=new Map();
  const originals=new WeakMap();
  const area=document.body;
  function fileURL(file) {
    if (!urls.has(file)) urls.set(file,URL.createObjectURL(file));
    return urls.get(file);
  }
  function assetURL(path) {
    if (!path||!art.size) return path;
    const url=new URL(path,document.baseURI);
    if (url.origin!==location.origin||!url.pathname.startsWith(gameBase+'/')) return path;
    let key;
    try { key=decodeURIComponent(url.pathname.slice(gameBase.length+1)); } catch { return path; }
    const file=art.get(key);
    return file?fileURL(file):path;
  }
  function replaceText(node,key,current,write) {
    const values=originals.get(node)??new Map();
    const previous=values.get(key);
    const source=previous?.result===current?previous.source:current;
    const replacement=source&&text.get(source.trim());
    const result=replacement===undefined||!source?source:
      source.slice(0,source.length-source.trimStart().length)+replacement+source.slice(source.trimEnd().length);
    if (result!==source) {
      values.set(key,{source,result});
      originals.set(node,values);
    } else values.delete(key);
    if (result!==current) write(result);
  }
  function replace(node) {
    if (node.nodeType===Node.TEXT_NODE) {
      if (!node.parentElement?.closest(excluded)) replaceText(node,'text',node.data,value=>{node.data=value;});
      return;
    }
    if (node.nodeType!==Node.ELEMENT_NODE||node.closest(excluded)) return;
    if (node.tagName==='IMG') {
      const previous=node.dataset.localModImage;
      const source=node.getAttribute('src');
      const candidate=assetURL(source);
      // Preserve src as the catalog identity used by spotlight, hover, and animations.
      if (candidate!==source) {
        const override=candidate+' 1x';
        if (node.getAttribute('srcset')!==override) node.setAttribute('srcset',override);
        node.dataset.localModImage=override;
      } else if (previous) {
        if (node.getAttribute('srcset')===previous) node.removeAttribute('srcset');
        delete node.dataset.localModImage;
      }
    }
    for (const key of exactTextAttributes) {
      if (node.hasAttribute(key)) replaceText(node,key,node.getAttribute(key),value=>node.setAttribute(key,value));
    }
  }
  function replaceTree(node) {
    replace(node);
    if (node.nodeType!==Node.ELEMENT_NODE||node.closest(excluded)) return;
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    for (let child; (child=walker.nextNode());) replace(child);
  }
  const observer=new MutationObserver(records=>{
    for (const record of records) {
      if (record.type==='childList') for (const child of record.addedNodes) replaceTree(child);
      else replace(record.target);
    }
    observer.takeRecords();
  });
  function apply(mods) {
    observer.disconnect();
    art=new Map(mods.flatMap(mod=>[...mod.art]));
    text=new Map(mods.flatMap(mod=>[...mod.text]));
    replaceTree(area);
    if (art.size||text.size) observer.observe(area,{subtree:true,childList:true,characterData:true,
      attributes:true,attributeFilter:['src',...exactTextAttributes]});
  }
  function release() {
    apply([]);
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls=new Map();
  }
  return {apply,release,assetURL,fileURL};
}
