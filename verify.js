const fs = require('fs');
const code = fs.readFileSync('data.js', 'utf8');
const fn = new Function(code + '\nreturn {ATTRS,CITIES,FAMILIES,TALENTS,DIFFICULTIES,JOBS,SKILLS,EVENTS,ACHIEVEMENTS,ENDINGS,RANKS,EQUIPMENTS,GACHA_LINES};');
const D = fn();
let errs = [];
const ids = {};
D.EVENTS.forEach(e => { if (ids[e.id]) errs.push('dup event id ' + e.id); ids[e.id] = 1; });
const skillIds = new Set(D.SKILLS.map(s => s.id));
const jobNames = new Set(D.JOBS.map(j => j.name));
D.EVENTS.forEach(e => {
  if (e.job && !jobNames.has(e.job)) errs.push('event ' + e.id + ' bad job ' + e.job);
  (e.choices || []).forEach((c, i) => {
    if (c.effects && c.effects.skills) c.effects.skills.forEach(sid => { if (!skillIds.has(sid)) errs.push('event ' + e.id + ' ch' + i + ' bad skill ' + sid); });
    if (c.req && c.req.skills) c.req.skills.forEach(sid => { if (!skillIds.has(sid)) errs.push('event ' + e.id + ' ch' + i + ' req bad skill ' + sid); });
    if (c.req && c.req.attrs) for (const k in c.req.attrs) if (!D.ATTRS.includes(k)) errs.push('event ' + e.id + ' req bad attr ' + k);
    if (c.effects && c.effects.attrs) for (const k in c.effects.attrs) if (!D.ATTRS.includes(k)) errs.push('event ' + e.id + ' ch' + i + ' eff bad attr ' + k);
  });
});
const CRISIS = { coder: 'prog_35', host: 'host_35', civ: 'civ_35', biz: 'biz_35', free: 'free_35', factory: 'fac_35' };
Object.values(CRISIS).forEach(id => { if (!ids[id]) errs.push('crisis missing event ' + id); });
D.JOBS.forEach(j => { if (typeof j.salary !== 'function') errs.push('job ' + j.id + ' no salary fn'); if (typeof j.retire !== 'function') errs.push('job ' + j.id + ' no retire fn'); });
D.TALENTS.forEach(t => { if (t.attr) for (const k in t.attr) if (!D.ATTRS.includes(k)) errs.push('talent ' + t.name + ' bad attr ' + k); });
D.EQUIPMENTS.forEach(eq => { if (eq.attr) for (const k in eq.attr) if (!D.ATTRS.includes(k)) errs.push('equip ' + eq.name + ' bad attr ' + k); });
D.ENDINGS.forEach(e => { if (typeof e.cond !== 'function') errs.push('ending ' + e.id + ' no cond'); });
D.ACHIEVEMENTS.forEach(a => { if (typeof a.cond !== 'function') errs.push('ach ' + a.id + ' no cond'); });
console.log('events:', D.EVENTS.length, 'talents:', D.TALENTS.length, 'jobs:', D.JOBS.length, 'skills:', D.SKILLS.length, 'endings:', D.ENDINGS.length, 'achs:', D.ACHIEVEMENTS.length, 'equips:', D.EQUIPMENTS.length);
if (errs.length) { console.log('ERRORS:'); errs.forEach(e => console.log(' - ' + e)); process.exit(1); } else console.log('ALL DATA OK');
