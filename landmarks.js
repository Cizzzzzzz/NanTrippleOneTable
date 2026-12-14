// Hand-drawn 48-unit symbols. Match type, colour and weight to the small
// printed pictograms on the public spaces. No external font or image fetch.
export const landmarks={
  榕巷:'<path fill="#f3c488" d="M21 20v12l-6 10h18l-6-10V20Z"/><path fill="#71b792" d="M13 28C0 28 0 14 11 13Q13 3 23 5q10-2 13 8c13 0 12 17-2 15l-10-2z"/><path d="M9 42h30M24 31v-9m0 4-7-7m7 5 6-6M10 27v6m26-5v7"/>',
  茶亭街:'<path fill="#fff6d6" d="M10 19h28v21H10z"/><path fill="#db7361" d="M3 15Q14 17 24 6q10 11 21 9l-5 6H8z"/><path d="M7 42h34M15 22v18m18-18v18M24 7V3M19 32h10v4H19z"/>',
  柳堤:'<path fill="#83bc88" d="M5 25Q4 4 22 6q19-3 21 20l-6-8v10l-8-12v9L19 14 9 29v-8z"/><path d="M23 18q-6 10-6 22m4 0q0-12 6-18M4 40h21"/><path stroke="#34878b" d="M28 35h13m-9 5h13"/>',
  望江街:'<path fill="#fff8de" d="M5 35V12q20 8 38 0v23h-6C34 18 14 18 11 35Z"/><path d="M6 20q17 7 36 0M13 15v7m11-6v8m11-9v7"/><path stroke="#358a9c" d="M4 40q5-4 10 0t10 0 10 0 10 0"/>',
  云山路:'<circle cx="34" cy="11" r="6" fill="#f5c160"/><path fill="#91bca1" d="M2 40 19 9l10 18 5-7 12 20Z"/><path fill="#fffdf1" d="M12 22 19 9l8 15-6-2-3 4z"/><path d="m29 27 4 7"/>',
  朝阳里:'<circle fill="#ffc64e" cx="24" cy="24" r="12"/><path d="M24 2v5m0 34v5M2 24h5m34 0h5M9 9l3 3m24 24 3 3M9 39l3-3m24-24 3-3"/>',
  松园:'<path d="M8 43h32M24 30v12" stroke-width="4"/><path fill="#4b9f80" d="m24 3-12 15h6L8 29h8l-9 8h34l-9-8h8L30 18h6Z"/><path d="M20 28h8"/>',
  书院路:'<path fill="#fffbe6" d="M24 13Q14 6 4 8v28q11-2 20 5 9-7 20-5V8q-10-2-20 5Z"/><path d="M24 13v28M10 16l8 2m-8 5 8 2m12-7 8-2m-8 9 8-2"/>',
  长乐巷:'<path d="M24 2v5M15 8h18m-18 30h18m-9 1v7m-5-6v4m10-4v4"/><path fill="#ec7865" d="M15 9h18c11 4 11 23 0 28H15C4 32 4 13 15 9Z"/><path d="M20 10q-8 12 0 26m8-26q8 12 0 26M8 23h32"/>',
  学府街:'<path fill="#fff0ce" d="M11 21h26v14q-13 8-26 0z"/><path fill="#ac9bd4" d="m2 16 22-10 22 10-22 11Z"/><path d="M42 18v15m-2 3h4l-2-4z"/>',
  荷塘:'<path fill="#f4b7a8" d="M24 34Q6 33 4 15q13 0 20 12 7-12 20-12-2 18-20 19Z"/><path fill="#ffddbd" d="M24 34Q9 24 24 5q15 19 0 29Z"/><path fill="#68ae86" d="M24 35Q10 30 4 35q9 11 20 2 11 9 20-2-6-5-20 0Z"/>',
  清溪路:'<path fill="#81c9d6" d="M24 4Q10 21 10 29a14 14 0 0 0 28 0Q38 21 24 4Z"/><path d="M16 29q1 7 8 8" stroke="#fffbe3" stroke-width="4"/>',
  金帆街:'<path fill="#e77b5c" d="M26 5v23H7z"/><path fill="#fffbea" d="m30 12 11 16H30z"/><path d="m4 33 6 7h28l6-7Zm21-5v5" fill="#efd6a1"/>',
  滨海路:'<path d="M20 6h8v6h-8zM16 13h16v8H16zM12 22h24m-18 0-4 20h20l-4-20Z" fill="#fff4cf"/><path d="m16 29 15-5 1 7-17 5Z" fill="#e36b58"/><path d="m5 14 6 2m26 0 6-2M9 42h30"/>',
  日光湾:'<path d="M8 29a16 16 0 0 1 32 0" fill="#f7bc51"/><path d="M24 3v5m-15 0 3 4m27-4-3 4M3 19l4 2m38-2-4 2"/><path stroke="#23787c" d="M4 30q5-4 10 0t10 0 10 0 10 0M4 38q5-4 10 0t10 0 10 0 10 0"/>',
  星洲大道:'<path fill="#ffdb79" d="m24 3 6 14 15 1-12 10 4 16-13-9-13 9 4-16L3 18l15-1Z"/><path d="m24 16-3 6-6 1"/>',
  环岛路:'<path d="M3 42q5-14 28-10l14 10Z" fill="#f6d297"/><path d="M20 33q0-13 6-18m-1 16q0-10 4-14"/><path fill="#6ca97e" d="M26 14Q13 0 6 13l12 1Q7 17 9 26l17-10 15 11q2-10-9-13l11-3q-8-12-17 3Z"/>',
  明珠路:'<path fill="#a7cfe2" d="M12 8h24l9 12-21 21L3 20Z"/><path d="M4 20h40M12 9l4 11 8 21 8-21 4-11M16 20l8-12 8 12"/><path d="m12 8 4 12h16l4-12Z" fill="#fff" opacity=".4"/>',
  物业税:'<path fill="#fff5cb" d="M8 18v22h32V18L24 6Z"/><path d="M3 21 24 3l21 18" stroke-width="4"/><path d="m18 34 12-12"/><circle cx="19" cy="23" r="2"/><circle cx="29" cy="33" r="2"/>'
}
