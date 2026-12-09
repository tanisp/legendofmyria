const imageTypes=/\.(?:png|jpe?g|webp|gif|avif|svg|ico)$/i;
const exactTextAttributes=['alt','title','aria-label','aria-description','data-tooltip'];
const excluded='script,style,textarea,[contenteditable],.mods-panel,[data-act="mods"]';

const relativePath=path=>typeof path==='string'&&!path.includes('\\')&&
  path.split('/').every(part=>part&&part!=='.'&&part!=='..');
const rootModId='$folder';
const heroArtVariant=/^assets\/hero-(?:wide|portrait)\//;
const backgroundImages=slide=>typeof slide==='string'?[slide]:[slide?.image,slide?.fallback];

export async function readModLibrary(entries) {
  const rootMod=entries.some(([path])=>path==='mod.json');
  const folders=new Map();
  if (rootMod) folders.set(rootModId,new Map(entries));
  for (const [path,file] of rootMod?[]:entries) {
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
      if (!name||name.length>100||!relativePath(icon)||!imageTypes.test(icon)||!files.has(icon)) {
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
      if (info.replacements!==undefined) {
        if (!info.replacements||typeof info.replacements!=='object'||Array.isArray(info.replacements)) {
          throw Error('replacements must map game image paths to local images.');
        }
        for (const [route,source] of Object.entries(info.replacements)) {
          if (!relativePath(route)||!(/^(art|assets)\//.test(route))||/[?#]/.test(route)||
              !relativePath(source)||!imageTypes.test(source)||!files.has(source)&&!heroArtVariant.test(route)) {
            throw Error('Invalid image replacement for '+route+'.');
          }
          if (files.has(source)) art.set(route,files.get(source));
        }
      }
      const backgrounds=key=>{
        const slides=info[key]??[];
        if (!Array.isArray(slides)) throw Error(key+' must be a list of local images.');
        return slides.map(slide=>{
          const paths=backgroundImages(slide);
          if (!paths.every(path=>relativePath(path)&&imageTypes.test(path))) throw Error('Invalid image in '+key+'.');
          const file=paths.map(path=>files.get(path)).find(Boolean);
          if (!file) throw Error('Missing image in '+key+'.');
          return file;
        });
      };
      mods.push({id,name,icon:files.get(icon),text:new Map(Object.entries(text)),art,
        menuBackgrounds:backgrounds('menuBackgrounds'),menuBackgroundsMobile:backgrounds('menuBackgroundsMobile')});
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
  async function readMod(folder,prefix) {
    const manifest=await folder.getFileHandle('mod.json').catch(()=>null);
    if (!manifest) return false;
    const file=await manifest.getFile();
    files.push([prefix+'mod.json',file]);
    const info=await file.text().then(JSON.parse).catch(()=>null);
    const backgrounds=Array.isArray(info?.menuBackgrounds)?info.menuBackgrounds:[];
    const mobileBackgrounds=Array.isArray(info?.menuBackgroundsMobile)?info.menuBackgroundsMobile:[];
    const paths=new Set([info?.icon,...Object.values(info?.replacements??{}),...[...backgrounds,...mobileBackgrounds].flatMap(backgroundImages)]
      .filter(path=>relativePath(path)&&imageTypes.test(path)));
    const directories=new Map([['',Promise.resolve(folder)]]);
    function directory(path) {
      if (!directories.has(path)) {
        const split=path.lastIndexOf('/');
        directories.set(path,directory(path.slice(0,Math.max(0,split))).then(parent=>
          parent.getDirectoryHandle(path.slice(split+1))));
      }
      return directories.get(path);
    }
    const referenced=await Promise.all([...paths].map(async path=>{
      try {
        const split=path.lastIndexOf('/');
        const parent=await directory(path.slice(0,Math.max(0,split)));
        const entry=await parent.getFileHandle(path.slice(split+1));
        return [prefix+path,await entry.getFile()];
      } catch { return null; } // The manifest parser reports missing files.
    }));
    files.push(...referenced.filter(Boolean));
    for await (const entry of folder.values()) {
      if (entry.kind==='file'&&entry.name==='text.json') files.push([prefix+entry.name,await entry.getFile()]);
      else if (entry.kind==='directory'&&['art','assets'].includes(entry.name)) await walk(entry,prefix+entry.name+'/');
    }
    return true;
  }
  if (!await readMod(handle,'')) {
    for await (const folder of handle.values()) {
      if (folder.kind==='directory'&&!folder.name.startsWith('.')) await readMod(folder,folder.name+'/');
    }
  }
  return readModLibrary(files);
}

let database;
function openModLibrary() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open(new URLSearchParams(location.search).get('server')==='lom'?'lom-host:myria-local-mods':'myria-local-mods',1);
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
  let art=new Map(),text=new Map(),urls=new Map(),menuMod;
  const originals=new WeakMap();
  const area=document.body;
  function fileURL(file) {
    if (!urls.has(file)) urls.set(file,URL.createObjectURL(file));
    return urls.get(file);
  }
  function assetFile(path) {
    if (!path||!art.size) return undefined;
    const url=new URL(path,document.baseURI);
    if (url.origin!==location.origin||!url.pathname.startsWith(gameBase+'/')) return undefined;
    try { return art.get(decodeURIComponent(url.pathname.slice(gameBase.length+1))); }
    catch { return undefined; }
  }
  function assetURL(path,fallback=path,shipped=fallback) {
    const file=assetFile(path)??(fallback!==path?assetFile(fallback):undefined);
    return file?fileURL(file):shipped;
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
      const candidate=assetURL(node.dataset.modImage??source,node.dataset.modBaseImage??source,source);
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
    menuMod=mods.findLast(mod=>mod.menuBackgrounds.length||mod.menuBackgroundsMobile.length);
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
  function menuBackgrounds(mobile) {
    if (!menuMod) return [];
    const slides=mobile&&menuMod.menuBackgroundsMobile.length?menuMod.menuBackgroundsMobile:menuMod.menuBackgrounds;
    return slides.map(fileURL);
  }
  return {apply,release,assetURL,fileURL,menuBackgrounds};
}
