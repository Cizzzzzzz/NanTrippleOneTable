// Grid positions are row-major. Time is measured on the server in 50 ms steps.
export const W = 15, H = 11, STEP = 50, LIMIT = 3600, FUSE = 46
export const neighbors = [0, -W, 1, W, -1]
export const upgrades = ['capacity', 'range', 'speed', 'shield']
export function next(pos, dir) {
  if ((dir === 2 && pos % W === W-1) || (dir === 4 && pos % W === 0)) return -1
  const n = pos + neighbors[dir]
  return n >= 0 && n < W * H ? n : -1
}
export function distance(a,b) {
  return Math.abs(a % W - b % W) + Math.abs(Math.floor(a/W) - Math.floor(b/W))
}
export function speed(p) { return 6 - p.speed }
export function footprint(map,pos,range) {
  const result = [pos]
  for(let d=1;d<=4;d++){
    let cell = pos
    for(let i=0;i<range;i++){
      cell = next(cell,d)
      if(cell < 0 || map[cell] === '#') break
      result.push(cell)
      if(map[cell] !== '.') break
    }
  }
  return result
}
