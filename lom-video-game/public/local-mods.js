const imageTypes=/\.(?:png|jpe?g|webp|gif|avif|svg|ico)$/i;
const exactTextAttributes=['alt','title','aria-label','aria-description','data-tooltip'];
const excluded='script,style,textarea,[contenteditable],.mods-panel,[data-act="mods"]';

const relativePath=path=>typeof path==='string'&&!path.includes('\\')&&
  path.split('/').every(part=>part&&part!=='.'&&part!=='..');
const rootModId='$folder';
const heroArtVariant=/^assets\/hero-(?:wide|portrait)\//;
const backgroundImages=slide=>typeof slide==='string'?[slide]:[slide?.image,slide?.fallback].filter(path=>path!==undefined);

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
    const warn=message=>errors.push(id+' · '+message);
    const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
    const image=path=>relativePath(path)&&imageTypes.test(path)&&files.get(path)?.size?files.get(path):undefined;
    const readObject=async path=>{
      try {
        const value=JSON.parse(await files.get(path).text());
        if (object(value)) return value;
      } catch { /* Report the file and load the remaining entries. */ }
      warn(path+' must contain a JSON object.');
      return {};
    };
    const info=await readObject('mod.json');
    const name=typeof info.name==='string'?info.name.trim():'';
    const icon=image(info.icon)??[...files.keys()].filter(path=>/^mod_icon\./i.test(path)).map(image).find(Boolean);
    if (!icon) warn('Missing mod icon'+(typeof info.icon==='string'?': '+info.icon:'.'));
    const text=new Map();
    if (files.has('text.json')) for (const [key,value] of Object.entries(await readObject('text.json'))) {
      if (key.trim()&&typeof value==='string') text.set(key,value);
      else warn('Invalid text replacement for "'+key+'".');
    }
    const art=new Map();
    for (const [path,file] of files) {
      if (!/^(art|assets)\//.test(path)||!image(path)) continue;
      art.set(path,file);
      if (path.startsWith('assets/')) {
        const route=path.replace(imageTypes,'');
        if (art.has(route)) warn('More than one image replaces '+route+'.');
        else art.set(route,file);
      }
    }
    if (object(info.replacements)) for (const [route,source] of Object.entries(info.replacements)) {
      if (!relativePath(route)||!(/^(art|assets)\//.test(route))||/[?#]/.test(route)||
          !relativePath(source)||!imageTypes.test(source)) {
        warn('Invalid image replacement for '+route+'.');
      } else if (image(source)) art.set(route,image(source));
      else if (!heroArtVariant.test(route)) warn('Missing image for '+route+': '+source+'.');
    }
    else if (info.replacements!==undefined) warn('replacements must map game image paths to local images.');
    const backgrounds=key=>{
      const slides=info[key]??[];
      if (!Array.isArray(slides)) {
        warn(key+' must be a list of local images.');
        return [];
      }
      return slides.flatMap((slide,index)=>{
        const file=backgroundImages(slide).map(image).find(Boolean);
        if (!file) warn('Missing or invalid image in '+key+' at position '+(index+1)+'.');
        return file?[file]:[];
      });
    };
    mods.push({id,name:name&&name.length<=100?name:id===rootModId?'Local Mod':id,icon,text,art,
      menuBackgrounds:backgrounds('menuBackgrounds'),menuBackgroundsMobile:backgrounds('menuBackgroundsMobile')});
  }
  return {mods,errors};
}

export async function readModFolder(handle) {
  const files=[],errors=[];
  async function readFile(entry,path) {
    try { files.push([path,await entry.getFile()]); }
    catch {
      errors.push(path+' could not be opened.');
      if (path.endsWith('/mod.json')||path==='mod.json') files.push([path,new Blob()]);
    }
  }
  async function walk(folder,prefix) {
    for await (const entry of folder.values()) {
      const path=prefix+entry.name;
      if (entry.kind==='directory'&&!entry.name.startsWith('.')) {
        await walk(entry,path+'/').catch(()=>{ errors.push(path+' could not be opened.'); });
      }
      else if (entry.kind==='file'&&imageTypes.test(entry.name)) await readFile(entry,path);
    }
  }
  async function readMod(folder,prefix) {
    const manifest=await folder.getFileHandle('mod.json').catch(()=>null);
    if (!manifest) return false;
    await readFile(manifest,prefix+'mod.json');
    const file=files.at(-1)[1];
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
      if (entry.kind==='file'&&['text.json','mod_icon.png','mod_icon.webp','mod_icon.jpg'].includes(entry.name.toLowerCase())) await readFile(entry,prefix+entry.name);
      else if (entry.kind==='directory'&&['art','assets'].includes(entry.name)) {
        const path=prefix+entry.name+'/';
        await walk(entry,path).catch(()=>{ errors.push(path+' could not be opened.'); });
      }
    }
    return true;
  }
  if (!await readMod(handle,'')) {
    for await (const folder of handle.values()) {
      if (folder.kind==='directory'&&!folder.name.startsWith('.')) await readMod(folder,folder.name+'/');
    }
  }
  const library=await readModLibrary(files);
  return {...library,errors:[...errors,...library.errors]};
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
  const originals=new WeakMap(),invalidFiles=new WeakSet(),modImages=new WeakMap();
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
    const file=[assetFile(path),fallback!==path?assetFile(fallback):null].find(candidate=>candidate&&!invalidFiles.has(candidate));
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
      const path=node.dataset.modImage??source, fallback=node.dataset.modBaseImage??source;
      const replacement=[assetFile(path),assetFile(fallback)].find(file=>file&&!invalidFiles.has(file));
      const candidate=replacement?fileURL(replacement):source;
      if (replacement) modImages.set(node,replacement);
      else modImages.delete(node);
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
  area.addEventListener('error',event=>{
    const node=event.target, file=modImages.get(node);
    if (file&&(!node.currentSrc||node.currentSrc===urls.get(file))) {
      invalidFiles.add(file);
      replace(node);
    }
  },true);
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
