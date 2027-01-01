// Older page fixtures now model native query/scroll APIs and render-commit callbacks.
// Revision02 tests supply deferred/failing implementations separately.
function bindNativePage(page){
 if(!page || page.data.drawerOpen===undefined)return page;
 const commit=page.setData;
 page.setData=function(p,done){commit.call(this,p);if(done)done();};
 if(!global.wx.createSelectorQuery)global.wx.createSelectorQuery=()=>{
  const q={selectViewport(){return q;},scrollOffset(){return q;},select(){return q;},boundingClientRect(){return q;},
   exec(done){done([{scrollTop:page._testScrollTop||0},{height:1000}]);return q;}};return q;
 };
 if(!global.wx.pageScrollTo)global.wx.pageScrollTo=o=>{page._testScrollTop=o.scrollTop;if(o.complete)o.complete({errMsg:'pageScrollTo:ok'});};
 return page;
}
module.exports={bindNativePage};
