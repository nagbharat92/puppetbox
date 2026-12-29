export const duration=8;
export const peaks=Array.from({length:240},(_,i)=>Math.sin(Math.PI*i/239)**.6*(.15+.65*Math.abs(Math.sin(i*1.73)*Math.cos(i*.19))));
export const lanes=[
  {id:'narration',label:'Narration',items:[]},
  {id:'transcript',label:'Transcript',items:['We','keep','the','performance','simple,','then','give','each','moment','room','to','breathe.'].map((label,i)=>({id:'word-'+i,label,start:i*.62,end:i*.62+.56}))},
  {id:'pose',label:'Pose',items:[{id:'pose-1',label:'Welcoming',start:0,end:2.48},{id:'pose-2',label:'Skeptical',start:2.48,end:4.96},{id:'pose-3',label:'Astonished',start:4.96,end:8,protected:true}]},
  {id:'state',label:'Motion',items:[{id:'state-1',label:'Idle',start:0,end:3.72},{id:'state-2',label:'Rock',start:3.72,end:8}]},
  {id:'accent',label:'Accents',items:[{id:'accent-1',label:'Hop',start:1.24,end:1.94},{id:'accent-2',label:'Shake',start:5.58,end:6.58}]},
];
export const completedContracts=['Lucide icon buttons','Keyboard segmented controls','Anchored action and context menus','Compact native fields','Five-track lane presentation','Controlled transport and transient snap guide'];
