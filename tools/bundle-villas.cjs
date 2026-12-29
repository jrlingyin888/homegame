// Rebuild the offline house showroom. Share the town's mesh primitives and
// wardrobe without starting the simulation or opening a save.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const encode=name=>fs.readFileSync(path.join(root,name)).toString('base64');
const local=name=>read('preview/town/villas/'+name);
const town=read('scene.js');
function slice(from,to){
  const a=town.indexOf(from), b=town.indexOf(to,a+1);
  if(a<0||b<0)throw Error('Town primitives have changed. Check '+from);
  return town.slice(a,b);
}
const kit=slice('    const pi = Math.PI','    const world =')+slice('    const opaque =','    const light = ');
const scripts=['vendor/three.min.js','vendor/gltf-loader.js','character.js'].map(read);
scripts.push(read('school/stairways.js'),local('models.js')+'\n(function(){ const T=THREE;'+kit+'window.buildVilla=window.makePlanBuilder({T,C,pi,tau,V,geom,part,group,piece,box,cyl,oval,twig,flower,leaf,rosette,bake});})();',local('tour.js'));
let html=local('page.html.in')
 .replace('/* style */',()=>local('style.css'))
 .replace(/THUMB_(mint|peach|sky)/g,(_,s)=>'data:image/jpeg;base64,'+encode('preview/town/homes/'+s+'.jpg'))
 .replace('<!-- scripts -->',()=>'<script id="xiaoman-asset" type="application/octet-stream">'+encode('assets/xiaoman-wardrobe.glb')+'</script>\n'+scripts.map(js=>'<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n')+'\n<!-- '+read('vendor/three.LICENSE')+' -->');
const file=path.join(root,'release','小满的家·三套新户型.html');
fs.mkdirSync(path.dirname(file),{recursive:true});
fs.writeFileSync(file,html);
console.log(file,(Buffer.byteLength(html)/1048576).toFixed(1)+' MB');
