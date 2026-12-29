// Shared by the Director and the storytelling view. Preserve the full image.
export function drawFittedStoryboardImage(context,image,width,height) {
 if(!image?.complete||!image.naturalWidth)return false;
 const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);
 const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
 context.drawImage(image,(width-w)/2,(height-h)/2,w,h);
 return true;
}
