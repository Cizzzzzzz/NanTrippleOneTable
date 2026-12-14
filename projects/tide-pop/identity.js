const cpus=['海盐小鲨','蜜桃兔','橘子喵','青柠蛙']
export function user(view,actor){
  if(actor.seat<0)return {name:cpus[actor.skin],avatar:actor.skin,id:null,seat:actor.seat}
  return view.me.seat===actor.seat?view.me:view.players.find(u=>u.seat===actor.seat)
}
// Portrait colors follow the avatar across matches. Only the board uses
// the P1–P4 team colors, so two players can choose the same avatar.
export function avatarSkin(avatar){return ((avatar%4)+4)%4}
