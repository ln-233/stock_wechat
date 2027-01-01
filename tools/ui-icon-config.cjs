// Single official icon family; this build configuration is not app runtime code.
const colors={text:'#172033',muted:'#7B8499',primary:'#4F63F6',danger:'#FF4D67',success:'#12A66A',white:'#FFFFFF'};
const levels={xs:32,sm:36,control:40,md:44,action:48,lg:52,xl:68,display:104,navigation:52};
const icons={
 add:['add','action','white',['primary']],delete:['delete','sm','danger'],edit:['edit','sm','text'],
 back:['arrow-left','navigation','text'],forward:['chevron-right','sm','muted',['text']],more:['ellipsis','sm','text'],
 history:['history','sm','primary',['white','danger']],undo:['rollback','sm','danger'],setting:['setting','action','primary'],
 search:['search','lg','muted'],refresh:['refresh','navigation','text'],info:['info-circle-filled','xs','primary'],
 warning:['error-triangle','sm','danger'],calendar:['calendar','sm','muted'],star:['star','navigation','text'],
 'star-selected':['star-filled','navigation','primary'],upload:['upload','action','primary'],download:['download','action','primary'],
 import:['folder-import','action','primary'],export:['folder-export','action','primary'],file:['file','action','primary'],
 archive:['folder','xl','primary'],check:['check','control','success'],error:['error-circle','sm','danger'],close:['close','md','muted'],
 menu:['view-list','navigation','text'],update:['refresh','action','primary'],time:['time','sm','muted'],filter:['filter','sm','muted']
};
module.exports={version:'0.4.7',rendererVersion:'2.6.2',colors,levels,icons,pixels:192};
