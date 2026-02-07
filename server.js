const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'leaderboard.json');

function load(){
  try{
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw || '[]');
  }catch(e){ return []; }
}

function save(list){
  try{ fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), 'utf8'); }catch(e){ console.error('save error', e); }
}

app.get('/scores', (req, res) => {
  const list = load();
  list.sort((a,b)=>b.score - a.score || a.ts - b.ts);
  res.json(list.slice(0,100));
});

app.post('/scores', (req, res) => {
  const { name, score } = req.body || {};
  if(!name || typeof name !== 'string' || name.trim()==='') return res.status(400).json({error:'name required'});
  const s = Number(score);
  if(Number.isNaN(s)) return res.status(400).json({error:'score must be number'});
  const list = load();
  list.push({name: String(name).slice(0,32), score: s, ts: Date.now()});
  list.sort((a,b)=>b.score - a.score || a.ts - b.ts);
  const top = list.slice(0,100);
  save(top);
  res.json(top);
});

app.delete('/scores', (req, res) => {
  save([]);
  res.json({ok:true});
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log('Leaderboard server running on port', PORT));
