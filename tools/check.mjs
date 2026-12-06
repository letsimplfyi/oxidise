import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const html=readFileSync('dist/index.html','utf8');
assert(!/<style\b|\s(?:style|on\w+)\s*=|<script\b(?![^>]*\bsrc=)|(?:src|href)=["'](?:[\w+.-]+:|\/\/)/i.test(html),'Inline code, style or external host in shell');
for(const [,path] of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g))assert(existsSync('dist'+path),path);
assert.equal(readFileSync('dist/_headers','utf8'),readFileSync('node_modules/@letsimplfyi/brand/public/_headers','utf8'));
const sw=readFileSync('dist/sw.js','utf8');assert(!sw.includes('__VERSION__'));for(const f of JSON.parse(sw.match(/FILES=(\[.*?\]);/)[1]))assert(existsSync('dist'+f),f);
console.log('Built shell, precache and upstream security headers verified.');
