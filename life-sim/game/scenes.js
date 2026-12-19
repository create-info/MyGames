// Life Odds — 程序化 2.5D 场景系统
// 无外部素材，全部用 Canvas 多边形绘制，可在网页与小游戏共用。

const C = {
  sky: '#cfe0e4', ground: '#d9cdb8', ink: '#1d2b36', muted: '#6b7c85',
  accent: '#e2643a', green: '#6b8f6a', water: '#7fa6b5', warm: '#e0b98a',
  window: '#fff4d8', roof: '#a4503f', wall: '#efe4cf'
};

function poly(ctx, pts, fill, stroke = null, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

// 等距立方体：底面中心 (x,y)，宽 w 深 d 高 h
function box(ctx, x, y, w, d, h, colors) {
  const top = [[x, y - h], [x + w, y - h + w * .45], [x + w - d, y - h + w * .45 - d * .45], [x - d, y - h - d * .45]];
  const front = [[x - d, y - h - d * .45], [x + w - d, y - h + w * .45 - d * .45], [x + w - d, y + w * .45 - d * .45], [x - d, y - d * .45]];
  const side = [[x + w - d, y - h + w * .45 - d * .45], [x + w, y - h + w * .45], [x + w, y + w * .45], [x + w - d, y + w * .45 - d * .45]];
  poly(ctx, front, colors.front || C.wall, C.ink, 1.2);
  poly(ctx, side, colors.side || '#cbbba2', C.ink, 1.2);
  poly(ctx, top, colors.top || C.warm, C.ink, 1.2);
}

function tree(ctx, x, y, s, t) {
  const sway = Math.sin(t * 1.2 + x) * 2 * s;
  poly(ctx, [[x - 3 * s, y], [x + 3 * s, y], [x + 2 * s, y - 18 * s], [x - 2 * s, y - 18 * s]], '#8a6a4a');
  ctx.beginPath(); ctx.arc(x + sway, y - 24 * s, 13 * s, 0, Math.PI * 2);
  ctx.fillStyle = C.green; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - 7 * s + sway, y - 18 * s, 9 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#7f9f72'; ctx.fill();
}

function person(ctx, x, y, s, t, color = C.accent) {
  const step = Math.sin(t * 6) * 3 * s;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y - 26 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 5 * s, y - 20 * s, 10 * s, 14 * s);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x - 2 * s, y - 6 * s); ctx.lineTo(x - 2 * s + step, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 6 * s); ctx.lineTo(x + 2 * s - step, y); ctx.stroke();
}

function ground(ctx, w, h, tint = C.ground) {
  ctx.fillStyle = tint; ctx.fillRect(0, h * .55, w, h * .45);
  ctx.strokeStyle = '#c4b49b'; ctx.lineWidth = 1;
  for (let i = -4; i < 12; i++) {
    ctx.beginPath(); ctx.moveTo(i * 80, h); ctx.lineTo(i * 80 + 160, h * .55); ctx.stroke();
  }
}

export const SCENES = {
  home: {
    id: 'home', zh: '老家 · 院子', en: 'Hometown · courtyard',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#d7c9a8');
      box(ctx, w * .28, h * .82, 130, 60, 88, { front: '#e8d9bd', side: '#cdbb9b', top: C.roof });
      ctx.fillStyle = C.window; ctx.fillRect(w * .28 - 34, h * .82 - 66, 26, 26);
      tree(ctx, w * .72, h * .86, 2.1, t);
      tree(ctx, w * .12, h * .8, 1.2, t + 1);
      person(ctx, w * .5, h * .84, 1.4, t);
      ctx.fillStyle = C.warm; ctx.beginPath(); ctx.arc(w * .84, h * .2, 26, 0, Math.PI * 2); ctx.fill();
    }
  },
  school: {
    id: 'school', zh: '学校 · 操场', en: 'School · playground',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#c9bfa4');
      box(ctx, w * .2, h * .78, 210, 70, 110, { front: '#e6dfd0', side: '#c9bdab', top: '#9c6a55' });
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = C.window;
        ctx.fillRect(w * .2 - 48 + i * 34, h * .78 - 84, 22, 24);
      }
      ctx.strokeStyle = C.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * .82, h * .78); ctx.lineTo(w * .82, h * .5); ctx.stroke();
      poly(ctx, [[w * .82, h * .5], [w * .92, h * .55], [w * .82, h * .6]], C.accent);
      for (let i = 0; i < 3; i++) person(ctx, w * .4 + i * 46, h * .88 + (i % 2) * 8, 1.1, t + i, i === 1 ? '#4a6fa5' : C.accent);
    }
  },
  factory: {
    id: 'factory', zh: '工厂 · 车间', en: 'Factory · workshop',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#bfb9a8');
      box(ctx, w * .18, h * .8, 230, 80, 100, { front: '#b9b6ad', side: '#9d9b93', top: '#7d7b74' });
      // 烟囱与烟
      ctx.fillStyle = '#8a857d'; ctx.fillRect(w * .72, h * .42, 26, h * .38);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(w * .72 + 13 + Math.sin(t + i) * 12, h * .4 - i * 22, 9 + i * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(120,120,120,${.28 - i * .05})`; ctx.fill();
      }
      // 传送带
      ctx.fillStyle = '#6b7c85'; ctx.fillRect(w * .08, h * .88, w * .84, 12);
      for (let i = 0; i < 5; i++) {
        const x = w * .1 + ((i * 90 + t * 60) % (w * .8));
        ctx.fillStyle = C.accent; ctx.fillRect(x, h * .86, 18, 12);
      }
      person(ctx, w * .5, h * .84, 1.2, t, '#4a6fa5');
    }
  },
  office: {
    id: 'office', zh: '写字楼 · 城市', en: 'Office tower · city',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#b9b7ae');
      box(ctx, w * .16, h * .84, 120, 60, 230, { front: '#7f9aa8', side: '#68818f', top: '#56707d' });
      box(ctx, w * .46, h * .82, 100, 50, 160, { front: '#9aa9ad', side: '#829296', top: '#708083' });
      box(ctx, w * .7, h * .86, 90, 45, 110, { front: '#b0aba1', side: '#979287', top: '#827d73' });
      for (let b = 0; b < 3; b++) {
        const bw = [120, 100, 90][b], bx = [w * .16, w * .46, w * .7][b], by = [h * .84, h * .82, h * .86][b];
        for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
          if ((row + col + b) % 4 === 0) continue;
          ctx.fillStyle = Math.sin(t * 2 + row + col) > 0 ? C.window : '#6d838d';
          ctx.fillRect(bx - 40 + col * 30, by - 180 + row * 30, 16, 12);
        }
      }
      // 车流
      for (let i = 0; i < 3; i++) {
        const x = (i * 220 + t * 90) % (w + 80) - 40;
        ctx.fillStyle = i === 1 ? C.accent : '#3f7d63';
        ctx.fillRect(x, h * .95, 42, 12);
        ctx.fillStyle = C.ink; ctx.fillRect(x + 6, h * .97, 8, 8); ctx.fillRect(x + 28, h * .97, 8, 8);
      }
    }
  },
  temple: {
    id: 'temple', zh: '寺庙 · 香火', en: 'Temple · incense',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#cbbfa4');
      // 塔
      for (let level = 0; level < 4; level++) {
        const y = h * .82 - level * 52;
        const sw = 150 - level * 24;
        box(ctx, w * .5 - sw / 2, y, sw, 46, 30, { front: '#c99b74', side: '#a97e5e', top: C.roof });
      }
      tree(ctx, w * .18, h * .84, 2, t);
      tree(ctx, w * .84, h * .82, 1.8, t + 2);
      // 香炉与烟
      ctx.fillStyle = '#7d6a55'; ctx.fillRect(w * .3, h * .86, 34, 20);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(w * .3 + 17 + Math.sin(t + i) * 6, h * .84 - i * 20, 7 + i * 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180,170,150,${.3 - i * .06})`; ctx.fill();
      }
      person(ctx, w * .62, h * .9, 1.2, t, C.accent);
    }
  },
  hospital: {
    id: 'hospital', zh: '医院 · 走廊', en: 'Hospital · corridor',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#cfd6d3');
      box(ctx, w * .22, h * .78, 200, 70, 120, { front: '#f0efe9', side: '#d6d8d2', top: '#9fb7bf' });
      ctx.fillStyle = C.accent;
      ctx.fillRect(w * .22 + 58, h * .78 - 78, 40, 12); ctx.fillRect(w * .22 + 72, h * .78 - 92, 12, 40);
      for (let i = 0; i < 3; i++) person(ctx, w * .58 + i * 50, h * .88, 1.1, t + i, i === 0 ? '#4a6fa5' : '#9aa8ae');
      ctx.fillStyle = '#fff'; ctx.fillRect(w * .78, h * .78, 70, 32);
      ctx.fillStyle = C.accent; ctx.fillRect(w * .79, h * .78 + 10, 26, 10);
    }
  },
  road: {
    id: 'road', zh: '马路 · 通勤', en: 'Road · commute',
    draw(ctx, w, h, t) {
      ctx.fillStyle = '#6b7c85'; ctx.fillRect(0, h * .5, w, h * .5);
      ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = 4; ctx.setLineDash([26, 26]);
      ctx.beginPath(); ctx.moveTo(0, h * .76); ctx.lineTo(w, h * .76); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const x = (i * 210 + t * 120) % (w + 120) - 60;
        ctx.fillStyle = [C.accent, '#4a6fa5', '#3f7d63', '#c68a3a'][i];
        ctx.fillRect(x, h * .58, 80, 24);
        ctx.fillStyle = C.ink; ctx.fillRect(x + 12, h * .61, 12, 12); ctx.fillRect(x + 56, h * .61, 12, 12);
      }
      tree(ctx, w * .12, h * .52, 1.4, t); tree(ctx, w * .88, h * .5, 1.6, t + 1);
    }
  },
  park: {
    id: 'park', zh: '公园 · 晚年', en: 'Park · later years',
    draw(ctx, w, h, t) {
      ground(ctx, w, h, '#b9c9a6');
      ctx.fillStyle = '#d5c8ad'; ctx.fillRect(0, h * .78, w, 26);
      for (let i = 0; i < 5; i++) tree(ctx, 60 + i * 145, h * .8 + (i % 2) * 10, 1.5 + (i % 3) * .3, t + i);
      // 长椅
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(w * .36, h * .84, 110, 10); ctx.fillRect(w * .36, h * .7, 110, 12);
      person(ctx, w * .42, h * .84, 1.2, t, C.accent);
      person(ctx, w * .5, h * .84, 1.2, t + 1, '#4a6fa5');
      ctx.beginPath(); ctx.arc(w * .84, h * .2, 24, 0, Math.PI * 2); ctx.fillStyle = C.warm; ctx.fill();
    }
  }
};

export function sceneForLife(life, event = null) {
  const id = event?.id || '';
  if (/school|teacher|library|exam|vocation|study|language|peer/i.test(id)) return SCENES.school;
  if (/job|work|factory|career|promotion|startup|debt|training|business|income/i.test(id)) return SCENES.factory;
  if (/office|city|migration|move|housing|network|cycle|credit/i.test(id)) return SCENES.office;
  if (/illness|hospital|checkup|meds|rehab|hospice|care/i.test(id)) return SCENES.hospital;
  if (/temple|volunteer|legacy|will|final|memory|last/i.test(id)) return SCENES.temple;
  if (/road|transport|travel|migration/i.test(id)) return SCENES.road;
  if (/love|marriage|parent|child|family|grand/i.test(id)) return SCENES.home;
  if (/retire|park|community|isolation|leisure|mobility/i.test(id)) return SCENES.park;
  if (!life) return SCENES.home;
  const age = life.age;
  if (age < 6) return SCENES.home;
  if (age < 18) return SCENES.school;
  if (age < 25) return SCENES.road;
  if (age < 60) return life.country.gdp < 12000 ? SCENES.factory : SCENES.office;
  return SCENES.park;
}

export function ambientFor(scene) {
  return ({
    home: 'nature', school: 'school', factory: 'factory', office: 'city',
    temple: 'temple', hospital: 'city', road: 'city', park: 'nature'
  })[scene.id] || 'nature';
}

// ---------- 可点选对象与实时数据面板 ----------
// 坐标为归一化 0..1，网页与小游戏共用。
export const HOTSPOTS = {
  home: [
    { id: 'house', x: .3, y: .62, zh: '自家房子', en: 'The house' },
    { id: 'yard', x: .72, y: .68, zh: '院子里的树', en: 'The yard tree' },
    { id: 'sun', x: .84, y: .2, zh: '今天的太阳', en: 'Today’s sun' }
  ],
  school: [
    { id: 'building', x: .3, y: .55, zh: '教学楼', en: 'School building' },
    { id: 'flag', x: .82, y: .45, zh: '操场旗杆', en: 'Flagpole' },
    { id: 'kids', x: .5, y: .78, zh: '同班同学', en: 'Classmates' }
  ],
  factory: [
    { id: 'workshop', x: .28, y: .55, zh: '车间', en: 'Workshop' },
    { id: 'chimney', x: .73, y: .45, zh: '烟囱', en: 'Chimney' },
    { id: 'belt', x: .5, y: .82, zh: '传送带', en: 'Conveyor' }
  ],
  office: [
    { id: 'tower', x: .25, y: .42, zh: '主楼', en: 'Main tower' },
    { id: 'glass', x: .52, y: .5, zh: '玻璃幕墙', en: 'Glass facade' },
    { id: 'traffic', x: .5, y: .9, zh: '楼下车流', en: 'Traffic below' }
  ],
  temple: [
    { id: 'pagoda', x: .5, y: .5, zh: '宝塔', en: 'Pagoda' },
    { id: 'incense', x: .3, y: .8, zh: '香炉', en: 'Incense burner' },
    { id: 'grove', x: .16, y: .7, zh: '古树', en: 'Old trees' }
  ],
  hospital: [
    { id: 'building', x: .32, y: .55, zh: '门诊楼', en: 'Clinic building' },
    { id: 'cross', x: .33, y: .63, zh: '急救标志', en: 'Emergency sign' },
    { id: 'ambulance', x: .82, y: .85, zh: '救护车', en: 'Ambulance' }
  ],
  road: [
    { id: 'cars', x: .5, y: .62, zh: '车流', en: 'Traffic' },
    { id: 'lane', x: .5, y: .8, zh: '车道线', en: 'Lane markings' },
    { id: 'trees', x: .12, y: .5, zh: '行道树', en: 'Street trees' }
  ],
  park: [
    { id: 'bench', x: .45, y: .78, zh: '长椅', en: 'Bench' },
    { id: 'tree', x: .3, y: .6, zh: '树荫', en: 'Shade' },
    { id: 'sun', x: .84, y: .2, zh: '午后的太阳', en: 'Afternoon sun' }
  ]
};

export function hotspotsFor(sceneId) { return HOTSPOTS[sceneId] || []; }

export function panelData(sceneId, hotspotId, life, lang = 'zh-CN') {
  const L = (v) => (typeof v === 'object' && v !== null ? (v[lang] || v['zh-CN'] || v.zh || v.en) : v);
  const c = life?.country || {};
  const data = {
    home: {
      house: [[L('家庭经济位置'), `P${Math.round((life?.family || 0) * 100)}`], [L('出生国'), L(c.zh || '') + ' ' + L(c.en || '')], [L('该国出生份额'), (c.weight || 0).toFixed(1) + '%']],
      yard: [[L('预期寿命'), (c.life || 0).toFixed(1) + ' ' + L('岁')], [L('当前健康'), Math.round(life?.health || 0)], [L('慢性病'), (life?.conditions || []).length]],
      sun: [[L('年龄'), life?.age || 0], [L('人生阶段'), life?.age < 15 ? L('童年') : life?.age < 60 ? L('工作') : L('退休')]]
    },
    school: {
      building: [[L('该国平均教育年限'), (c.edu || 0).toFixed(1)], [L('你的教育年限'), (life?.edu || 0).toFixed(1)], [L('义务教育强化'), life?.policy?.education ? L('开启') : L('关闭')]],
      flag: [[L('社会地位'), Math.round(life?.status || 0)], [L('通用技能'), (life?.skills?.general || 0).toFixed(1)]],
      kids: [[L('关系质量'), Math.round(life?.relations || 0)], [L('社会资本'), (life?.socialCapital || 0).toFixed(1)]]
    },
    factory: {
      workshop: [[L('当前职业'), L(life?.occupation?.zh || '临时工')], [L('人均 GDP'), '$' + (c.gdp || 0)], [L('技术技能'), (life?.skills?.technical || 0).toFixed(1)]],
      chimney: [[L('健康损耗'), Math.round(life?.health || 0)], [L('慢性病数量'), (life?.conditions || []).length], [L('全民医疗'), life?.policy?.healthcare ? L('开启') : L('关闭')]],
      belt: [[L('财富'), Math.round(life?.wealth || 0)], [L('债务'), (life?.debt || 0).toFixed(1)], [L('宏观状态'), life?.macroMemory?.slice(-1)[0] || 'normal']]
    },
    office: {
      tower: [[L('人均 GDP'), '$' + (c.gdp || 0)], [L('基尼系数'), (c.gini || 0).toFixed(1)], [L('当前职业'), L(life?.occupation?.zh || '临时工')]],
      glass: [[L('地位'), Math.round(life?.status || 0)], [L('社交技能'), (life?.skills?.social || 0).toFixed(1)]],
      traffic: [[L('财富得分'), Math.round(life?.wealth || 0)], [L('社会资本'), (life?.socialCapital || 0).toFixed(1)]]
    },
    temple: {
      pagoda: [[L('年龄'), life?.age || 0], [L('心理'), Math.round(life?.mental || 0)]],
      incense: [[L('慢性病'), (life?.conditions || []).join('、') || L('无')], [L('健康'), Math.round(life?.health || 0)]],
      grove: [[L('关系'), Math.round(life?.relations || 0)], [L('人生评分'), Math.round(life ? (life.health + life.mental + life.relations) / 3 : 0)]]
    },
    hospital: {
      building: [[L('UHC 覆盖'), (c.uhc || 0)], [L('全民医疗'), life?.policy?.healthcare ? L('开启') : L('关闭')]],
      cross: [[L('预期寿命'), (c.life || 0).toFixed(1)], [L('当前健康'), Math.round(life?.health || 0)]],
      ambulance: [[L('慢性病'), (life?.conditions || []).length], [L('债务'), (life?.debt || 0).toFixed(1)]]
    },
    road: {
      cars: [[L('宏观周期'), life?.macroMemory?.slice(-1)[0] || 'normal'], [L('人均 GDP'), '$' + (c.gdp || 0)]],
      lane: [[L('年龄'), life?.age || 0], [L('财富'), Math.round(life?.wealth || 0)]],
      trees: [[L('健康'), Math.round(life?.health || 0)], [L('心理'), Math.round(life?.mental || 0)]]
    },
    park: {
      bench: [[L('关系'), Math.round(life?.relations || 0)], [L('心理'), Math.round(life?.mental || 0)]],
      tree: [[L('社会保障'), life?.policy?.insurance ? L('开启') : L('关闭')], [L('健康'), Math.round(life?.health || 0)]],
      sun: [[L('年龄'), life?.age || 0], [L('人生评分'), Math.round(life ? (life.health + life.mental) / 2 : 0)]]
    }
  };
  return (data[sceneId]?.[hotspotId] || []);
}

// 统一绘制入口：渐变天空 + 场景 + 云与鸟，让动画更连贯。
export function drawScene(ctx, w, h, scene, t) {
  const skies = {
    home: ['#dce9e2', '#f7f1e6'], school: ['#cfe0e8', '#f7f1e6'],
    factory: ['#d6d9d2', '#eee9dc'], office: ['#b9d5e4', '#eaf0f1'],
    temple: ['#e8dcc7', '#f7f1e6'], hospital: ['#dcebef', '#f7f1e6'],
    road: ['#c4dbe6', '#eaf0f1'], park: ['#d6e8dc', '#f7f1e6']
  };
  const [top, bottom] = skies[scene.id] || skies.home;
  let g = null;
  try {
    g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
  } catch { g = null; }
  ctx.fillStyle = g || top; ctx.fillRect(0, 0, w, h);

  scene.draw(ctx, w, h, t);

  // 缓慢移动的云
  ctx.save(); ctx.globalAlpha = 0.34; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    const x = ((t * 7 + i * 280) % (w + 220)) - 110;
    const y = 26 + i * 20;
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 26, y - 7, 27, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 26, y + 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 户外场景的飞鸟
  if (['home', 'park', 'road', 'school', 'temple'].includes(scene.id)) {
    ctx.save(); ctx.strokeStyle = 'rgba(29,43,54,.42)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = ((t * 16 + i * 190) % (w + 140)) - 70;
      const y = 46 + i * 17 + Math.sin(t + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 6, y - 5, x + 12, y);
      ctx.quadraticCurveTo(x + 18, y - 5, x + 24, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
