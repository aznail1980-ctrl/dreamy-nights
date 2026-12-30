'use strict';
(() => {
 const R=window.DreamRenderer.prototype,enemy=R.enemy,P=window.DREAM_PURIFICATION;
 R.enemy=function(e){
  if(!e.dead||!e.purification)return enemy.call(this,e);
  const pose=P.pose(e,this.r.settings.reducedMotion);if(!pose)return;
  const current=window.DREAM_MOTION_ART.creatures[e.variant||e.type],gentle=P.forms[pose.form];
  if(!current||!gentle)return enemy.call(this,e);
  const c=this.ctx,height=current.height,draw=(spec,alpha,frame=0,bow=0)=>{
   if(alpha<=0)return;const box=spec.frames[frame],pivot=spec.pivots[frame],scale=spec.scale*height/spec.height;
   c.save();c.translate(pose.x,pose.y-pose.rise);c.scale(pose.face,1);c.globalAlpha=alpha;
   c.rotate(bow);c.scale(1+bow*.25,1-bow*.7);
   c.drawImage(this.images[spec.key],...box,(box[0]-pivot[0])*scale,(box[1]-pivot[1])*scale,box[2]*scale,box[3]*scale);c.restore();
  };
  c.save();c.globalAlpha=1-pose.release;this.ellipse(pose.x,(e.floorY??pose.y)+3,Math.min(80,height*.3),5,'#49657622');c.restore();
  // A great worry unwinds: it shrinks into the light that dream-fx draws around it.
  const shrink=e.purification.big?Math.min(1,Math.max(0,(e.purification.elapsed-1.3)/1.1)):0;
  draw(current,pose.dark,current.actionFrames?.hurt??0);
  if(shrink<1){
   c.save();if(shrink){const k=1-.7*shrink;c.translate(pose.x,pose.y);c.scale(k,k);c.translate(-pose.x,-pose.y);}
   draw(gentle,pose.gentle*(1-shrink),pose.frame,pose.bow);c.restore();
  }
  if(pose.gentle>.1){
   c.save();c.globalAlpha=pose.gentle;
   // Of friends freed side by side only the first one speaks (the left one, if at the same moment).
   const mine=e.purification.elapsed,hushed=this.r.enemies.some(o=>o!==e&&o.dead&&o.fade>0&&o.purification&&Math.abs(o.x-e.x)<320&&Math.abs(o.y-e.y)<120&&(o.purification.elapsed>mine||o.purification.elapsed===mine&&o.x<e.x));
   if(!hushed&&pose.elapsed>.38&&pose.elapsed<2.55)this.steady(pose.x,pose.y-height-20-pose.rise,()=>{
    const matrix=c.getTransform(),surface=c.canvas.getBoundingClientRect().width/c.canvas.width;
    const font=Math.max(16,11/Math.max(.2,surface*Math.hypot(matrix.a,matrix.b)));
    c.font=`700 ${font}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
    const w=c.measureText(pose.message).width+font,y=pose.y-height-20-pose.rise;
    this.round(pose.x-w/2,y-font*1.3,w,font*1.8,font*.4,'#fff7e9','#acd4c3');
    this.text(pose.message,pose.x,y,font,'#3c6468','center',700);
   });
   c.restore();
  }
 };
})();
