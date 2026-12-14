import {total,invoice,position,identity,qualify,validPick,reserveGift,titles,shops} from './model.js'
import {my,nameOf,amount,describe,ico,art,safe,avatar,card,deck,gem,off,local} from './board.js'
const line=(name,value)=>`<p><span>${name}</span><b>${value}</b></p>`
const row=(key,label,disabled=false,main=false)=>`<button data-op="${key}" ${off(disabled)} class="${main?'main':''}">${label}</button>`
const group=html=>'<div class="actions">'+html+'</div>'
const wrap=html=>'<div class="bill">'+html+'</div>'
function info(v,u){
  const p=v.data.players.find(a=>a.seat===u.seat)
  return `<div class="bio">${avatar(u)}<div><h3>${safe(u.name)}</h3><small>${u.seat?u.seat+' 号席':'旁观'} · 头像编号 ${u.avatar}</small></div></div>
    <p class="identifier">局内 ID　<code>${safe(u.id)}</code></p>`+(p?
    wrap(line('声望',p.score)+line('持有',amount(p.wallet,'无'))+line('永久减免',amount(p.discount,'无'))+line('预留',p.held+' 张'))+
    '<h3>收藏 · '+(p.stock.length+p.portraits.length)+'</h3><div class="assets">'+
    [...p.stock,...p.portraits].map(c=>`<span>${art(c.art,'',c.id)}${c.name} +${c.points}</span>`).join('')+'</div>':'')
}
function history(v){
  const verbs={rules:'设置桌规',collect:'调整筹码',reserve:'预留',draw:'暗抽',purchase:'购入',claim:'领取',pass:'让过',finish:'提议结算',vote:''}
  return v.data.events.map(a=>`<div class="event"><small>第 ${a.round} 轮</small> <strong>${nameOf(v,a.seat)}</strong> ${verbs[a.type]}
    ${a.type==='draw'?shops[+a.source.at(-1)]+'牌堆':a.name}${a.points?' · +'+a.points+' 声望':''}
    <div>${a.delta.map((n,i)=>n?(n>0?'+':'−')+amount(a.delta.map((m,j)=>i===j?m:0)):'').join(' ')}</div></div>`).join('')||'<p>暂无行动记录。</p>'
}
function instructions(s){
  const d=s.v.data,a=d.settings
  return `<div class="notes">
  <h3>收集宝石，累积声望</h3>
  <p>先看商贸牌下方的费用，拿取所需宝石。买入商贸牌后，每张牌都能永久省下一枚同色宝石。三组市集可以随时切换。终局时声望最高者获胜。</p>
  <p>按席位轮流行动。可选拿取或退回筹码、购买、预留、暗抽或领取人物牌。点击「更多」可以让过本次行动或发起结算。</p>
  <p><b>拿取</b>　每次最多选 ${a.maxPick} 枚，${a.duplicates?'允许重复选同色':'只能取不同色'}。持有上限 ${a.capacity} 枚，可先退回再提交。点击已选筹码可逐枚撤销。</p>
  <p><b>拖动</b>　拖筹码到自己或底栏暂选，拖回池里撤销。持有栏拖回池里可退筹。把牌拖到预留区或底栏可查看，松开后仍需确认。触屏可从牌右上角宝石处拖动。</p>
  <p><b>购买</b>　牌面上方的宝石代表永久减免，下方是费用。买入后获得声望与一份同色减免。黄金可代替任意色，在账单中调整用量。市集会自动补牌。</p>
  <p><b>预留</b>　选明牌预留，或点右侧牌堆暗抽，合计最多 ${a.storage} 张。暗抽仅本人可见。${a.reserveGold?'有库存且未满仓时一并获得 1 枚黄金。':''}预留牌可在后续回合购买。</p>
  <p><b>人物</b>　永久减免达到人物列出的要求时可选择领取，不消耗减免。人物牌和商贸牌上的王冠代表声望。</p>
  <p><b>结算</b>　${a.rounds?'完成 '+a.rounds+' 轮后自动计分。':'本桌不限轮数。'}全员同意结算，或市集与预留区全部清空时结束。最高声望获胜，同分并列。</p></div>`+
  group(row('options','桌规设置',false,true)+row('close','知道了'))
}
function options(s){
  const d=s.v.data,c=d.settings
  const edit=s.mine&&!d.steps
  const field=(key,label,opts)=>`<label>${label}<select name="${key}"${off(!edit)}>${opts.map(n=>`<option value="${n}" ${n===c[key]?'selected':''}>${n||'不限'}</option>`).join('')}</select></label>`
  const toggle=(key,label)=>`<label>${label}<input name="${key}" type="checkbox" ${c[key]?'checked':''}${off(!edit)}></label>`
  return `<p>${edit?'首席可在第一步行动前调整，所有席位同步生效。':'桌规仅首席可在第一步前调整。'}</p>
    <div class="fields">${field('maxPick','单次取筹上限',[1,2,3,4,5])}${toggle('duplicates','允许同色多取')}${field('capacity','持有筹码上限',[5,6,7,8,9,10,11,12,13,14,15,16,17,18])}
    ${field('storage','预留上限',[1,2,3,4,5])}${toggle('reserveGold','预留附赠黄金')}${field('rounds','结算轮数',[0,1,5,10,12,15,20,25,30,40,50])}</div>`+
    group(row('rules','返回说明')+(edit?row('save','应用桌规',false,true):''))
}
export function panel(s,o){
  const v=s.v,d=v.data,p=my(v)
  const [key,arg]=o.panel.split(':')
  let title='',html=''
  const room=p&&p.held<d.settings.storage
  const gift=room?(reserveGift(d,p)?'本次预留同时获得 '+gem(5)+' 1 枚。':'本次不附赠黄金。'):p?'预留区已满，请先购买一张。':'观众只能查看。'
  if(key==='card'){
    const place=position(d,d.hand,arg)
    if(!place)return ''
    const {card:c,stored}=place
    const q=p&&invoice(p,c,o.gold)
    title=stored?'预留牌':'商贸牌 · '+shops[c.pack]
    html=`<div class="inspect">${card(c,p,true)}<div><h3>${c.name}</h3>
      <p>${ico('crown')} +${c.points} 声望</p><p>永久减免 ${gem(c.color)} 1</p>
      <small>${stored?'仅你可购买':'购入后从同堆补牌'}</small></div></div>`
    if(p){
      const deficit=total(q.required)-p.wallet[5]
      html+=wrap(line('牌面费用',amount(c.price))+line('减免后',amount(q.due))+
        (q.valid?line('实际支付',amount(q.payment))+'<p class="good">可以购买</p>':
          line('缺少的宝石',amount(q.required))+'<p class="warning">'+(p.wallet[5]?'用 '+p.wallet[5]+' 枚黄金抵扣后，':'')+'还差 '+deficit+' 枚</p>'))
      if(q.valid&&p.wallet[5]&&total(q.due)){
        html+='<h4>黄金抵扣 · 已用 '+total(q.use)+' / '+p.wallet[5]+'</h4><div class="payment">'+q.due.map((n,i)=>n?
          `<span>${gem(i)} ${row('less:'+i,'−',q.use[i]<=q.required[i])} ${q.use[i]} ${row('moreGold:'+i,'+',total(q.use)>=p.wallet[5]||q.use[i]>=n)}</span>`:'').join('')+'</div>'
      }
      html+=(!stored?'<p>'+gift+'</p>':'')+group((stored?'':row('reserve:'+c.id,ico('bookmark')+'预留',!s.mine||!room))+row('pay:'+c.id,'确认购买',!s.mine||!q.valid,true))
    }
  }else if(key==='portrait'){
    const c=d.portraits.find(x=>x.art===+arg)
    if(!c)return ''
    const ok=p&&qualify(p,c)
    title='人物牌'
    html=`<div class="inspect"><div class="panel-art">${local?art(c.art):ico('crown')}</div><div><h3>${c.name}</h3><p>${ico('crown')} +${c.points} 声望</p><small>领取时不消耗减免</small></div></div>`+
      wrap(line('所需减免',amount(c.need))+(p?line('还缺',amount(c.need.map((n,i)=>Math.max(0,n-p.discount[i])),'已满足')):''))+
      group(row('close','关闭')+row('claim:'+arg,'领取人物牌',!s.mine||!ok,true))
  }else if(key==='deck'){
    title='暗抽 · '+shops[arg]
    html='<div class="center">'+deck(+arg,d.left[arg],true)+'</div><p>从牌堆顶抽一张，放入个人预留区。只有你能看见牌面。</p><p>'+gift+'</p>'+
      group(row('close','取消')+row('draw:'+arg,'抽牌并预留',!s.mine||!room||!d.left[arg],true))
  }else if(key==='trade'&&p){
    title='拿取与退回'
    const why=validPick(d,p,o.take,o.give)
    const after=total(p.wallet)+total(o.take)-total(o.give)
    html=`<div class="trade"><div><span>筹码</span><span>池中</span><span>持有</span><span>退回 / 拿取</span></div>
    ${titles.map((name,i)=>{
      const diff=o.take[i]-o.give[i]
      return `<div><span>${gem(i)}${name}</span><span>${d.bank[i]-diff}</span><span>${p.wallet[i]+diff}</span>
      <span>${row('dec:'+i,'−',diff<=-p.wallet[i])}<b class="${diff?'good':''}">${diff>0?'+':''}${diff}</b>${row('inc:'+i,'+',diff>=0&&(i===5||diff>=d.bank[i]||total(o.take)>=d.settings.maxPick||(!d.settings.duplicates&&diff>0)))}</span></div>`
    }).join('')}</div>
    <p>拿取 ${total(o.take)} / ${d.settings.maxPick}　持有 ${after} / ${d.settings.capacity}</p>
    <p class="${why?'warning':'good'}">${why||'确认后转到下一席'}</p>`+
      group(row('clear','全部取消')+row('take','确认提交',!!why||!s.mine,true))
  }else if(key==='profile'||key==='observer'){
    title='玩家信息'
    html=info(v,key==='observer'?v.me:identity(v,+arg))
  }else if(key==='overview'){
    title='市集总览'
    html=d.rows.map((a,k)=>'<h4>'+shops[k]+'</h4><div class="list">'+a.map(c=>c?row('card:'+c.id,gem(c.color)+'<b>'+c.name+'</b><span>'+amount(c.price)+'</span><strong>+'+c.points+'</strong>'):'').join('')+'</div>').join('')
  }else if(key==='history'){title='最近行动';html=history(v)}
  else if(key==='rules'||key==='how'){title='牌桌说明';html=instructions(s)}
  else if(key==='options'){title='桌规设置';html=options(s)}
  else if(key==='more'){
    title='更多操作'
    html='<p>让过会结束本次行动。提议结算后，所有玩家同意才会结束对局。</p>'+group(row('pass','让过',!s.mine)+row('finish','提议结算',!s.mine||!d.steps,true))
  }else if(key==='result'&&v.status!=='active'){
    const entries=[...v.results].sort((a,b)=>b.score-a.score)
    const won=entries.filter(x=>x.score===entries[0].score)
    title='本桌结算'
    const breakdown=x=>{
      const member=d.players.find(p=>p.seat===x.seat)
      if(!member)return line(nameOf(v,x.seat),x.score+' 分')
      const points=xs=>total(xs.map(c=>c.points))
      return '<div class="summary-row">'+avatar(identity(v,x.seat))+'<span><b>'+nameOf(v,x.seat)+'</b><small>商贸 '+points(member.stock)+' 分　人物 '+points(member.portraits)+' 分</small></span><strong>'+x.score+' 分</strong></div>'
    }
    html=(v.status==='aborted'?'<p>本局已中止。</p>':`<div class="win">${ico('trophy')}<h3>${won.map(x=>nameOf(v,x.seat)).join('、')}${won.length>1?' 并列':''}获胜</h3></div>`+'<p class="summary-round">共完成 '+d.steps+' 次行动 · 第 '+d.round+' 轮</p>'+wrap(entries.map(breakdown).join('')))+group(row('close','回看牌桌')+row('back','返回房间',false,true))
  }
  return title?`<div class="heading"><h2 id="title">${title}</h2><button aria-label="关闭" data-op="close">${ico('x')}</button></div>${html}`:''
}
