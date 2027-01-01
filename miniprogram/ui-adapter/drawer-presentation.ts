import { isDevelopment } from '../services/app-environment';

// Presentation only: one capture on open, one restore on close, no touchmove work.
export const drawerFreezeData = { homeFreezeStyle: '', homeFrozenHeight: 0 };
interface DrawerPage {
  data: { busy:boolean; drawerOpen:boolean; pageScrollLocked:boolean; development:boolean };
  setData(patch:Record<string,unknown>, callback?:()=>void):void;
}
interface ScrollState {
  epoch:number; phase:'idle'|'capturing'|'open'|'restoring'; scrollTop:number;
  after?:()=>void; actionPending:boolean;
}
const states = new WeakMap<object,ScrollState>();
function state(page:DrawerPage):ScrollState {
  let value=states.get(page);
  if (!value) { value={epoch:0,phase:'idle',scrollTop:0,actionPending:false}; states.set(page,value); }
  return value;
}
function debug(page:DrawerPage,step:string):void {
  if (page.data.development && isDevelopment()) console.info('[drawer-interaction]',step);
}
export function openDrawerPresentation(page:DrawerPage):void {
  const s=state(page);
  if (page.data.busy || page.data.drawerOpen || s.phase!=='idle') return;
  s.phase='capturing'; const epoch=++s.epoch;
  const current=()=>states.get(page)===s && s.epoch===epoch && s.phase==='capturing';
  const failure=()=>{
    if (!current()) return;
    s.phase='idle'; page.setData({actionError:'无法读取页面滚动位置，请重新打开菜单'});
  };
  try {
    const query=wx.createSelectorQuery();
    query.selectViewport().scrollOffset();
    query.select('.home-page').boundingClientRect();
    query.exec(results=>{
      if (!current()) return;
      if (page.data.busy) { s.phase='idle'; return; }
      const offset=results[0] as {scrollTop?:number}|null;
      const rect=results[1] as {height?:number}|null;
      if (!offset || !rect || typeof offset.scrollTop!=='number' || !Number.isFinite(offset.scrollTop) ||
          typeof rect.height!=='number' || !Number.isFinite(rect.height) || rect.height<=0) { failure(); return; }
      s.scrollTop=Math.max(0,offset.scrollTop); s.phase='open';
      page.setData({drawerOpen:true,pageScrollLocked:true,homeFrozenHeight:rect.height,
        homeFreezeStyle:'position:fixed;left:0;right:0;width:100%;top:-'+s.scrollTop+'px;'});
      debug(page,'page-lock:on');
    });
  } catch { failure(); }
}
export function closeDrawerPresentation(page:DrawerPage,after?:()=>void):void {
  const s=state(page);
  if (s.phase==='restoring') { if (after && !s.after) s.after=after; return; }
  const frozen=s.phase==='open';
  ++s.epoch;
  if (!page.data.drawerOpen && !page.data.pageScrollLocked && !frozen) {
    s.phase='idle'; if (after) after(); return;
  }
  s.phase='restoring'; s.after=after; const epoch=s.epoch;
  let restoreStarted=false;
  const finish=()=>{
    if (states.get(page)!==s || s.epoch!==epoch || s.phase!=='restoring') return;
    s.phase='idle'; const action=s.after; s.after=undefined; debug(page,'page-lock:off');
    if (action) action();
  };
  page.setData({drawerOpen:false,pageScrollLocked:false,homeFreezeStyle:'',homeFrozenHeight:0},()=>{
    if (restoreStarted || states.get(page)!==s || s.epoch!==epoch) return;
    restoreStarted=true;
    if (!frozen) { finish(); return; }
    try { wx.pageScrollTo({scrollTop:s.scrollTop,duration:0,complete:finish}); }
    catch { finish(); } // Restoration failure must not swallow an accepted menu action.
  });
}
export function runDrawerAction(page:DrawerPage,action:string,execute:(action:string)=>void):void {
  const s=state(page);
  if (s.actionPending) return;
  s.actionPending=true;
  closeDrawerPresentation(page,()=>{
    try { execute(action); }
    catch (error) { page.setData({actionError:error instanceof Error?error.message:String(error)}); }
    finally { s.actionPending=false; }
  });
}
export function disposeDrawerPresentation(page:DrawerPage):void { states.delete(page); }
