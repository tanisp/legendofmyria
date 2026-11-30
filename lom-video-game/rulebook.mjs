import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { Marked } from './vendor/marked-15.0.12.mjs';

const workspaceSource = new URL('../Rulebook 2027.md',import.meta.url);
export const rulebookSource = !existsSync(new URL('./download-assets.json',import.meta.url))&&existsSync(workspaceSource)
  ? workspaceSource : new URL('./content/Rulebook 2027.md',import.meta.url);
const diagrams = new Map([
  ['../TTS%20Assets/2027/TTS_Battlefield_Zenith.png','./art/boards/battlefield.jpg'],
  ['../public/art/boards/battlefield.jpg','./art/boards/battlefield.jpg'],
  ['rulebook-diagrams/first-rewards.svg','./rulebook-assets/first-rewards.svg'],
  ['rulebook-diagrams/intention-after-swap.svg','./rulebook-assets/intention-after-swap.svg']
]);
const referenceLinks = new Map([
  ['../Basic%20Components/Cards_Map/MapA.png','./assets/map-card/A'],
  ['../TTS%20Assets/2027/TTS_Battlefield_Rewards.png','./assets/rewards']
]);
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export async function renderRulebook() {
  const ids = new Set();
  const markdown = new Marked({ renderer:{
    heading({depth,tokens}) {
      const text = this.parser.parseInline(tokens,this.parser.textRenderer);
      const base = text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu,'').replace(/\s+/g,'-');
      let id = base;
      for (let n=1;ids.has(id);n++) id = `${base}-${n}`;
      ids.add(id);
      return `<h${depth} id="${escape(id)}">${this.parser.parseInline(tokens)}</h${depth}>`;
    },
    html({text}) { return escape(text); },
    link({href,tokens}) {
      const label = this.parser.parseInline(tokens);
      const target=href.startsWith('#') ? href : referenceLinks.get(href.replaceAll(' ','%20'));
      return target ? `<a href="${escape(target)}">${label}</a>` : label;
    },
    image({href,text}) {
      const src = diagrams.get(href.replaceAll(' ','%20'));
      return src ? `<img src="${src}" alt="${escape(text)}">` : escape(text);
    }
  }});
  const content = markdown.parse(await readFile(rulebookSource,'utf8'));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>Legend of Myria · 2027 Rulebook</title><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="icon" href="./favicon.ico"><link rel="apple-touch-icon" sizes="180x180" href="./art/reaver-touch.png">
    <link rel="stylesheet" href="./style.css"><link rel="stylesheet" href="./rulebook.css">
    </head><body class="rulebook-reader"><main>${content}</main></body></html>`;
}
