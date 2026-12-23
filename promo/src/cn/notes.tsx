import {AbsoluteFill, useCurrentFrame} from 'remotion';
import type {ReactNode,CSSProperties} from 'react';
import {Dial,Mark,Pointer,blue,lemon,ink,font,paper} from './shared';

// Site titles from four open tabs, in the same order as createTabOps.copyLinks().
const tabs=[
  ['故宫博物院','www.dpm.org.cn','故宫','#ff896c'],
  ['中国国家博物馆官方网站','www.chnmuseum.cn','国博','#f5ca62'],
  ['首都博物馆','www.capitalmuseum.org.cn','首博','#a2cda8'],
  ['北京天文馆','www.bjp.org.cn','天文馆','#9cb9f8'],
];
const thick='4px solid '+ink;
const pos=(left:number,top:number,width?:number): CSSProperties=>({position:'absolute',left,top,width});
const sheet:CSSProperties={background:paper,border:thick,boxShadow:'10px 12px 0 '+ink,borderRadius:26};
const key:CSSProperties={padding:'2px 15px 6px',background:lemon,border:'3px solid '+ink,borderRadius:12,boxShadow:'0 4px 0 '+ink,whiteSpace:'nowrap'};
const strong:CSSProperties={fontWeight:750,letterSpacing:-2,WebkitTextStroke:'1.5px'};
function Stamp({children,style}:{children:ReactNode;style?:CSSProperties}){
  return <div style={{fontWeight:650,fontSize:36,background:lemon,border:thick,padding:'12px 26px',borderRadius:80,boxShadow:'4px 6px 0 '+ink,...style}}>{children}</div>;
}
function Heading({a,b,size=96}:{a:string;b:string;size?:number}) {
  return <div style={{...pos(69,164),fontSize:size,lineHeight:1.2,whiteSpace:'nowrap',...strong}}>
    {a}<br/><span style={{color:blue}}>{b}</span>
  </div>;
}
function Tape({x,y,rotate=0}:{x:number;y:number;rotate?:number}){
  return <div style={{...pos(x,y,206),height:63,background:'repeating-linear-gradient(65deg,#dbad3e90 0 7px,#ffdc77b0 7px 17px)',clipPath:'polygon(0 0,100% 0,98% 15%,100% 40%,98% 60%,100% 85%,98% 100%,0 100%,2% 80%,0 61%,2% 41%,0 23%,2% 16%)',transform:'rotate('+rotate+'deg)'}}/>;
}
function Tabs({selected=false}:{selected?:boolean}){
  return <div style={{height:108,background:'#d5dcd6',display:'flex',alignItems:'flex-end',borderBottom:thick,padding:'0 13px',borderRadius:'21px 21px 0 0',gap:5}}>
    {['邮箱',...tabs.map(t=>t[2]),'周报'].map((s,i)=>{
      const pick=selected && i>=1 && i<=4;
      return <div key={s} style={{width:i===4?182:134,height:83,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:'16px 16px 0 0',gap:12,
        color:pick?'white':i===1?ink:'#535a57',fontWeight:550,fontSize:31,background:pick?blue:i===1?paper:'#ebeee9'}}>
        <span style={{width:20,height:20,background:tabs[i-1]?.[3]||'#acb5ae',borderRadius:6}}/>{s}
      </div>;
    })}
  </div>;
}
function Cover() {
  return <>
    <Heading a="关了怕找不到，" b="收藏了又不看。" size={126}/>
    <svg width="877" height="62" style={pos(66,464)}><path d="M14 29 Q418 -4 828 20 Q577 17 298 48" stroke="#ed6c4c" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="11"/></svg>
    <div style={{...pos(84,590,915),...sheet,height:521,transform:'rotate(-3deg)'}}>
      <Tabs/>
      <div style={{padding:'50px 59px',fontSize:46,fontWeight:550}}>
        <div style={{fontSize:32,letterSpacing:1,color:'#65756a',marginBottom:20}}>北京看展攻略.md</div>
        <div style={{fontSize:65,...strong}}>周六下午去哪儿？</div>
        <div style={{color:blue,marginTop:23}}>还有 4 个馆没查完<span style={{borderRight:'5px solid '+ink,marginLeft:10}}/></div>
      </div>
    </div>
    <div style={{...pos(302,1048,673),padding:'46px 0',fontSize:54,fontWeight:680,textAlign:'center',lineHeight:1.45,background:'#ffe37f',boxShadow:'0 18px 26px #5f442e32',transform:'rotate(5deg)'}}>
      <Tape x={228} y={-24} rotate={-6}/>
      人都下班了，<br/>这 4 个网页还在加班。
    </div>
    <svg style={pos(98,1041)} width="173" height="195" viewBox="0 0 173 195" stroke={ink} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 10Q9 152 134 135Q45 134 64 70Q82 34 106 89Q127 146 63 159M111 112L145 135L113 163"/>
    </svg>
  </>;
}
function Draft(){
  return <>
    <Heading a="把链接贴到" b="写了一半的稿子里。" size={96}/>
    <div style={{...pos(81,449,903),...sheet,padding:'57px 59px 42px',boxSizing:'border-box',transform:'rotate(-1deg)'}}>
      <Tape x={335} y={-30} rotate={-3}/>
      <div style={{fontSize:32,color:'#5a6c62',paddingBottom:22,borderBottom:'2px solid #ccd4c8'}}>北京看展攻略.md　 /　 预览</div>
      <div style={{fontSize:64,...strong,marginTop:28}}>周六下午去哪儿？</div>
      <div style={{fontSize:39,margin:'22px 0 27px'}}><span style={{background:lemon,padding:'1px 4px 4px'}}>周一接着查　哪几家要提前预约？</span></div>
      {tabs.map(([name,,,color])=><div key={name} style={{display:'flex',alignItems:'center',gap:26,fontSize:43,color:blue,lineHeight:1.65,fontWeight:550}}>
        <span style={{width:22,height:22,borderRadius:'50%',background:color,border:'3px solid '+ink}}/>
        <span style={{textDecoration:'underline',textUnderlineOffset:8}}>{name}</span></div>)}
    </div>
    <div style={{...pos(78,1201),fontSize:45,fontWeight:560,lineHeight:1.54}}>周一打开草稿，问题和资料都在。<br/>这 4 行链接连同标题，<b>一次粘贴。</b></div>
  </>;
}
function Setup(){
  return <>
    <Heading a="我给鼠标轮盘" b="换了一个动作。" size={105}/>
    <div style={{...pos(78,478,918),...sheet,height:598}}>
      <div style={{...pos(40,30),fontSize:37,fontWeight:650}}>轮盘分区</div>
      <Stamp style={{...pos(646,-31),transform:'rotate(4deg)',fontSize:31}}>只需设置一次</Stamp>
      <Dial x={260} y={327} zoom={1.22} index={1} md setup/>
      <Pointer x={392} y={201} scale={.87}/>
      <div style={{...pos(527,139,352),fontSize:32,lineHeight:1.56}}>
        <div style={{color:'#5c6b5f'}}>当前分区</div>
        <b style={{fontSize:41}}>右上 ↗</b>　第 2 瓣
        <div style={{marginTop:28,color:'#5c6b5f'}}>分区动作</div>
        <div style={{fontSize:36,lineHeight:1.35,fontWeight:630,marginTop:13,padding:'15px 16px',border:'4px solid '+blue,borderRadius:19,color:blue}}>复制为 Markdown<br/>链接　⌄</div>
      </div>
      <div style={{...pos(528,498),color:'#73796d',fontSize:27}}>按设置界面示意</div>
    </div>
    <div style={{...pos(76,1146),fontSize:43,fontWeight:550,lineHeight:1.57}}>打开「飛雷神」设置，点轮盘右上角，<br/>选<b style={{color:blue}}>「复制为 Markdown 链接」</b>。<br/>右上角原来是「复制标签页」。</div>
  </>;
}
function Multi(){
  return <>
    <Heading a="先选好这 4 页，" b="再往右上甩。" size={103}/>
    <div style={{...pos(74,455,927),height:790,...sheet}}>
      <Tabs selected/>
      <svg width="900" height="94" style={pos(0,120)} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round">
        <path d="M218 62V7m-15 16 15-16 15 16M659 62V7m-15 16 15-16 15 16"/>
      </svg>
      <div style={{...pos(62,195),fontSize:39,fontWeight:620}}>① 点第一个</div>
      <div style={{...pos(398,195),fontSize:39,fontWeight:620}}>② 按 <span style={key}>Shift</span> 点最后一个</div>
      <div style={{...pos(50,291,819),borderTop:'3px dashed #adb7ac'}}/>
      <div style={{...pos(55,352),fontSize:41,lineHeight:1.65,fontWeight:550}}>松开 Shift，<br/>鼠标移回网页。<br/>按住 <b>Option / Alt</b><br/><b style={{color:blue}}>往右上甩 ↗</b><br/>松开键，复制。</div>
      <Dial x={665} y={530} index={1} md zoom={1.17}/>
      <Pointer x={800} y={414} scale={.82}/>
    </div>
    <div style={{...pos(79,1290),fontSize:35,color:'#41554c'}}>Shift 会把中间的标签一起选上。这里 4 个资料页挨在一起。</div>
  </>;
}
function Paste(){
  return <>
    <Heading a="回到稿子，粘贴。" b="保存，再关网页。" size={103}/>
    <div style={{...pos(77,482,915),...sheet,background:'#172c25',color:paper,padding:'50px 46px',boxSizing:'border-box'}}>
      <div style={{color:'#b6cbbb',fontSize:31,marginBottom:30}}>北京看展攻略.md　 /　 Markdown 源码</div>
      {tabs.map(([name,domain])=><div key={domain} style={{fontSize:34,fontWeight:500,lineHeight:1.27,marginTop:22}}>
        <span style={{color:lemon}}>- [{name}]</span><span style={{fontFamily:'Menlo,monospace',fontSize:30}}>(https://{domain}/)</span>
      </div>)}
    </div>
    <div style={{...pos(84,1065),fontSize:42,fontWeight:550,lineHeight:1.52}}>带走标题和网址，不保留阅读进度。<br/>只想要网址？把动作换成「复制链接」。</div>
    <div style={{...pos(82,1245),display:'flex',gap:24,alignItems:'center',fontSize:43,fontWeight:650}}>
      <Mark size={76}/>我做的 Chrome 扩展　Hiraishin
    </div>
  </>;
}
export function Notes(){
  const n=useCurrentFrame();
  const labels=['周五　18:02','周一　09:10','Chrome 扩展　/　飛雷神','Chrome　/　连续多选','Markdown　/　粘贴结果'];
  const Page=[Cover,Draft,Setup,Multi,Paste][n];
  return <AbsoluteFill lang="zh-CN" style={{fontFamily:font,color:ink,background:'#f9f5e6',letterSpacing:-.5}}>
    <AbsoluteFill style={{backgroundImage:'linear-gradient(#5381ae14 1.5px,transparent 1.5px),linear-gradient(90deg,#5381ae14 1.5px,transparent 1.5px)',backgroundSize:'42px 42px'}}/>
    <div style={{...pos(72,53,932),display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:32,fontWeight:600,letterSpacing:1}}>
      <span>{labels[n]}</span><span style={{fontVariantNumeric:'tabular-nums'}}>0{n+1}　/　05</span>
    </div>
    <Page/>
  </AbsoluteFill>;
}
