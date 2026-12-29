"""Shared provisional anatomical neck-band measurement, without altering pixels."""
def neck_anchor(alpha):
 solid=alpha.point(lambda a:255 if a>=128 else 0);bounds=solid.getbbox()
 if not bounds:raise ValueError('Empty sprite')
 bottom=bounds[3]-1;band=solid.crop((0,max(bounds[1],bottom-5),alpha.width,bottom+1));total=weighted=0
 for x in range(alpha.width):
  n=sum(band.crop((x,0,x+1,band.height)).histogram()[128:]);total+=n;weighted+=x*n
 return round(weighted/total,2),bottom,bounds
