import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
async function main(){
 const loader=new GLTFLoader(), out={}
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(), root=new T.Group()
 const light=new T.DirectionalLight(0xfff1ce,2.55)
 light.position.set(9,21,10)
 light.castShadow=true
 Object.assign(light.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:55})
 light.shadow.mapSize.set(2048,2048)
 light.shadow.bias=-.0003
 light.shadow.normalBias=.018
 const rim=new T.DirectionalLight(0x9cdeff,1.4)
 rim.position.set(-12,10,-15)
 scene.add(root,light,rim,new T.HemisphereLight(0xfff6ff,0xc3adbc,1.54))
 const cache=new Map()
 async function add(name,x=0,y=0,z=0,scale=1,angle=0){
  if(!cache.has(name))cache.set(name,(await loader.loadAsync('/'+name+'.glb')).scene)
  const obj=cache.get(name).clone()
  obj.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true}})
  obj.rotation.y=angle
  obj.position.set(x,y,z)
  obj.scale.setScalar(scale)
  root.add(obj)
  return obj
 }
 function render(id,w,angle,height) {
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,150)
  cam.position.set(Math.sin(angle)*40,height,Math.cos(angle)*40)
  cam.lookAt(0,0,0)
  cam.updateMatrixWorld()
  root.updateMatrixWorld(true)
  const box=new T.Box3(),pt=new T.Vector3()
  root.traverse(m=>{if(m.isMesh){const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++)box.expandByPoint(pt.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse))}})
  const size=box.getSize(pt)
  const h=Math.ceil(w*size.y/size.x)
  Object.assign(cam,{left:box.min.x-.07,right:box.max.x+.07,bottom:box.min.y-.07,top:box.max.y+.07})
  cam.updateProjectionMatrix()
  renderer.setSize(w,h);renderer.render(scene,cam)
  out[id]=renderer.domElement.toDataURL('image/webp',.94)
  root.clear()
 }
 for(const [n,c] of ['#d84b33','#fff4cb','#479bd2','#f5ad2c'].entries()){
  const b=await add(['ship-large','ship-medium','ship-large','ship-medium'][n])
  b.traverse(m=>{if(m.isMesh&&m.name.includes('sail')){
    const g=m.geometry.clone(),uv=g.attributes.uv, colors=[]
    for(let i=0;i<uv.count;i++){
     const col=new T.Color(uv.getX(i)<.65?c:'#703b27').multiplyScalar(1.12-2.6*(uv.getY(i)-.775))
     colors.push(col.r,col.g,col.b)
    }
    m.material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.geometry=g
  }})
  render('boat'+n,n===0?920:410,-.98,18)
 }
 await add('patch-sand',0,0,0,.95)
 await add('patch-grass',0,.07,0,1.12)
 await add('palm-detailed-bend',-1,.15,0,1.35,.1)
 await add('palm-detailed-bend',1,.15,0,.96,3)
 await add('rocks-sand-b',-.3,.26,1.4,.7)
 render('isle',430,.35,32)
 await add('patch-sand',0,0,0,1.42)
 await add('patch-grass',0,.15,0,1.7)
 await add('tower-complete-large',.25,.45,-.65,.84)
 await add('tower-complete-small',2.4,.4,.68,.8)
 await add('palm-detailed-bend',-1.65,.35,.5,1.05,-.32)
 await add('palm-detailed-bend',2,.25,-.8,.76,2)
 await add('structure-platform-dock',-.32,-.42,4.5,1.03,0)
 await add('crate',.6,.94,4.1,.5)
 await add('barrel',-.67,.94,4.6,.56)
 render('port',620,-.73,23)
 return out
}
window.renders=main()
