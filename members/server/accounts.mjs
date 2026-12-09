// Additive tables kept separate from existing purchase records and their trigger.
const schema = [
  "CREATE TABLE IF NOT EXISTS checkout_orders (session TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES members(uid), choice TEXT NOT NULL, currency TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', subscription TEXT, updated INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS checkout_orders_member ON checkout_orders(uid,created)",
  "CREATE TABLE IF NOT EXISTS member_favorites (uid TEXT NOT NULL REFERENCES members(uid), term TEXT NOT NULL, PRIMARY KEY(uid,term))",
  "CREATE TABLE IF NOT EXISTS lesson_results (uid TEXT NOT NULL REFERENCES members(uid), lesson TEXT NOT NULL, attempts INTEGER NOT NULL, correct INTEGER NOT NULL, last_correct INTEGER NOT NULL, PRIMARY KEY(uid,lesson))",
  "CREATE TRIGGER IF NOT EXISTS record_first_correct AFTER INSERT ON lesson_results WHEN NEW.last_correct=1 BEGIN INSERT INTO progress(uid,lesson,updated) VALUES(NEW.uid,NEW.lesson,unixepoch()) ON CONFLICT(uid,lesson) DO UPDATE SET updated=excluded.updated; END",
  "CREATE TRIGGER IF NOT EXISTS record_repeat_correct AFTER UPDATE ON lesson_results WHEN NEW.last_correct=1 BEGIN INSERT INTO progress(uid,lesson,updated) VALUES(NEW.uid,NEW.lesson,unixepoch()) ON CONFLICT(uid,lesson) DO UPDATE SET updated=excluded.updated; END",
  "CREATE TABLE IF NOT EXISTS stripe_catalog (choice TEXT PRIMARY KEY, price_id TEXT NOT NULL, enabled INTEGER NOT NULL, promotion TEXT NOT NULL DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS stripe_price_tiers (price_id TEXT PRIMARY KEY, tier TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS billing_snapshot (uid TEXT PRIMARY KEY REFERENCES members(uid), tier TEXT NOT NULL, expiry INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS member_visits (uid TEXT NOT NULL REFERENCES members(uid), day INTEGER NOT NULL, PRIMARY KEY(uid,day))",
  "CREATE TABLE IF NOT EXISTS member_policy (id INTEGER PRIMARY KEY CHECK(id=1), trial_days INTEGER NOT NULL CHECK(trial_days BETWEEN 0 AND 90))",
  "CREATE TABLE IF NOT EXISTS member_access (uid TEXT PRIMARY KEY REFERENCES members(uid), trial_end INTEGER NOT NULL, grant_tier TEXT NOT NULL DEFAULT 'free', grant_end INTEGER NOT NULL DEFAULT 0, suspended INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS membership_events (id INTEGER PRIMARY KEY, uid TEXT NOT NULL, actor TEXT NOT NULL, event TEXT NOT NULL, at INTEGER NOT NULL, tier TEXT, cutoff INTEGER, paused INTEGER, days INTEGER, note TEXT)",
  "CREATE TRIGGER IF NOT EXISTS audit_catalog_change AFTER INSERT ON membership_events WHEN NEW.event='catalog' BEGIN INSERT INTO stripe_catalog(choice,price_id,enabled,promotion) VALUES(NEW.uid,NEW.tier,NEW.paused,COALESCE(NEW.note,'')) ON CONFLICT(choice) DO UPDATE SET price_id=excluded.price_id,enabled=excluded.enabled,promotion=excluded.promotion; INSERT OR IGNORE INTO stripe_price_tiers VALUES(NEW.tier,CASE WHEN NEW.uid LIKE 'premium_%' THEN 'premium' ELSE 'pro' END); END",
  "CREATE TRIGGER IF NOT EXISTS apply_member_policy AFTER INSERT ON membership_events WHEN NEW.event='trial-days' BEGIN INSERT INTO member_policy VALUES(1,NEW.days) ON CONFLICT(id) DO UPDATE SET trial_days=excluded.trial_days; END",
  "CREATE TRIGGER IF NOT EXISTS apply_member_grant AFTER INSERT ON membership_events WHEN NEW.event='grant' BEGIN UPDATE member_access SET grant_tier=NEW.tier,grant_end=NEW.cutoff,suspended=NEW.paused WHERE uid=NEW.uid; END",
  "CREATE INDEX IF NOT EXISTS membership_events_uid ON membership_events(uid,id)"
];
let installed;
export function ensureSchema(db) {
  installed ??= (async()=>{ for(const ddl of schema) await db.prepare(ddl).bind().run(); })().catch(error=>{installed=null;throw error});
  return installed;
}
const fail=(message,status)=>{throw Object.assign(new Error(message),{status})};
export async function accountRecord(db,user,lookupCreated){
  await ensureSchema(db);
  const query=(sql,...params)=>db.prepare(sql).bind(...params);
  const link=await query('SELECT uid FROM google_links WHERE identity=?',user.id).first();
  const uid=link?.uid||user.id;
  const read=()=>query('SELECT m.*,a.trial_end,a.grant_tier,a.grant_end,a.suspended FROM members m LEFT JOIN member_access a USING(uid) WHERE m.uid=?',uid).first();
  let row=await read();
  if(!row){
    const joined=Math.floor(await lookupCreated()/1000);
    if(!Number.isSafeInteger(joined)||joined<=0||joined>Date.now()/1000+30)fail('ตรวจวันสมัครสมาชิกไม่สำเร็จ',503);
    const inserted=await query('INSERT INTO members(uid,email,joined) VALUES(?,?,?) ON CONFLICT(uid) DO NOTHING',uid,user.email,joined).run();
    if(inserted.meta?.changes)console.info('member_created');
  }
  if(row?.trial_end==null){
    await query('INSERT INTO member_access(uid,trial_end) SELECT uid, joined + 86400 * COALESCE((SELECT trial_days FROM member_policy WHERE id=1),3) FROM members WHERE uid=? ON CONFLICT(uid) DO NOTHING',uid).run();
    row=await read();
  }
  if(!row||row.trial_end==null)fail('บันทึกบัญชีไม่สำเร็จ กรุณาลองอีกครั้ง',503);
  if(row.suspended)fail('บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแล',403);
  if(row.email!==user.email)await query('UPDATE members SET email=? WHERE uid=?',user.email,uid).run();
  return row;
}
export async function administer(db,user,body,owner) {
  if(!owner||user.email.toLowerCase()!==owner.trim().toLowerCase())fail('เฉพาะผู้ดูแล',403);
  const q=(sql,...params)=>db.prepare(sql).bind(...params);
  const now=Math.floor(Date.now()/1000);
  if(body.action==='policy'){
    if(!Number.isInteger(body.days)||body.days<0||body.days>90)fail('ระบุจำนวนวัน 0–90',400);
    await q("INSERT INTO membership_events(uid,actor,event,at,days) VALUES(?,?,'trial-days',?,?)",'*',user.id,now,body.days).run();
  }else if(body.action==='permission'){
    if(!Object.hasOwn(permissionDefaults,body.feature)||!['pro','premium'].includes(body.tier))fail('ตรวจสิทธิ์อีกครั้ง',400);
    await q("INSERT INTO membership_events(uid,actor,event,at,tier) VALUES(?,?,'permission',?,?)",body.feature,user.id,now,body.tier).run();
  }else if(body.action==='grant'){
    if(!['free','pro','premium'].includes(body.tier)||!Number.isSafeInteger(body.until)||body.until<0||(body.tier!=='free'&&body.until<=now)||typeof body.suspended!=='boolean')fail('ตรวจระดับและวันหมดอายุ',400);
    if(!await q('SELECT uid FROM member_access WHERE uid=?',body.uid).first())fail('บัญชีนี้ยังไม่ได้ซิงก์',409);
    await q("INSERT INTO membership_events(uid,actor,event,at,tier,cutoff,paused) VALUES(?,?,'grant',?,?,?,?)",body.uid,user.id,now,body.tier,body.until,Number(body.suspended)).run();
  }else if(body.action!=='search')fail('คำสั่งไม่ถูกต้อง',400);
  const search=String(body.search||'').slice(0,160);
  const members=(await q('SELECT m.uid,m.email,m.joined,m.until_ts,a.trial_end,a.grant_tier,a.grant_end,a.suspended FROM members m LEFT JOIN member_access a USING(uid) WHERE instr(lower(m.email),lower(?))>0 ORDER BY m.joined DESC LIMIT 50',search).all()).results;
  const {total}=await q('SELECT count(*) AS total FROM members').first();
  const policy=await q('SELECT trial_days FROM member_policy WHERE id=1').first();
  const recent=(await q("SELECT strftime('%Y-%m-%d',joined,'unixepoch') day,count(*) count FROM members WHERE joined>=? GROUP BY day ORDER BY day DESC",now-30*86400).all()).results;
  const manual=(await q("SELECT count(*) orders,COALESCE(SUM(price),0) sales FROM orders WHERE state='confirmed' AND resolved>=?",now-30*86400).first());
  const counts=await q(`WITH levels AS (
    SELECT CASE WHEN a.suspended=1 THEN 'suspended'
      WHEN (a.grant_tier='premium' AND a.grant_end>?) OR (s.tier='premium' AND s.expiry>?) THEN 'premium'
      WHEN m.until_ts>? OR a.trial_end>? OR (a.grant_tier='pro' AND a.grant_end>?) OR (s.tier='pro' AND s.expiry>?) THEN 'pro'
      ELSE 'free' END AS tier FROM members m LEFT JOIN member_access a USING(uid) LEFT JOIN billing_snapshot s USING(uid))
    SELECT tier,COUNT(*) AS n FROM levels GROUP BY tier`,now,now,now,now,now,now).all();
  const stats=await q(`SELECT
    (SELECT COUNT(*) FROM member_access a JOIN members m USING(uid) LEFT JOIN billing_snapshot s USING(uid) WHERE a.trial_end>? AND m.until_ts<=? AND COALESCE(s.expiry,0)<=? AND a.grant_end<=? AND a.suspended=0) trials,
    (SELECT COUNT(DISTINCT uid) FROM (SELECT uid FROM orders WHERE state='confirmed' UNION SELECT uid FROM checkout_orders WHERE state='confirmed')) buyers`,now,now,now,now).first();
  const visits=(await q('SELECT day,count(*) n FROM member_visits WHERE day>=? GROUP BY day ORDER BY day',Math.floor(now/86400)-29).all()).results;
  const catalog=(await q('SELECT * FROM stripe_catalog').all()).results;
  return {counts:counts.results,stats,visits,catalog,members,total,recent,manual,permissions:{...permissionDefaults,...await permissionLevels(db)},trialDays:policy?.trial_days??3};
}

export async function permissionLevels(db) {
  const {results}=await db.prepare("SELECT uid,event,tier FROM membership_events WHERE event='permission' AND id IN (SELECT MAX(id) FROM membership_events WHERE event='permission' GROUP BY uid)").bind().all();
  return Object.fromEntries(results.map(r=>[r.uid,r.tier]));
}
export const permissionDefaults={structure:'pro',reading:'pro',clinical:'premium',review:'premium',favorites:'pro',shoulder:'pro',elbow:'pro',thorax:'pro',pelvis:'premium',knee:'premium',eye:'premium'};
