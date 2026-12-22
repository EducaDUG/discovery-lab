
/* Run with Node.js and sharp 0.35.6. From this folder, node render.cjs
   Optional arguments are scene keys, --stills to skip the GIFs, or --assets to generate layers only. */
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path')
const {scenes,pieces,backdrops,svg}=require('./art.cjs')
process.chdir(path.resolve(__dirname,'..'))
for(let folder of ['loops','stills','layers','habitats','vectors']) fs.mkdirSync(folder,{recursive:true})
const img=s=>sharp(Buffer.from(s))
sharp.cache(false);sharp.concurrency(3)
async function main(){
 const args=process.argv.slice(2)
 for(const [key,[content,box]] of Object.entries(pieces)){
    let [, ,w,h]=box,k=w>200?2:4
    let s=svg(content,w*k,h*k,box.join(' '))
    fs.writeFileSync('vectors/'+key+'.svg',s)
    await img(s).png().toFile('layers/'+key+'.png')
 }
 for(const [key,b] of Object.entries(backdrops))await img(svg(b,1920,1080,'0 0 960 540')).png().toFile('habitats/'+key+'.png')
 if(args.includes('--assets'))return
 for(let [key,n,poster,render] of scenes){
    if(args.some(a=>!a.startsWith('--'))&&!args.includes(key))continue
    await img(svg(render(poster),1920,1080,'0 0 960 540')).png().toFile(`stills/${key}.png`)
    if(args.includes('--stills'))continue
    const W=864,H=486,buf=Buffer.alloc(W*H*3*n)
    let start=Date.now()
    for(let f=0;f<n;f++){
       let data=await img(svg(render(f/n),W,H,'0 0 960 540')).removeAlpha().raw().toBuffer()
       if(data.length!==W*H*3)throw Error('Frame size error')
       data.copy(buf,f*W*H*3)
    }
    let out=await sharp(buf,{raw:{width:W,height:H*n,channels:3,pageHeight:H}}).gif({delay:Array(n).fill(60),loop:0,dither:0,effort:3,colours:256,interPaletteMaxError:220,interFrameMaxError:4}).toFile(`loops/${key}.gif`)
    console.log(key,out.size,'bytes',(Date.now()-start)/1000,'seconds')
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})

