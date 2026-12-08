const trialAudioSamples={
  reel:{label:'リールB',src:'../assets/audio/trial/reel-b.wav'},
  street:{label:'街頭録音',src:'../assets/audio/trial/street-recording.wav'},
};
const trialAudioSets={street:['street'],comparison:['reel','street']};

function makeTrialAudioPlayer(createAudio,change) {
  let cue=null, current=null;
  function stop(message='') {
    const old=current;
    current=null;
    if(old){
      old.audio.pause();
      old.audio.currentTime=0;
    }
    change({active:null,message});
  }
  function setCue(next) {
    if(next===cue)return;
    cue=next;
    stop();
  }
  function toggle(id) {
    if(!trialAudioSets[cue]?.includes(id))return false;
    if(current?.id===id){stop('停止しました。');return true;}
    stop();
    const sample=trialAudioSamples[id];
    const failed='再生できませんでした。会話の文章でも確認できます。';
    try {
      const audio=createAudio(sample.src);
      const entry={audio,id};
      const finish=message=>{if(current===entry)stop(message);};
      current=entry;
      audio.addEventListener('ended',()=>finish(sample.label+'の再生が終わりました。'),{once:true});
      audio.addEventListener('error',()=>finish(failed),{once:true});
      change({active:id,message:sample.label+'を再生中。'});
      Promise.resolve(audio.play()).catch(()=>finish(failed));
    } catch {
      stop(failed);
    }
    return true;
  }
  return {setCue,toggle,stop};
}
