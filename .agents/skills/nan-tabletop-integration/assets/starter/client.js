import { mount, el, nameOf } from './ui.js'
mount((root, v, act) => {
  root.append(el('h2', '率先获得三分'))
  v.data.seats.forEach((s, i) => root.append(el('p', nameOf(v, s) + ' · ' + v.data.points[i])))
  if (v.canAct) root.append(el('button', '加一分', 'primary', () => act({ type: 'point' })))
})
