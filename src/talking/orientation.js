// Nominal photographs, not measured anatomical angles. Front stays first for rest initialization.
export const orientations=[
 {id:'front',orientation:'front',yaw:0,pitch:0},
 {id:'left15',orientation:'left15',yaw:-15,pitch:0},
 {id:'right15',orientation:'right15',yaw:15,pitch:0},
 {id:'up15',orientation:'up15',yaw:0,pitch:-15},
 {id:'down15',orientation:'down15',yaw:0,pitch:15},
 {id:'up15_left15',orientation:'up15_left15',yaw:-15,pitch:-15},
 {id:'up15_right15',orientation:'up15_right15',yaw:15,pitch:-15},
 {id:'down15_left15',orientation:'down15_left15',yaw:-15,pitch:15},
 {id:'down15_right15',orientation:'down15_right15',yaw:15,pitch:15}
];
export const orientationGrid=['up15_left15','up15','up15_right15','left15','front','right15','down15_left15','down15','down15_right15'];
export const orientationLabel=o=>({front:'Front',left15:'Left',right15:'Right',up15:'Up',down15:'Down',up15_left15:'Up-left',up15_right15:'Up-right',down15_left15:'Down-left',down15_right15:'Down-right'})[o]??o;
// Independently quantize normalized yaw/pitch, never the continuous controller.
// 40% of the configured range reaches a side before extreme target positions.
// Hysteresis is a per-axis angular margin; retaining yaw never blocks pitch.
export function selectOrientation(sprites,yaw,pitch,previous,hysteresis=0,rangeYaw=15,rangePitch=15){
 const retained=previous&&sprites.find(s=>s.id===previous.id);
 function axis(value,range,current){
  const denominator=Math.max(15,range),n=value/denominator,margin=current===undefined?0:Math.max(0,hysteresis)/denominator,boundary=.4;
  if(current===15&&n>=boundary-margin)return 15;
  if(current===-15&&n<=-boundary+margin)return -15;
  if(n>boundary+margin)return 15;
  if(n<-boundary-margin)return -15;
  return 0;
 }
 const y=axis(yaw,rangeYaw,retained?.yaw),p=axis(pitch,rangePitch,retained?.pitch);
 return sprites.find(s=>s.yaw===y&&s.pitch===p);
}
