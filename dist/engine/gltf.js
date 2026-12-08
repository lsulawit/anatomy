// Reads indexed triangle geometry from glTF 2.0. Atlas build tools expand optional compression offline.
import {composeTRS, identity, multiply} from './math.js';
const components={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const normalScale={5120:127,5121:255,5122:32767,5123:65535,5125:4294967295};
const decoder=new TextDecoder();
function accessor(doc,buffers,index,indices=false){
  const a=doc.accessors[index], view=doc.bufferViews[a.bufferView], Type=components[a.componentType], size=widths[a.type];
  if(!view||!Type||!size||a.sparse)throw new Error('Unsupported or sparse glTF accessor');
  const stride=view.byteStride||size*Type.BYTES_PER_ELEMENT, offset=(view.byteOffset||0)+(a.byteOffset||0), buffer=buffers[view.buffer||0];
  if(offset+(a.count-1)*stride+size*Type.BYTES_PER_ELEMENT>buffer.byteLength)throw new Error('Truncated glTF accessor');
  if(stride===size*Type.BYTES_PER_ELEMENT&&(indices||(Type===Float32Array&&!a.normalized)))return new Type(buffer,offset,a.count*size);
  const output=indices?new Type(a.count*size):new Float32Array(a.count*size);
  const source=new Type(buffer,offset,((a.count-1)*stride)/Type.BYTES_PER_ELEMENT+size);
  const divisor=a.normalized?normalScale[a.componentType]:1;
  for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)output[i*size+j]=Math.max(a.normalized?-1:-Infinity,source[i*(stride/Type.BYTES_PER_ELEMENT)+j]/divisor);
  return output;
}
function normalsFromFaces(vertices,indices){
  const normals=new Float32Array(vertices.length);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3, ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2],vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const k of [a,b,c]){normals[k]+=x;normals[k+1]+=y;normals[k+2]+=z;}
  }
  return normals;
}
function loadPrimitive(doc,buffers,primitive,node,world,name,normalize){
  if(primitive.mode!==undefined&&primitive.mode!==4)return null;
  const attr=primitive.attributes, pos=accessor(doc,buffers,attr.POSITION), count=pos.length/3;
  const indices=primitive.indices===undefined?(count<65536?Uint16Array:Uint32Array).from({length:count},(_,i)=>i):accessor(doc,buffers,primitive.indices,true);
  const inputNormals=attr.NORMAL===undefined?normalsFromFaces(pos,indices):accessor(doc,buffers,attr.NORMAL);
  const positions=new Float32Array(pos.length), normals=new Int8Array(pos.length);
  const min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  const {height=1,origin=[0,0,0]}=normalize||{};
  const m=world;
  // Cofactors give the inverse-transpose normal transform up to a common scalar.
  const n00=m[5]*m[10]-m[9]*m[6],n01=m[9]*m[2]-m[1]*m[10],n02=m[1]*m[6]-m[5]*m[2];
  const n10=m[8]*m[6]-m[4]*m[10],n11=m[0]*m[10]-m[8]*m[2],n12=m[4]*m[2]-m[0]*m[6];
  const n20=m[4]*m[9]-m[8]*m[5],n21=m[8]*m[1]-m[0]*m[9],n22=m[0]*m[5]-m[4]*m[1];
  const sign=Math.sign(m[0]*n00+m[4]*n01+m[8]*n02)||1;
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    positions[i]=(m[0]*x+m[4]*y+m[8]*z+m[12]-origin[0])/height;
    positions[i+1]=(m[1]*x+m[5]*y+m[9]*z+m[13]-origin[1])/height;
    positions[i+2]=(m[2]*x+m[6]*y+m[10]*z+m[14]-origin[2])/height;
    for(let j=0;j<3;j++){min[j]=Math.min(min[j],positions[i+j]);max[j]=Math.max(max[j],positions[i+j]);}
    const a=inputNormals[i],b=inputNormals[i+1],c=inputNormals[i+2];
    const nx=n00*a+n01*b+n02*c,ny=n10*a+n11*b+n12*c,nz=n20*a+n21*b+n22*c, s=127*sign/(Math.hypot(nx,ny,nz)||1);
    normals[i]=Math.round(nx*s);normals[i+1]=Math.round(ny*s);normals[i+2]=Math.round(nz*s);
  }
  const material=doc.materials?.[primitive.material], pbr=material?.pbrMetallicRoughness||{};
  let colors=null;
  if(attr.COLOR_0!==undefined){
    const values=accessor(doc,buffers,attr.COLOR_0), channels=values.length/count;
    colors=new Uint8Array(count*3);
    for(let i=0;i<count;i++)for(let j=0;j<3;j++)colors[i*3+j]=Math.round(255*Math.max(0,Math.min(1,values[i*channels+j])));
  }
  return {name,positions,normals,colors,indices,min,max,color:pbr.baseColorFactor||null,extras:node.extras||{}};
}
export async function readModel(url,normalize,opts={}){
  const response=await fetch(url,{signal:opts.signal});if(!response.ok)throw Error(`Model request ${response.status}: ${url.split('/').pop()}`);
  let doc,buffers;
  if(new URL(url,location.href).pathname.endsWith('.gltf')){
    doc=await response.json();
    buffers=await Promise.all(doc.buffers.map(async b=>{
      const resolved=new URL(b.uri,new URL(url,location.href));
      if(resolved.protocol!=='data:'&&resolved.origin!==location.origin)throw Error('Use local glTF buffer resources');
      const r=await fetch(resolved,{signal:opts.signal});if(!r.ok)throw Error('Could not read glTF buffer');return r.arrayBuffer();
    }));
  }else{
    const binary=await response.arrayBuffer(), header=new DataView(binary);
    if(binary.byteLength<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==binary.byteLength)throw Error('Invalid GLB 2.0 file');
    let offset=12;
    while(offset+8<=binary.byteLength){
      const len=header.getUint32(offset,true), type=header.getUint32(offset+4,true);offset+=8;
      if(offset+len>binary.byteLength)throw Error('Truncated GLB chunk');
      if(type===0x4e4f534a)doc=JSON.parse(decoder.decode(new Uint8Array(binary,offset,len)).trim());
      else if(type===0x004e4942)buffers=[binary.slice(offset,offset+len)];
      offset+=len;
    }
  }
  if(!doc||!buffers||doc.asset?.version!=='2.0')throw Error('Incomplete glTF 2.0 asset');
  if(doc.extensionsRequired?.some(e=>e==='EXT_meshopt_compression'||e==='KHR_draco_mesh_compression'))throw Error('Use an offline-expanded atlas package');
  const parts=[];
  const visit=(index,parent)=>{
    const node=doc.nodes[index], local=node.matrix||composeTRS(node.translation,node.rotation,node.scale),world=multiply(parent,local);
    if(node.mesh!==undefined){const mesh=doc.meshes[node.mesh],name=node.name||mesh.name;
      for(const prim of mesh.primitives){const p=loadPrimitive(doc,buffers,prim,node,world,name,normalize);if(p)parts.push(p);}
    }
    for(const child of node.children||[])visit(child,world);
  };
  for(const root of doc.scenes[doc.scene??0].nodes)visit(root,identity());
  if(!parts.length)throw Error('Asset contains no triangle meshes');
  return parts;
}
