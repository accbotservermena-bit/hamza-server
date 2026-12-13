const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());
const PASS = "zzH";
const REAL_LINK = process.env.SUB_LINK || "";
let codes = [];
let blockedDevices = [];
function findCode(c){ return codes.find(x=>x.code===c); }
app.get('/', (req,res)=> res.send('HAMZA WIRE Server ON ✅'));
app.post('/check', (req,res)=>{
  const {code, device, deviceName} = req.body;
  const c = findCode(code);
  if(!c) return res.json({ok:false, msg:'❌ كود غالط'});
  if(c.blocked) return res.json({ok:false, msg:'🚫 هاد الكود مبلوكي'});
  if(c.expiresAt < Date.now()) return res.json({ok:false, msg:'❌ سالا الكود'});
  if(blockedDevices.includes(device)) return res.json({ok:false, msg:'🚫 هاد التيليفون مبلوكي'});
  if(c.used && c.deviceId && c.deviceId !== device) return res.json({ok:false, msg:'❌ الكود خدام فتيليفون آخر'});
  c.used = true; c.usedAt = Date.now(); c.deviceId = device; c.deviceName = deviceName || '';
  const token = 'tok_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  c.token = token; c.tokenExp = Date.now() + 15000;
  res.json({ok:true, token, expiresAt: c.expiresAt});
});
app.get('/go', (req,res)=>{
  const {token} = req.query;
  const c = codes.find(x=>x.token===token);
  if(!c || !c.tokenExp || c.tokenExp < Date.now()) return res.send('❌ انتهت الجلسة، عاود دخل');
  c.token = null; c.tokenExp = 0;
  if(!REAL_LINK) return res.send('❌ السيرفر ما فيهش رابط');
  return res.redirect(302, REAL_LINK);
});
function checkPass(req,res,next){
  if(req.body.pass !== PASS) return res.json({ok:false, msg:'pass غالط'});
  next();
}
app.post('/admin/gen', checkPass, (req,res)=>{
  const hours = req.body.hours || 24;
  const code = 'HAMZA-' + Math.random().toString(36).slice(2,6).toUpperCase() + '-' + Math.random().toString(36).slice(2,6).toUpperCase() + '-' + Math.random().toString(36).slice(2,6).toUpperCase() + '-' + Math.random().toString(36).slice(2,6).toUpperCase();
  codes.push({code, createdAt: Date.now(), expiresAt: Date.now()+hours*3600000, durationHours: hours, used:false, blocked:false});
  res.json({ok:true, code});
});
app.post('/admin/list', checkPass, (req,res)=> res.json({ok:true, codes, blockedDevices}));
app.post('/admin/block', checkPass, (req,res)=>{ const c=findCode(req.body.code); if(c) c.blocked=true; res.json({ok:true}); });
app.post('/admin/unblock', checkPass, (req,res)=>{ const c=findCode(req.body.code); if(c) c.blocked=false; res.json({ok:true}); });
app.post('/admin/blockAll', checkPass, (req,res)=>{ codes.forEach(c=>c.blocked=true); res.json({ok:true}); });
app.post('/admin/unblockAll', checkPass, (req,res)=>{ codes.forEach(c=>c.blocked=false); res.json({ok:true}); });
app.post('/admin/delete', checkPass, (req,res)=>{ codes = codes.filter(c=>c.code!==req.body.code); res.json({ok:true}); });
app.post('/admin/clear', checkPass, (req,res)=>{ codes=[]; res.json({ok:true}); });
app.post('/admin/clearExpired', checkPass, (req,res)=>{ codes = codes.filter(c=>c.expiresAt>Date.now()); res.json({ok:true}); });
app.post('/admin/blockDevice', checkPass, (req,res)=>{ if(req.body.device && !blockedDevices.includes(req.body.device)) blockedDevices.push(req.body.device); res.json({ok:true}); });
app.post('/admin/unblockDevice', checkPass, (req,res)=>{ blockedDevices = blockedDevices.filter(d=>d!==req.body.device); res.json({ok:true}); });
app.listen(process.env.PORT || 10000, ()=> console.log('ON'));
