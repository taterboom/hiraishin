import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ease, prog, track, pulse} from '../anim';
import {Dial, Mark, Pointer, font, ink, lemon, paper, blue} from './shared';

// One window, two non-adjacent tabs. Every switch after the first click is the same gesture.
export const frames=522;
const switches = [[161,170,220],[292,297,311],[380,385,401]];
const captions:[number,string,string][]=[
  [0,'填网申的时候，','你也会念出声吗？'],
  [42,'3726，3726，','三七二……'],
  [85,'等一下。','我刚填的表呢？'],
  [140,'按住 Option / Alt','鼠标往右下甩 ↘'],
  [220,'松开键。','表回来了！'],
  [253,'完了，最后两位','是 26 还是 62？'],
  [288,'还往右下甩。','回去看一眼。'],
  [329,'哦，3726。','这次先复制。'],
  [378,'再甩回来，','粘贴。'],
  [446,'说实话，','你念了几遍？'],
];
const points:number[][]=[
  [0,371,1085],[18,424,1085],[39,785,600],[46,785,600],[62,637,1052],[79,634,1058],
  [92,583,598],[107,142,597],[119,657,597],[132,362,603],[153,465,990],
  [170,465,990],[179,635,1160],[222,635,1160],[247,500,1085],[281,506,1085],[291,465,990],
  [297,465,990],[303,635,1160],[313,635,1160],[333,318,1039],[335,318,1039],[350,612,1039],
  [367,631,1040],[378,465,990],[385,465,990],[392,635,1160],[404,635,1160],[417,335,1090],[446,335,1090],[468,719,1148],
];
const clickFrames=[40,335,417];
// Keep caption cues above the local music bed, including the quieter section after 7s.
const captionLevels = [.78,.29,.99,.37,.33,.48,.30,.33,.57,.56];
const sounds:[number,string,number][]=[
  ...captions.map(([f],i):[number,string,number]=>[f,f===85?'woosh':'text',captionLevels[i]]),
  [40,'click',.95],[57,'text',.67],[71,'text',.46],[95,'tick',.7],[106,'tick',.8],[119,'tick',.65],
  [335,'click',.85],[356,'key',.85],[418,'key',.65],[417,'click',1],[427,'key',.9],[435,'ding',.45],[449,'swoosh',.48]
];
for(const [k,o,r] of switches) sounds.push([k,'key',.65],[o,'pop',.32],[o+1,'flick',.28],[r,'click',1]);

function Browser({f}:{f:number}){
  const form=f<40 || (f>=220 && f<311) || f>=401;
  const active=form?1:9;
  const flick=switches.find(([,start,end])=>f>=start && f<end);
  const zoom=track(f,[[0,1.035],[30,1],[42,1],[76,1.085],[84,1],[94,1.38],[129,1.38],[147,1],[224,1],[242,1.055],[276,1.055],[291,1],[314,1],[329,1.09],[367,1.09],[379,1],[420,1],[444,1.06],[458,.94]]);
  const slide=track(f,[[0,0],[83,0],[94,170],[129,170],[147,0],[443,0],[461,-59]]);
  const pan=track(f,[[0,0],[84,0],[93,-90],[106,105],[119,-116],[132,31],[146,0]]);
  const px=track(f,points.map(([at,x])=>[at,x]));
  const py=track(f,points.map(([at,,y])=>[at,y]));
  const click=Math.max(...clickFrames.map(start=>pulse(f,start,2,5)));
  const pasted=f>=427;
  const selection=prog(f,335,350);
  return <div style={{position:'absolute',top:0,left:0,width:1080,height:1920,transformOrigin:'465px 950px',transform:`translate(${pan}px,${slide}px) scale(${zoom})`}}>
    <div style={{position:'absolute',top:553,left:48,width:874,height:792,borderRadius:34,border:'5px solid '+ink,background:paper,overflow:'hidden',boxShadow:'12px 16px 0 '+ink}}>
      <div style={{height:88,display:'flex',alignItems:'end',paddingLeft:12,background:'#c5ccc8',borderBottom:'3px solid '+ink}}>
        {Array.from({length:11},(_,i)=>{
          const chosen=active===i;
          const preview=flick && f>flick[1]+3 && i===(form?9:1);
          return <div key={i} style={{height:73,width:77,display:'grid',placeItems:'center',borderRadius:'15px 15px 0 0',
             boxSizing:'border-box',background:chosen?paper:preview?'#e4efef':'transparent',borderBottom:chosen?'8px solid '+blue:preview?'8px solid #7588b1':'8px solid transparent'}}>
            <svg width={41} height={41} viewBox="0 0 42 42">
              <rect x={1} y={1} width={40} height={40} rx={12} fill={i===3?'#e37c4e':i===7?'#4a7c73':blue}/>
              {i===3||i===7 ? <circle cx={21} cy={21} r={9} fill="none" stroke="white" strokeWidth={5}/> :
                <path d="M10 28V14h22v14zm6-14V9h10v5M10 20h22m-12 0v4" fill="none" stroke="white" strokeWidth={3.4} strokeLinejoin="round"/>}
            </svg>
          </div>;
        })}
      </div>
      <div style={{display:'flex',alignItems:'center',height:76,fontSize:30,padding:'0 36px',color:'#52615d',gap:32,background:'#eef1ed',letterSpacing:1}}>
        <span style={{fontSize:38}}>←　→</span><span style={{flex:1}}>校园招聘　/　{form?'我的报名表':'岗位详情'}</span>
        <span style={{fontSize:26}}>示例页面</span>
      </div>
      <div style={{padding:'47px 52px 0',color:ink}}>
        <div style={{fontSize:34,fontWeight:600,color:form?blue:'#b05832',letterSpacing:3}}>{form?'报名表　/　应聘信息':'岗位表　/　实习岗位'}</div>
        <div style={{fontSize:69,fontWeight:750,margin:'7px 0 37px',letterSpacing:-1}}>{form?'填写意向岗位':'新媒体运营'}</div>
        <div style={{fontSize:36,fontWeight:550}}>{form?'岗位代码 *':'岗位代码'}</div>
        {form ?
          <div style={{height:145,borderRadius:19,marginTop:18,display:'flex',alignItems:'center',padding:'0 28px',background:'white',border:'5px solid '+(pasted?'#26815b':blue),color:pasted?ink:'#929e98',fontSize:pasted?77:40,fontWeight:600}}>
            {pasted?'3726':'请输入四位代码'}
            {pasted&&<span style={{marginLeft:'auto',color:'#26815b',fontSize:53}}>✓</span>}
          </div> :
          <div style={{position:'absolute',top:407,left:265,fontSize:103,fontWeight:800,fontFamily:'-apple-system,sans-serif',lineHeight:'125px',letterSpacing:10}}>
            <div style={{position:'absolute',inset:0,background:'#99c6ff',transformOrigin:'left',transform:'scaleX('+selection+')'}}/>
            <span style={{position:'relative'}}>3726</span>
          </div>}
        <div style={{position:'absolute',top:658,left:52,fontSize:36,color:'#576660'}}>{form?'请按岗位表上的代码填写':'招聘人数　2 人　　　工作地点　杭州'}</div>
      </div>
    </div>
    {flick && <Dial x={465} y={990} index={3} zoom={1.74*track(f,[[flick[1],.66],[flick[1]+6,1,ease.outOver]])} hint={f-flick[1]>34}/>}
    {click>0 && <div style={{position:'absolute',left:px-52,top:py-52,width:104,height:104,border:'6px solid '+blue,borderRadius:'50%',opacity:click,transform:`scale(${1.45-click*.5})`}}/>}
    {f<457 && <Pointer x={px} y={py} press={click}/>}
  </div>;
}

function Film({cover=false}:{cover?:boolean}) {
  const f=useCurrentFrame();
  const [start,line,impact]=cover?[0,'岗位代码记住了，','报名表呢？'] as const:captions.filter(([at])=>at<=f).at(-1)!;
  const down=switches.some(([at,,end])=>f>=at && f<end);
  const key=f>=355&&f<377?'⌘ / Ctrl  +  C':f>=418&&f<446?'⌘ / Ctrl  +  V':down?'Option / Alt':null;
  const finish=!cover && f>=446;
  const poster=cover || (f>=85&&f<140);
  const scale=track(f,[[start,.93],[start+6,1,ease.outOver]]);
  return <AbsoluteFill lang="zh-CN" style={{fontFamily:font,background:poster?lemon:'#f6f1df',color:ink,overflow:'hidden'}}>
    <AbsoluteFill style={{background:'radial-gradient(#3c393523 1.8px, transparent 2px)',backgroundSize:'26px 26px'}}/>
    <div style={{position:'absolute',top:174,left:74,fontSize:32,letterSpacing:2,fontWeight:650,color:'#44504a'}}>{!cover && f>=140 && !finish ? '电脑 Chrome　/　已安装「飛雷神」' : '电脑 Chrome　/　网申小剧场'}</div>
    <Browser f={cover?75:f}/>
    <div style={{position:'absolute',top:245,left:70,transform:`scale(${scale}) rotate(${poster?-2:0}deg)`,transformOrigin:'center left',fontWeight:760,whiteSpace:'nowrap',lineHeight:1.13,letterSpacing:-2,WebkitTextStroke:'2px'}}>
      <div style={{fontSize:line.length>10?76:84}}>{start===42 ? <>3726，<span style={{opacity:prog(f,56,59)}}>3726，</span></> : line}</div>
      <div style={{fontSize:impact.length>=9?88:99,color:blue,marginTop:8,opacity:start===42?prog(f,70,73):1}}>{impact}</div>
    </div>
    {poster&&!cover&&<div style={{position:'absolute',top:483,left:105,fontSize:44,fontWeight:700,transform:'rotate(3deg)',color:ink}}>哪一个？</div>}
    {key&&<div style={{position:'absolute',top:1400,left:110,width:730,textAlign:'center',fontSize:53}}>
      <span style={{display:'inline-block',fontWeight:700,border:'4px solid '+ink,padding:'9px 32px',borderRadius:18,background:lemon,boxShadow:'0 8px 0 '+ink}}>{key}</span>
    </div>}
    {(finish||cover)&&<div style={{position:'absolute',top:cover?1450:1380,left:82,display:'flex',alignItems:'center',gap:23,transform:'translateY('+((cover?0:1-ease.out(prog(f,446,455)))*52)+'px)'}}>
      <Mark size={102}/><div style={{fontSize:46,fontWeight:670}}>飛雷神 Hiraishin<div style={{fontSize:32,fontWeight:500}}>电脑 Chrome 扩展 · 往右下甩，切回刚才那页</div></div>
    </div>}
    {!cover&&<>
      <Audio src={staticFile('music.wav')} trimBefore={Math.round(15.7*30)} volume={f=>.28*(1-prog(f,frames-29,frames))}/>
      {sounds.map(([at,s,g],i)=><Sequence key={i} from={at}><Audio src={staticFile('sfx/'+s+'.wav')} volume={g}/></Sequence>)}
    </>}
  </AbsoluteFill>;
}
export const JobFilm=()=> <Film/>;
export const JobCover=()=> <Film cover/>;
