// World-space direction towards the sun. Weather blends the elevation
// and azimuth continuously so cloud shading follows the same key light.
export function sunAxis(vec,dusk){
 return vec.set(-.93,.94-.71*dusk,.53-.78*dusk).normalize()
}
