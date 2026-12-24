import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url';import {build} from 'esbuild'
// Bundle the pure SDK address module unchanged, omitting the WASM prover.
// Fail the build if a dependency update moves the region.
const source=readFileSync(fileURLToPath(import.meta.resolve('@anomaorg/anoma-app-sdk')),'utf8')
const module=source.match(/\/\/#region src\/keys\/payAddress.ts([\s\S]+?)\/\/#endregion/)
if(!module)throw Error('SDK changed. Re-audit the address module.')
await build({entryPoints:['app.js'],outfile:'desk.js',bundle:true,minify:true,platform:'browser',
 banner:{js:'/*! QuietRoll | Anoma App SDK 2.0.1 address module | See NOTICES.txt */'},
 plugins:[{name:'address-only',setup(b){
 b.onResolve({filter:/^@anomaorg\/anoma-app-sdk$/},()=>({path:'payAddress',namespace:'local'}))
 b.onLoad({filter:/.*/,namespace:'local'},()=>({contents:'import bs58 from "bs58";import CRC32 from "crc-32";\n'+module[1]+'\nexport {isValidPayAddress,decodePayAddress,encodePayAddress}',resolveDir:process.cwd()}))
 }}]})
writeFileSync('NOTICES.txt',['@anomaorg/anoma-app-sdk','base-x','bs58','crc-32'].map(n=>n+'\n'+readFileSync('node_modules/'+n+'/LICENSE'+(n==='base-x'?'.md':''),'utf8')).join('\n\n'))

// Publish the matching client and stylesheet even when a returning browser caches an older version.
import {createHash} from 'node:crypto'
const html=readFileSync('index.html','utf8').replace(/"(desk\.js|style\.css)(?:\?v=[a-f0-9]+)?"/g,(_,name)=>{
 const id=createHash('sha256').update(readFileSync(name)).digest('hex').slice(0,12)
 return '"'+name+'?v='+id+'"'
})
writeFileSync('index.html',html)
