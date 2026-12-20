const shapes={
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42',
 moon:'M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z',
 system:'M4 3.5h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM12 17v3.5M8 20.5h8',
 Today:'M3 4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
 Practice:'M10 3a9 9 0 1 0 4 0M12 2v3m5 5-7 6 2-6 5-2Z',
 Vocabulary:'M3 5q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1ZM12 6v15',
 'AI Tutor':'M13 4H6a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h1v3l5-3h5a3 3 0 0 0 3-3v-4M7 11h5m-5 4h8m3-14 1.4 3.6L23 6l-3.6 1.4L18 11l-1.4-3.6L13 6l3.6-1.4Z',
 Mistakes:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4-7 4ZM12 7v3m0 3v.2',
 Progress:'M4 20v-6m6 6V9m6 11V4m5 16V9',
 Settings:'M10 2h4l.7 2.4 2.2 1.3 2.4-.5 2 3.6-1.7 1.9v2.6l1.7 1.9-2 3.6-2.4-.5-2.2 1.3L14 22h-4l-.7-2.4-2.2-1.3-2.4.5-2-3.6 1.7-1.9v-2.6L2.7 8.8l2-3.6 2.4.5 2.2-1.3ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 Listening:'M3 16v-4a9 9 0 0 1 18 0v5M3 13h4v8H5a2 2 0 0 1-2-2Zm18 0h-4v8h2a2 2 0 0 0 2-2Z',
 Speaking:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3',
 Writing:'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-7 2ZM14 5l5 5M3 15l6 6m5 0h7',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',chev:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6l4 2',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18',
 fire:'M12 2c1 6-6 6-4 11-2-1-2-3-2-4-7 12 10 18 13 7 2-5-2-10-7-14ZM12 21c-3-1-3-4 0-7 0 2 5 4 0 7Z',
 play:'M6 4l13 8-13 8z',pause:'M8 5v14m8-14v14',check:'M4 12l5 5L20 6',plus:'M5 12h14M12 5v14',x:'M5 5l14 14m0-14L5 19',
 sound:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-12q7 8 0 16',
 menu:'M3 6h18M3 12h18M3 18h18',repeat:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 spark:'M11 3l2.4 6.6L20 12l-6.6 2.4L11 21l-2.4-6.6L2 12l6.6-2.4ZM20 2v5m-2.5-2.5h5',
}
shapes.Reading=shapes.Vocabulary
export function icon(name,size=20){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]||shapes.spark}"/></svg>`}

