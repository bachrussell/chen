window.createTopicPrism = (() => {
  const number = x => Number(x.toFixed(2));
  const point = p => p.map(number).join(',');
  const path = (d, attributes = '') => '<path d="' + d + '" ' + attributes + '/>';
  const polygon = (pts, fill) => path('M' + pts.map(point).join('L') + 'Z', 'fill="' + fill + '"');
  const line = (pts, color, width=1) => path('M' + pts.map(point).join('L'), 'fill="none" stroke="' + color + '" stroke-width="' + width + '"');
  const ellipse = (x,y,rx,ry,fill,extra='') => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+extra+'/>';
  const stops = colors => colors.map(([p,c,a=1]) => '<stop offset="'+p+'%" stop-color="'+c+'" stop-opacity="'+a+'"/>').join('');
  const linear = (id,coords,colors) => '<linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="'+coords[0]+'" y1="'+coords[1]+'" x2="'+coords[2]+'" y2="'+coords[3]+'">'+stops(colors)+'</linearGradient>';
  const radial = (id,colors) => '<radialGradient id="'+id+'">'+stops(colors)+'</radialGradient>';
  const sample = i => { const x=Math.sin(i*371.19+17.2)*16781.16; return x-Math.floor(x); };
  let serial = 0;

  return function createTopicPrism() {
    const element = document.createElement('div');
    element.className = 'plate optics';
    const prefix='plate'+(++serial)+'-';
    const ref = name => 'url(#'+prefix+name+')';
    const id = name => prefix+name;
    let defs='';
    function wash(name,x,y,rx,ry,color,opacity) {
      defs+=radial(id(name),[[0,color,opacity],[48,color,opacity*.45],[100,color,0]]);
      return ellipse(x,y,rx,ry,ref(name));
    }
    function gradient(name,coords,colors){defs+=linear(id(name),coords,colors);return ref(name);}
    function blur(name,r){defs+='<filter id="'+id(name)+'" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="'+r+'"/></filter>';return ref(name);}
    function optics(){
      const soft=blur('soft',10), mist=blur('mist',28);
      let s=wash('air',835,238,800,480,'#556f99',.28)+wash('floor',945,485,680,116,'#36445f',.32)+wash('blue',1370,394,540,260,'#463672',.25);
      const a=[784,88], b=[567,386], c=[919,414], back=[[826,74],[615,364],[957,391]];
      const face=gradient('face',[627,110,869,420],[[0,'#a4c1dd',.57],[22,'#556b8a',.5],[48,'#081629',.88],[77,'#293e59',.75],[95,'#7490aa',.53],[100,'#d6d6d4',.7]]);
      const side=gradient('side',[807,148,976,361],[[0,'#dde7e8',.74],[14,'#4e6787',.69],[42,'#111b31',.85],[70,'#839ab4',.65],[79,'#313f59',.8],[100,'#101725',.87]]);
      const bottom=gradient('base',[700,330,720,417],[[0,'#192d4a',.3],[53,'#627992',.48],[90,'#c1d4de',.56],[100,'#2d3a54',.78]]);
      // Finite thickness and bevels give the transmitted and reflected light distinct surfaces.
      s+=polygon(back,'#31425a')+polygon([b,c,back[2],back[1]],bottom)+polygon([a,c,back[2],back[0]],side)+polygon([a,b,c],face);
      defs+='<clipPath id="'+id('front')+'">'+polygon([a,b,c],'white')+'</clipPath>';
      s+='<g clip-path="'+ref('front')+'">'+wash('faceglow',603,365,250,112,'#9fb3ce',.46);
      for(let k=0;k<19;k++){
        const x=578+k*6;
        s+=path('M'+x+' 402 Q745 349 797 '+(128+k*5),'fill="none" stroke="#adc3dd" opacity="'+number(.025+sample(k)*.06)+'" stroke-width="'+(1+sample(k+3)*3)+'"');
      }
      s+='</g>';
      // A secondary image in the rear bevel, attenuated by the glass.
      s+=polygon([a,back[0],[817,79],[791,90]],'#e4f0fa4a')
        +polygon([c,back[2],[952,392],[923,409]],'#c1d8f243')
        +line([[652,273],[748,244],[949,265]],'#d7dce533',1.1)
        +line([[639,287],[728,259],[941,277]],'#8ca8c125',.8);
      const edge=gradient('edge',[570,400,950,90],[[0,'#e6f6ff',.8],[24,'#7e9abe',.42],[52,'#e0ecff',.85],[80,'#9badc2',.32],[100,'#e5efff',.92]]);
      s+=line([b,a,c,b],edge,2.8)+line([a,back[0],back[2],c],edge,2.1)+line([b,back[1],back[2]],'#a4b8cf55',1.3)+line([back[1],back[0]],'#899db848',1);
      s+=line([[574,383],[784,95],[914,408],[574,383]],'#dae7ed66',.85)+line([[787,88],[825,77],[954,389]],'#eff3fa66',1.1);
      // Recalculate both interfaces for each angle and wavelength while keeping the entry point fixed.
      const entry=[650,272], leftNormal=Math.atan2(217,298),rightNormal=-Math.atan2(135,326);
      const angles=[-.27,-.14,-.27,-.40,-.27], startX=-720, endX=2020;
      function traces(index) {
        return angles.map(incidence => {
          const inside=leftNormal+Math.asin(Math.sin(incidence-leftNormal)/index);
          const slope=Math.tan(inside);
          const x=(784+(entry[1]-88-slope*entry[0])*135/326)/(1-slope*135/326);
          const y=entry[1]+slope*(x-entry[0]);
          const exitAngle=rightNormal+Math.asin(index*Math.sin(inside-rightNormal));
          return {exit:[x,y],end:[endX,y+(endX-x)*Math.tan(exitAngle)]};
        });
      }
      function animatedValue(attribute, values) {
        return '<animate attributeName="'+attribute+'" dur="12s" repeatCount="indefinite" calcMode="spline" '+
          'keyTimes="0;.25;.5;.75;1" keySplines=".32 .5 .68 1;.32 0 .68 .5;.32 .5 .68 1;.32 0 .68 .5" values="'+values.join(';')+'"/>';
      }
      function sweptLine(positions, color, width) {
        const shapes=positions.map(pts => 'M'+pts.map(point).join('L'));
        return '<path d="'+shapes[0]+'" fill="none" stroke="'+color+'" stroke-width="'+width+'">'+animatedValue('d',shapes)+'</path>';
      }
      const incoming=angles.map(angle => [[startX,entry[1]+Math.tan(angle)*(startX-entry[0])],entry]);
      let spectral='',inside='';
      const hues=[4,15,36,55,90,154,186,207,232,260,274];
      for(let k=0;k<48;k++){
        const u=k/47, ray=traces(1.53+.095*u);
        const z=u*(hues.length-1),j=Math.min(hues.length-2,Math.floor(z)),h=hues[j]+(hues[j+1]-hues[j])*(z-j);
        const color='hsl('+number(h)+' 94% 66%)';
        spectral+=sweptLine(ray.map(({exit,end})=>[exit,end]),color,4.8);
        if(k%4===0) inside+=sweptLine(ray.map(({exit})=>[entry,exit]),color,1.6);
      }
      const white=gradient('white',[120,390,654,270],[[0,'#d4dfff',.08],[34,'#fef1df',.42],[88,'#fff4dc',.93],[100,'#ffffff']]);
      s+='<g class="prism-beams">'+'<g filter="'+soft+'">'+sweptLine(incoming,'#f3dfb470',9)+'</g>'+sweptLine(incoming,white,2.7);
      defs+='<g id="'+id('fan')+'">'+spectral+'</g>';
      const falloff=gradient('falloff',[860,0,1680,0],[[0,'#fff'],[28,'#e5e5e5'],[65,'#929292'],[100,'#5c5c5c']]);
      defs+='<mask id="'+id('fade')+'" maskUnits="userSpaceOnUse" x="800" y="160" width="1300" height="1000"><rect x="800" y="160" width="1300" height="1000" fill="'+falloff+'"/></mask>';
      const fan='<use mask="'+ref('fade')+'" href="#'+id('fan')+'"/>';
      s+='<g filter="'+mist+'" opacity=".55">'+fan+'</g><g filter="'+soft+'" opacity=".8">'+fan+'</g><g opacity=".8">'+fan+'</g><g opacity=".72">'+inside+'</g>';
      const middle=traces(1.58);
      s+=sweptLine(middle.map(({exit})=>[entry,exit]),'#fff2d4bc',2.3)+wash('contact',650,272,33,16,'#fff5d7',.77);
      defs+=radial(id('exit'),[[0,'#f0e3ff',.66],[48,'#f0e3ff',.3],[100,'#f0e3ff',0]]);
      s+='<ellipse cx="'+middle[0].exit[0]+'" cy="'+middle[0].exit[1]+'" rx="38" ry="20" fill="'+ref('exit')+'">'+
        animatedValue('cx',middle.map(({exit})=>number(exit[0])))+animatedValue('cy',middle.map(({exit})=>number(exit[1])))+'</ellipse></g>';
      s+=wash('reflection',823,446,228,24,'#91a3c1',.27);
      for(let k=0;k<30;k++) {
        const y=450+k*.9;
        s+=path('M'+(605+sample(k)*130)+' '+y+' Q832 '+(426+k)+' '+(1010+sample(k+6)*220)+' '+(423+k*.8),'fill="none" stroke="#a9bed6" stroke-width=".8" opacity="'+number(.02+sample(k)*.07)+'"');
      }
      return s;
    }
    const art = optics();
    // Fine grain is a small deterministic tile shared by the whole viewport.
    defs+='<pattern id="'+id('grain')+'" width="137" height="127" patternUnits="userSpaceOnUse">';
    for(let i=0;i<146;i++)defs+=ellipse(number(sample(i)*137),number(sample(i+180)*127),.62,.5,i%2?'#fff':'#000');
    defs+='</pattern>';
    element.innerHTML='<svg aria-hidden="true" preserveAspectRatio="none"><defs>'+defs+'</defs>'+art+'<rect x="-1600" y="-1200" width="5500" height="4000" fill="'+ref('grain')+'" opacity=".12"/></svg>';
    return element;
  };
})();
