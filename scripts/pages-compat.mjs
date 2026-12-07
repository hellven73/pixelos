import {mkdir,writeFile} from 'node:fs/promises';
for(const [path,target] of [['arcade','https://hellven73.github.io/pixel-arcade/arcade/'],['ai','https://hellven73.github.io/pixel-arcade/ai/']]){
 await mkdir('dist/'+path,{recursive:true});await writeFile('dist/'+path+'/index.html',`<!doctype html><meta charset="utf-8"><title>Pixel application moved</title><a href="${target}">Open application</a><script>location.replace(${JSON.stringify(target)}+location.search+location.hash)</script>`);
}
