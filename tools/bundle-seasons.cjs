// Standalone design study. Reuse the actual town assets without loading game logic or saves.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(base,f),'utf8');
const local=f=>read('preview/town/seasons/'+f);
const yard=read('scene.js'),house=read('school/garden-homes.js'),villa=read('school/villa.js');
function section(file,from,to){
  const a=file.indexOf(from),b=file.indexOf(to,a+1);
  if(a<0||b<=a)throw Error('Town model has changed around '+from);
  return file.slice(a,b);
}
const geometry=[
  section(yard,'    const pi = Math.PI','    const world ='),
  section(yard,'    const opaque =','    const light = '),
  section(yard,'    function gable(','    if(!villaEnabled){'),
  section(yard,'    function eyes(','    function humanHead('),
  section(yard,'    function cat(','    // In the town the old mat'),

  'const {flowerBox,dormerWindow}=(()=>{const half=pi/2;', section(villa,'    const jade=','    function relative('),
  section(villa,'    function dormerWindow(','    const houses=window'),
  'return {flowerBox,dormerWindow}})();function townhouse(){',
  section(house,'    const pi=Math.PI,cream=','    // The upper-storey cutaway').replace(/else for\(const \[x,y\] of \[\[-\.32,\.157\].*$/m,''),
  "const outside=piece(world);return buildShell('peach');}"
].join('\n');
const scripts=['vendor/three.min.js','vendor/gltf-loader.js','character.js','school/home-layout.js',
  ...['fabric','kit','bottom','top','extras','head','knits','glasses','catalog'].map(n=>'school/fashion/'+n+'.js')].map(read);
scripts.push(local('garden.js').replace('/* geometry */',()=>geometry),local('clock.js'));
// The embedded clock uses the parent's meshes and wardrobe. Do not embed
// another copy of Three.js or of the 3D model in the town.
const shared=['TownPlayer','THREE','XiaomanCharacter','HomeLayout','Catalog','TownTime','Float32Array','Uint16Array','Uint32Array'];
const frame=local('page.html.in').replace('/* css */',()=>local('theme.css')).replace('<!-- scripts -->',()=>
  '<script>for(const k of '+JSON.stringify(shared)+')window[k]=parent[k];TownPlayer.page(document);document.body.classList.add("in-game")</script>\n'+
  scripts.slice(-2).map(body=>'<script>\n'+body.replace(/<\/script/ig,'<\\/script')+'\n</script>').join('\n'));
fs.writeFileSync(path.join(base,'school/clock-study.html'),frame);
const glb=fs.readFileSync(path.join(base,'assets/xiaoman-wardrobe.glb')).toString('base64');
const html=local('page.html.in').replace('/* css */',()=>local('theme.css'))
  .replace('<!-- scripts -->',()=>'<script id="xiaoman-asset" type="application/octet-stream">'+glb+'</script>\n'+
  scripts.map(body=>'<script>\n'+body.replace(/<\/script/ig,'<\\/script')+'\n</script>').join('\n')+'\n<!-- '+read('vendor/three.LICENSE')+' -->');
const out=path.join(base,'release/本地试玩/小满的四季时钟.html');
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log(out);
