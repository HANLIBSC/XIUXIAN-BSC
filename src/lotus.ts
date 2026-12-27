// Eight pilgrimage stops climbing the banks of the sanctuary. The lotus,
// robe, fingers and face all belong to the same continuous sculpture.
export function carving({mesh,plinth,emit,box}){
 const towers=['Bell','Tower','Monastery','Spire']
 for(const s of [-1,1])for(let j=0;j<4;j++){
  const h=8+j*16,x=s*207,z=134-55*j
  mesh(towers[j],x,h,z,[25,26,34,31][j],-s*.65,0,true)
  plinth(x,z,h,21,0x655849)
  // Landings at the outer edge, with carved stone balusters.
  for(let i=-5;i<=5;i++){
   const a=i*.174
   emit(box,x-s*19*Math.cos(a),h+.73,z+19*Math.sin(a),.57,1.68,.57,0xbdb29b)
   emit(box,x-s*19*Math.cos(a+.087),h+1.28,z+19*Math.sin(a+.087),.32,.26,3.36,0xdacbb0,0,s*(a+.087))
  }
 }
}
