import {Img, staticFile} from 'remotion';
import {Wheel} from '../../../ui/overlay/Wheel';
import {DEFAULT_SLOTS} from '../../../src/settings.js';
import {setLocale,t} from '../../../src/i18n.js';
import {actionInfo} from '../actions';
import '../../../ui/shared/action-mark.css';
import '../../../ui/overlay/styles.css';
import '../overrides.css';

setLocale('zh',{labelDocument:false});
export const font='"PingFang SC","Hiragino Sans GB",sans-serif';
export const ink='#192823', lemon='#ffe36b', blue='#314ce4', paper='#fffdf4';

export function Mark({size=60}:{size?:number}) {
  return <Img width={size} height={size} src={staticFile('mark.svg')} />;
}
export function Pointer({x,y,scale=1,press=0}:{x:number;y:number;scale?:number;press?:number}) {
  return <svg width="64" height="84" viewBox="0 0 64 84" style={{position:'absolute',left:x-5,top:y-5,
    transformOrigin:'5px 5px', transform:`scale(${scale*(1-.17*press)})`, filter:'drop-shadow(0 4px 4px #10202155)'}}>
    <path d="M5 5L6 67L23 50L36 78L51 71L37 44L59 42Z" stroke="#17211d" strokeWidth="5.5" strokeLinejoin="round" fill={lemon}/>
  </svg>;
}
export function Dial({x,y,zoom=1,index,md=false,setup=false,hint=true}:{x:number;y:number;zoom?:number;index:number;md?:boolean;setup?:boolean;hint?:boolean}) {
  const slots = DEFAULT_SLOTS.map((id:string,i:number) => actionInfo(md && i===1 ? 'copy-links-markdown' : id));
  return <div style={{position:'absolute',width:400,height:400,top:y-200,left:x-200,transform:'scale('+zoom+')'}}>
    <Wheel position={{left:200,top:200}} slots={slots} activeIndex={index} hint={t(setup ? 'options.wheel.previewHint' : 'overlay.hint.release')}
      showHint={hint} unavailable={a=>!setup && a.requiresSelection ? '请先选择文字' : ''}/>
  </div>;
}
