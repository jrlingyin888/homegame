const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const image=file=>'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets',file)).toString('base64');
const variant=process.argv.includes('--school')?'school':process.argv.includes('--variant-2d')?'2d':process.argv.includes('--variant-c')?'c':'original';
const releases=variant==='school'
  ? [['index.html','小满的生活小镇.html']]
  : variant==='2d'
  ? [['index.html','小满绘本版试玩.html']]
  : variant==='c'
  ? [['index.html','小满 C 版试玩.html'],['character-preview.html','小满 C 版动作预览.html']]
  : [['index.html','小满的院子.html'],['character-preview.html','小满的动作预览.html']];
fs.mkdirSync(path.join(root,'release'),{recursive:true});
for(const [entry,output] of releases){
  let html=read(entry);
  if(variant==='school')require('./bundle-seasons.cjs');
  if(variant!=='school'){
    html=html.replace(/<!--school-->[\s\S]*?<!--\/school-->/g,'').replace(' data-variant="school"','');
  }
  html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>');
  if(variant==='2d'){
    html=html.replace(/<body(?=[\s>])/,'<body data-variant="2d"')
      .replace('<title>小满的院子｜三顿饭的成长故事','<title>小满的院子｜绘本版试玩')
      .replace('<script src="vendor/gltf-loader.js"></script><script src="character.js"></script>',
        '<script src="character-2d.js"></script>');
  }
  if(variant==='c'){
    html=html.replace(/<body(?=[\s>])/,'<body data-variant="c"');
    if(entry==='character-preview.html'){
      html=html.replace('小满的动作图鉴','小满 C 版动作预览')
        .replace('拖动舞台换个角度，或在时间轴上停下来细看。','拖动换角度，或慢放观察脚步、手和家具的接触。')
        .replace('道具、座椅和动物的配合可在游戏场景中查看。','<a href="小满 C 版试玩.html">到院子里试试这些动作</a>')
        .replace('<script src="character-preview.js">','<script src="character-c-fixtures.js"></script><script src="character-preview.js">');
    } else {
      html=html.replace('<title>小满的院子','<title>小满 C 版试玩');
    }
  }
  html=html.replace(/(?:\.\/)?assets\/(supper|yard|welcome|market-goods|market-produce|courtyard-map|campus-map|school-rooms|umbrella)\.webp/g,(_,name)=>image(name+'.webp'));
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>');
  if(variant==='2d'){
    const sprite=JSON.parse(read('assets/xiaoman-2d.json'));
    sprite.image=image('xiaoman-2d.webp');
    html=html.replace(/<body[^>]*>/,tag=>tag+'\n<script id="xiaoman-sprite" type="application/json">'+JSON.stringify(sprite)+'</script>');
  }else{
    const character=fs.readFileSync(path.join(root,'assets',variant==='school'?'xiaoman-wardrobe.glb':variant==='c'?'xiaoman-c.glb':'xiaoman.glb')).toString('base64');
    html=html.replace(/<body[^>]*>/,tag=>tag+'\n<script id="xiaoman-asset" type="application/octet-stream">'+character+'</script>');
  }
  if(variant==='school'){
    html=html.replace(/src="(preview\/town\/homes\/(?:mint|peach|sky)\.jpg)"/g,
      (_,file)=>'src="data:image/jpeg;base64,'+fs.readFileSync(path.join(root,file)).toString('base64')+'"');
    // Both workspaces share the host renderer libraries and school GLB.
    function embed(marker,id,dir,entry){
      const frame=read(dir+entry)
        .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(dir+file)+'</style>')
        .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>'+read(dir+file).replace(/<\/script/gi,'<\\/script')+'\n</script>')
        .replace('src="room.svg"',()=> 'src="data:image/svg+xml;base64,'+Buffer.from(read(dir+'room.svg')).toString('base64')+'"');
      html=html.replace(marker,()=>'<script type="application/json" id="'+id+'">'+JSON.stringify(frame).replace(/</g,'\\u003c')+'</script>');
    }
    embed('<!--clock-frame-->','clock-source','school/','clock-study.html');
    embed('<!--school-frame-->','workshop-source','school/','frame.html');
    embed('<!--fashion-frame-->','fashion-source','school/fashion/','index.html');
  }
  html=html.replace('</html>','<!-- Bundled Three.js license:\n'+read('vendor/three.LICENSE')+'\n-->\n</html>');
  fs.writeFileSync(path.join(root,'release',output),html);
  console.log('离线版已打包：release/'+output+' · '+Math.round(Buffer.byteLength(html)/1024)+' KiB');
}
