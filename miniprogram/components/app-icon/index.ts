import { resolveIcon } from './resolve';
Component({
  properties:{semantic:{type:String,value:''},level:{type:String,value:''},tone:{type:String,value:''}},
  data:{src:'',resolvedLevel:'sm'},
  observers:{'semantic, level, tone':function(semantic:string,level:string,tone:string) {
    const icon=resolveIcon(semantic,level,tone),src=icon?.src || '',resolvedLevel=icon?.level || 'sm';
    if (src !== this.data.src || resolvedLevel !== this.data.resolvedLevel) this.setData({src,resolvedLevel});
  }}
});
