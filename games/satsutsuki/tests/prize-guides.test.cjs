const test=require('node:test');
const a=require('node:assert/strict');
const guide=require('../prize/guides');
const {scenes}=require('../prize/story');
const {fresh,reduce,actions}=require('./legacy/prize-state');
const render=(st,extra={})=>guide({st,lines:scenes[st.scene]||[],...extra});
const finish=st=>{while(st.scene)st=reduce(st,'advance');return st;};
const last=st=>{while(st.line+1<scenes[st.scene].length)st=reduce(st,'advance');return st;};
test('spoken scenes do not contain menu instructions',()=>{
 const menuCommand=/[「『［](?:話す|移動|調べる|今日の予定について|札を試す|話すに戻る|推理を始める|閉じる)[」』］]/;
 for(const [scene,lines] of Object.entries(scenes))for(const l of lines)
  a.ok(!menuCommand.test(l.text),scene+': '+l.text);
});
test('a separate guide appears at the decision beat, then remains usable on both ticket paths',()=>{
 for(const side of ['left','right'])for(const planned of [true,false]){
  let st=finish(fresh());
  if(planned)st=finish(reduce(st,'talk:plan'));
  st=reduce(st,'ticket:'+side);
  a.equal(render(st),'');
  while(!st.scene.startsWith('ticketGo'))st=reduce(st,'advance');
  a.match(render(last(st)),planned?/移動.*福引会場/:/話す.*今日の予定について/);
  a.equal(render(last(st),{record:'journal'}),'');
  st=finish(st);
  a.match(render(st),planned?/移動.*福引会場/:/話す.*今日の予定について/);
  a.equal(actions(st,'move').some(x=>!x.disabled),planned);
 }
});
test('practice and first investigation offer UI guidance before their controls, not during arrivals',()=>{
 let st=finish(fresh());
 st=reduce(st,'talk:cards');
 a.equal(render(st),'');
 while(st.scene!=='cardsPrompt')st=reduce(st,'advance');
 a.match(render(last(st)),/札を試す/);
 a.equal(actions(st,'offer').length,0);
 st=finish(st);
 a.match(render(st),/札を試す/);
 a.ok(actions(st,'offer').length);
 st=reduce(st,'practice:decline');
 st=finish(reduce(st,'ticket:left'));st=finish(reduce(st,'talk:plan'));st=reduce(st,'travel:plaza');
 a.equal(render(st),'' );
 a.match(render(last(st)),/調べる.*展示台/);
 a.equal(render(last(st),{arriving:true}),'');
});

test('revisiting the office after the incident does not show the departure guide',()=>{
 let st=finish(fresh());
 for(const id of ['ticket:left','talk:plan','travel:plaza','travel:office'])st=finish(reduce(st,id));
 a.equal(reduce(st,'talk:plan'),st);
 st=reduce(st,'talk:case');
 a.equal(st.scene,'officeCase');
 a.equal(render(last(st)),'');
});

test('planning before choosing a ticket only refers to closing Talk when that menu is open',()=>{
 let st=finish(fresh());
 for(const scene of ['planNeedTicket','planAgainNeedTicket']){
  st=reduce(st,'talk:plan');
  a.equal(st.scene,scene);
  st=last(st);
  a.match(render(st,{menu:'talk'}),/話を終えたら.*閉じる.*福引券/);
  a.match(render(st),/福引券を一枚/);
  a.doesNotMatch(render(st),/閉じる/);
  st=finish(st);
  a.equal(actions(st,'opening').length,2);
 }
});
