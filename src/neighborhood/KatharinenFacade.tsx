import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, ExtrudeGeometry, InstancedMesh, Shape } from "three";
import type { NeighborhoodData } from "./neighborhoodData";
import type { FacadeBox } from "./sceneTypes";
import { boxAdder } from "./boxLayout";
import { FacadeBatch } from "./SchoolCourtyardFacades";
import { horizontalBasisRotation, populateInstances } from "./sceneGeometry";
import { groundNoise, groundSurfaceGeometry } from "./groundSurfaceGeometry";
import { ManholeCover } from "./SchoolNorthFacade";
import { katharinenLayout } from "./katharinenLayout";

type Box = FacadeBox & {rotationZ?:number};
const FlowerParticles=({particles}:{particles:FacadeBox[]})=>{
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>populateInstances(ref.current,particles,(o,p)=>{
    o.position.set(...p.position);o.scale.set(...p.scale);o.rotation.set(0,0,0);return new Color(p.color);
  }),[particles]);
  return <instancedMesh ref={ref} args={[undefined,undefined,particles.length]} castShadow receiveShadow>
    <icosahedronGeometry args={[1,1]}/><meshStandardMaterial roughness={.9}/>
  </instancedMesh>;
};

export const KatharinenFacade=({data}:{data:NeighborhoodData})=>{
  const m=useMemo(()=>{
    const layout=katharinenLayout(data),{panel,apertures,guards,skip}=layout;
    const wall=layout.wall(),plinth=layout.plinth();
    const frames:Box[]=[],glass:Box[]=[],metal:Box[]=[],details:Box[]=[],interiors:Box[]=[],particles:FacadeBox[]=[];
    const f=boxAdder(frames),g=boxAdder(glass),s=boxAdder(metal),d=boxAdder(details),inside=boxAdder(interiors);
    const {left,right,bottom,top}=panel.bounds;
    for(const o of apertures){
      const {x,y,width:w,height:h,kind,bay,row,side}=o;
      if(kind==="vent"){
        inside(x,y,-.18,w,h,.03,"#303b3c");
        for(let n=0;n<(h>.3?7:4);n++)s(x,y-h/2+(n+.5)*h/(h>.3?7:4),-.005,w,.025,.07,"#8a9490");
        continue;
      }
      for(const sign of [-1,1]){
        f(x+sign*(w/2-.028),y,-.03,.056,h,.1,"#eef0e6");
        f(x,y+sign*(h/2-.028),-.03,w,.056,.1,"#eef0e6");
      }
      if(kind==="door"){
        d(x,y,-.075,w-.08,h-.08,.055,"#b9bfba");
        s(x+w*.32,y-.1,-.005,.023,.24,.055,"#737c78");
        s(x+w*.25,y-.1,.027,.16,.022,.035,"#aeb4ac");
        if(bay===0)for(let n=0;n<6;n++)s(x,y-h*.33+n*.075,-.036,w-.13,.035,.02,"#87918d");
        continue;
      }
      g(x,y,-.088,w-.1,h-.1,.02,"#a4b8bc");
      inside(x,y,-1.7,w,h,.04,"#414b48");
      d(x,y-h/2-.03,.055,w+.13,.055,.22,"#d4d9d0");
      // Quiet interiors and partly lowered roller shutters, without copied
      // residents, notices, branding or private room contents.
      const seed=groundNoise(bay*7+side,row*11);
      if(seed>.72||row===0){
        const fraction=row===0?.55:seed>.94?.96:.32;
        d(x,y+h/2-h*fraction/2,-.045,w-.1,h*fraction,.025,"#c7cbbf");
        for(let n=0;n<Math.floor(h*fraction/.045);n++)s(x,y+h/2-.035-n*.045,-.029,w-.12,.009,.009,"#b6bdb2");
      }else if(seed<.3)inside(x-w*.18,y,-.18,w*.55,h-.1,.018,"#d0d2c7");
    }
    // Plinth pieces around the three door apertures; never bridge their leaves.
    let start=left;
    for(const door of apertures.filter(o=>o.kind==="door")){
      const end=door.x-door.width/2;
      if(end>start)d((start+end)/2,bottom+.38,.012,end-start,.76,.025,"#9d9f9a");
      start=door.x+door.width/2;
    }
    d((left+right)/2,top-.045,.03,right-left,.09,.16,"#8d9996");
    for(const guard of guards){
      const {x,sill,bay,row}=guard,low=sill-.49,high=sill+.23,front=.36;
      for(const y of [low,high]){
        s(x,y,front,1.08,.025,.025,"#c1c8c0");
        for(const sign of [-1,1])s(x+sign*.53,y,.19,.025,.025,.36,"#c1c8c0");
      }
      for(let n=0;n<9;n++)s(x-.51+n*.1275,(low+high)/2,front,.013,high-low,.014,"#c1c8c0");
      for(const sign of [-1,1])s(x+sign*.53,(low+high)/2,.035,.024,high-low,.04,"#b2bdb5");
      d(x,sill-.035,.27,.87,.17,.19,"#c9d0c3");
      d(x,sill+.055,.27,.81,.018,.14,"#4e4b3b");
      if(!guard.flowers)continue;
      for(let plant=0;plant<6;plant++){
        const noise=groundNoise(bay*13+plant,row*7),px=x-.34+plant*.135,py=sill+.11+noise*.07;
        d(px,py-.025,.27,.012,.16,.012,"#496e3b");
        for(let leaf=0;leaf<3;leaf++)particles.push({position:[px+(leaf-1)*.045,py-.045,.27+(leaf%2?-.025:.03)],scale:[.073,.028,.05],color:leaf%2?"#547c3f":"#6e8b44"});
        for(let petal=0;petal<5;petal++){
          const a=petal*Math.PI*2/5;
          particles.push({position:[px+Math.cos(a)*.027,py+.025+Math.sin(a)*.025,.31],scale:[.036,.025,.022],
            color:["#b53b63","#d95978","#ce4657","#e5dbe1"][(bay+row+plant)%4]});
        }
      }
    }
    const shape=new Shape();
    [[-1.25,0],[1.25,0],[1.7,1.05],[1.6,1.5],[-1.6,1.5],[-1.7,1.05]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const container=new ExtrudeGeometry(shape,{depth:skip.width,bevelEnabled:false});
    container.translate(skip.u,skip.base,skip.out-skip.width/2);
    const containerBoxes:Box[]=[],c=boxAdder(containerBoxes);
    for(const sign of [-1,1]){
      containerBoxes.push({position:[skip.u+sign*.8,skip.base+1.6,skip.out],scale:[1.65,.045,2.0],rotationZ:-sign*.15,color:"#6f9d79"});
      c(skip.u,skip.base+1.49,skip.out+sign*.96,3.3,.065,.06,"#3e6d50");
      for(const u of [-.9,.9])c(skip.u+u,skip.base+.05,skip.out+sign*.62,.18,.1,.18,"#49544a");
    }
    c(skip.u,skip.base+1.73,skip.out,.065,.065,1.99,"#456f52");
    for(let n=0;n<16;n++){
      const u=-1.38+2.76*groundNoise(n,5),h=.14+.55*groundNoise(n,9);
      c(skip.u+u,skip.base+1.25-h/2,skip.out+skip.width/2+.006,.018+.035*groundNoise(n,4),h,.008,n%2?"#826f43":"#9b7951");
    }
    const apron=groundSurfaceGeometry(data,[{polygon:layout.apron,color:"#a1a39a",pitch:[.2,.1],gap:.005,
      gridYaw:Math.atan2(-panel.tangent.z,panel.tangent.x),gridOrigin:layout.world(0,0),bond:"herringbone"}],.003);
    return {...layout,wall,plinth,frames,glass,metal,details,interiors,particles,container,containerBoxes,apron,
      rotation:horizontalBasisRotation(panel.tangent,panel.normal)};
  },[data]);
  useEffect(()=>()=>{m.wall.dispose();m.plinth.dispose();m.container.dispose();m.apron.dispose();},[m]);
  return <group name="Katharinen-Wohnanlage: first 16 paired bays only">
    <mesh geometry={m.apron} receiveShadow><meshStandardMaterial vertexColors roughness={.96}/></mesh>
    {m.covers.map((cover,i)=><ManholeCover key={i} cover={cover} lidColor={i?"#b3b5a8":"#4e5350"}/>)}
    <group position={m.panel.origin} quaternion={m.rotation}>
      <mesh geometry={m.wall} castShadow receiveShadow><meshStandardMaterial color="#d9ddd5" roughness={.95}/></mesh>
      <mesh geometry={m.plinth} position={[0,0,.012]} receiveShadow><meshStandardMaterial color="#9d9f9a" roughness={.94}/></mesh>
      <FacadeBatch boxes={m.interiors}/><FacadeBatch boxes={m.glass} glass/>
      <FacadeBatch boxes={m.frames}/><FacadeBatch boxes={m.details}/>
      <FacadeBatch boxes={m.metal} metalness={.3} roughness={.5}/>
      <FlowerParticles particles={m.particles}/>
      <group position={[m.centers[0],m.apertures.find(o=>o.kind==="door")!.y+.74,-.035]}>
        <mesh rotation={[0,0,Math.PI/2]}><circleGeometry args={[.105,3]}/><meshStandardMaterial color="#c9ad35" roughness={.8}/></mesh>
        <mesh position={[0,0,.002]} rotation={[0,0,-.45]}><boxGeometry args={[.014,.08,.006]}/><meshStandardMaterial color="#383b32"/></mesh>
      </group>
      <group name="Green covered construction skip, July 2022 reference">
        <mesh geometry={m.container} castShadow receiveShadow><meshStandardMaterial color="#63916b" roughness={.87} metalness={.25}/></mesh>
        <FacadeBatch boxes={m.containerBoxes} metalness={.35}/>
        {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={`${a}:${b}`} position={[m.skip.u+a*.92,m.skip.base+1.12,m.skip.out+b*1.04]} castShadow>
          <torusGeometry args={[.10,.024,6,12]}/><meshStandardMaterial color="#456d50" metalness={.6} roughness={.7}/>
        </mesh>))}
      </group>
    </group>
  </group>;
};
