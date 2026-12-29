/** Short, cancellable audio feedback. Does not advance the owner's playback clock.
 * Source is decoded once per recording; no service, storage or inference dependency.
 */
export function createScrubAudio({contextFactory=()=>new AudioContext(),fetchAudio=url=>fetch(url).then(r=>{if(!r.ok)throw Error('Scrub audio could not load');return r.arrayBuffer();}),onError=()=>{},snippet=.09,throttle=.035}={}) {
  let context,buffer,url=null,generation=0,request=0,source,gain,timer,last=-Infinity,lastTime=null,enabled=true;
  const stop=(reset=true)=>{if(reset){lastTime=null;last=-Infinity;}request++;clearTimeout(timer);try{source?.stop();}catch{}source?.disconnect();gain?.disconnect();source=gain=null;};
  const setSource=next=>{if(next===url)return;stop();url=next;buffer=null;lastTime=null;generation++;};
  const prepare=async()=>{context??=contextFactory();await context.resume();if(buffer||!url)return;const version=generation,bytes=await fetchAudio(url),decoded=await context.decodeAudioData(bytes);if(version===generation)buffer=decoded;};
  const scrub=async time=>{
    if(!enabled||!url||!Number.isFinite(time))return;
    // Repeated stationary events must not repeatedly pronounce the same excerpt.
    const now=performance.now()/1000;if(now-last<throttle||time===lastTime)return;last=now;lastTime=time;
    stop(false);const token=request,version=generation;
    try{await prepare();if(token!==request||version!==generation||!buffer||!enabled)return;
      const offset=Math.max(0,Math.min(buffer.duration,time)),length=Math.min(snippet,buffer.duration-offset);if(length<=0)return;
      source=context.createBufferSource();source.buffer=buffer;gain=context.createGain();source.connect(gain);gain.connect(context.destination);
      const start=context.currentTime;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.8,start+.004);gain.gain.setValueAtTime(.8,start+Math.max(.004,length-.012));gain.gain.linearRampToValueAtTime(0,start+length);
      source.start(start,offset,length);timer=setTimeout(()=>stop(false),length*1000+10);
    }catch(error){if(token===request)onError(error);}
  };
  return {setSource,scrub,stop,setEnabled(value){enabled=!!value;if(!enabled)stop();},get context(){return context;},get active(){return !!source;},async destroy(){stop();generation++;await context?.close();}};
}
