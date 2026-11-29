import {useFinance} from '../finance/Finance'
import {ownIncome,hotelDebts} from '../finance/splits.mjs'
import { manualPlanIncome } from '../planIncome.js'
import { useState } from 'react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts'
import { fmt, fmtK, daysUntil, CATEGORIES, CAT_COLORS, Card, SectionTitle, StatCard, Btn, Input, REVENUE_YEAR_START } from '../ui.jsx'

// Анімація обертального променя
if (typeof document !== 'undefined' && !document.getElementById('aura-spin-style')) {
  const s = document.createElement('style')
  s.id = 'aura-spin-style'
  s.textContent = '@keyframes auraSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }'
  document.head.appendChild(s)
}
// ── Goal Ring ─────────────────────────────────────────────────
function GoalRing({ label, current, goal, color, yearMode }) {
  const pct = yearMode ? 0 : Math.min(100, goal > 0 ? (current / goal) * 100 : 0)
  const r = 54, sw = 12
  const circ = 2 * Math.PI * r
  const isOver = !yearMode && current >= goal
  const strokeColor = isOver ? '#16a34a' : color
  const offset = circ - (pct / 100) * circ

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 120 }}>
      <div style={{ position: 'relative', width: 130, height: 130 }}>
        <svg width={130} height={130} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={65} cy={65} r={r} fill="none" stroke="#f0ede8" strokeWidth={sw} />
          {!yearMode && (
            <circle cx={65} cy={65} r={r} fill="none"
              stroke={strokeColor}
              strokeWidth={sw}
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 1.6s cubic-bezier(.4,0,.2,1)' }}
            />
          )}
          {yearMode && (
            <circle cx={65} cy={65} r={r} fill="none"
              stroke={color} strokeWidth={sw}
              strokeDasharray={`${circ * 0.12} ${circ}`}
              strokeLinecap="round" opacity={0.4}
            />
          )}
          <circle cx={65} cy={65} r={r} fill="none"
            stroke={strokeColor} strokeWidth={sw} strokeLinecap="round"
            strokeDasharray={`${circ * 0.07} ${circ}`}
            opacity={0.55}
            style={{ transformOrigin: '65px 65px', animation: 'auraSpin 3s linear infinite' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {yearMode ? (
            <div style={{ fontFamily: "'Spectral', serif", fontSize: 16, fontWeight: 800, color, textAlign: 'center', lineHeight: 1.2 }}>
              {fmtK(Math.round(current))}<br /><span style={{ fontSize: 10, color: '#b0a898' }}>₴</span>
            </div>
          ) : (
            <>
              <div style={{ fontFamily: "'Spectral', serif", fontSize: 24, fontWeight: 800, color: isOver ? '#16a34a' : '#1a1a1a', lineHeight: 1 }}>
                {isOver ? '✓' : `${Math.round(pct)}%`}
              </div>
              <div style={{ fontSize: 11, color: '#b0a898', marginTop: 2, fontWeight: 600 }}>{fmtK(Math.round(current))}</div>
            </>
          )}
        </div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#78716c', letterSpacing: 1, textTransform: 'uppercase', textAlign: 'center' }}>{label}</div>
      {!yearMode && <div style={{ fontSize: 10, color: '#d1cdc7' }}>план {fmtK(goal)}</div>}
    </div>
  )
}

// ── Goals Banner ─────────────────────────────────────────────
function GoalsBanner({ data, metrics, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(data.goals)
  const g = data.goals

  return (
    <Card style={{ marginBottom: 20, background: 'linear-gradient(135deg,#fff 0%,#faf9f7 100%)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <div style={{ fontFamily: "'Spectral', serif", fontSize: 18, fontWeight: 700, color: '#1a1a1a' }}>
          🎯 Виконання плану
        </div>
        <Btn variant="ghost" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => { setDraft(data.goals); setEditing(true) }}>
          Змінити плани
        </Btn>
      </div>

      <p style={{fontSize:12,color:"#78716c"}}>Дохід у колах — надходження за мінусом розподілених часток закладів, до інших витрат.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'space-around', flexWrap: 'wrap', marginBottom: 20 }}>
        <GoalRing label="День"    current={metrics.todayRevenue} goal={g.day}   color="#0247fe" />
        <GoalRing label="Тиждень" current={metrics.weekRevenue}  goal={g.week}  color="#0090ff" />
        <GoalRing label="Місяць"  current={metrics.monthRevenue} goal={g.month} color="#00c4ff" />
        <div style={{ width: 1, background: '#f0ede8', margin: '8px 4px' }} />
        <GoalRing label="Рік · Мій дохід" current={metrics.yearRevenue} goal={0} color="#00ff00" yearMode />
      </div>

      {/* Hotel / Tourism / Personal strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10 }}>
        {[
          { icon: '🏨', label: 'Готельний бізнес · місяць', value: metrics.mHotelIncome, sub: `витрати ${fmt(metrics.mHotelExp)} · прибуток ${fmt(metrics.mHotelIncome - metrics.mHotelExp)}`, color: '#2c5f2e' },
          { icon: '🚌', label: 'Туризм · місяць',           value: metrics.mTourismIncome, sub: `витрати ${fmt(metrics.mTourismExp)} · прибуток ${fmt(metrics.mTourismIncome - metrics.mTourismExp)}`, color: '#4a7c59' },
          { icon: '👤', label: 'Вивів собі · місяць',       value: metrics.mPersonal, sub: 'з чистого прибутку', color: '#0891b2' },
        ].map(item => (
          <div key={item.label}
            style={{ background: '#fff', borderRadius: 14, padding: '16px 18px', borderLeft: `3px solid ${item.color}`, border: '1px solid #e8e4dc', boxShadow: '0 0 18px rgba(0,0,0,.12)', transition: 'transform .22s cubic-bezier(.4,0,.2,1), box-shadow .22s cubic-bezier(.4,0,.2,1)', cursor: 'default' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px) scale(1.03)'; e.currentTarget.style.boxShadow = '0 0 32px rgba(0,0,0,.2)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 0 18px rgba(0,0,0,.12)' }}
          >
            <div style={{ fontSize: 10, color: '#b0a898', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 5 }}>{item.icon} {item.label}</div>
            <div style={{ fontFamily: "'Spectral', serif", fontSize: 22, fontWeight: 800, color: item.color }}>{fmt(item.value)}</div>
            <div style={{ fontSize: 11, color: '#b0a898', marginTop: 3 }}>{item.sub}</div>
          </div>
        ))}
      </div>

      {/* Edit modal */}
      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 32, width: 'min(380px,95vw)', boxShadow: '0 20px 60px rgba(0,0,0,.15)' }}>
            <div style={{ fontFamily: "'Spectral', serif", fontSize: 19, fontWeight: 700, marginBottom: 22 }}>🎯 Змінити плани</div>
            {[['day','День (₴)'],['week','Тиждень (₴)'],['month','Місяць (₴)']].map(([k, l]) => (
              <Input key={k} label={l} type="number" value={draft[k]}
                onChange={e => setDraft(p => ({ ...p, [k]: parseFloat(e.target.value) || 0 }))} />
            ))}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <Btn onClick={() => { onSave(draft); setEditing(false) }}>Зберегти</Btn>
              <Btn variant="ghost" onClick={() => setEditing(false)}>Скасувати</Btn>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

// ── Dashboard ─────────────────────────────────────────────────
export default function Dashboard({ data, save, bankTransactions = [] }) {
  const {state:finance,error:financeError}=useFinance()
  const splits=finance?.splits||[]
  const hotelCreditors=hotelDebts(splits,finance?.payouts||[]).filter(d=>d.remaining>0)
  const creditors=[...data.creditors,...hotelCreditors.map(d=>({...d,paid:false}))]
  const now = new Date()
  const dayStart = new Date(now); dayStart.setHours(0,0,0,0)
  const dayOfWeek = (now.getDay() + 6) % 7
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - dayOfWeek); weekStart.setHours(0,0,0,0)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const inPeriod = (ds, from) => new Date(ds) >= from

  // Виручка (брудний потік) — усі надходження з банку, без потреби категоризації
  // Порівнюємо за локальним часом (той самий eталон, що й для тижня/місяця/року),
  // щоб не втратити транзакції біля півночі через розбіжність UTC/локальний час
  // + ручні доходи «Туристичні групи» (готівка / інша картка) — див. planIncome.js
  const bankIncome = [...(finance?.bank||bankTransactions).filter(t => t.type === 'income'), ...manualPlanIncome(data.transactions)]
  const inPeriodBank = (t, from) => t.date && new Date(t.date) >= from

  const todayRevenue = bankIncome.filter(t => inPeriodBank(t, dayStart)).reduce((s, t) => s + ownIncome(t,splits), 0)
  const weekRevenue   = bankIncome.filter(t => inPeriodBank(t, weekStart)).reduce((s, t) => s + ownIncome(t,splits), 0)
  const monthRevenue  = bankIncome.filter(t => inPeriodBank(t, monthStart)).reduce((s, t) => s + ownIncome(t,splits), 0)
  const yearRevenue   = bankIncome.filter(t => inPeriodBank(t, REVENUE_YEAR_START)).reduce((s, t) => s + ownIncome(t,splits), 0)

  const txInc = data.transactions.filter(t => t.type === 'income')
  const txExp = data.transactions.filter(t => t.type === 'expense')

  const totalIncome  = txInc.reduce((s, t) => s + t.amount, 0)
  const totalExpense = txExp.filter(t => t.category !== 'personal').reduce((s, t) => s + t.amount, 0)
  const totalPersonal= txExp.filter(t => t.category === 'personal').reduce((s, t) => s + t.amount, 0)
  const totalReturns = data.returns.filter(r => r.paid).reduce((s, r) => s + r.amount, 0)
  const balance      = data.startBalance + totalIncome - totalExpense - totalPersonal - totalReturns
  const netProfit    = totalIncome - totalExpense - totalReturns

  const mHotelIncome  = txInc.filter(t => inPeriod(t.date, monthStart) && t.category !== 'tourism').reduce((s,t)=>s+t.amount,0)
  const mTourismIncome= txInc.filter(t => inPeriod(t.date, monthStart) && t.category === 'tourism').reduce((s,t)=>s+t.amount,0)
  const mHotelExp     = txExp.filter(t => inPeriod(t.date, monthStart) && !['personal','tour_costs'].includes(t.category)).reduce((s,t)=>s+t.amount,0)
  const mTourismExp   = txExp.filter(t => inPeriod(t.date, monthStart) && t.category === 'tour_costs').reduce((s,t)=>s+t.amount,0)
  const mPersonal     = txExp.filter(t => inPeriod(t.date, monthStart) && t.category === 'personal').reduce((s,t)=>s+t.amount,0)

  const pendingDebt   = data.debtors.filter(d=>!d.paid).reduce((s,d)=>s+d.amount,0)
  const pendingCred   = creditors.filter(c=>!c.paid).reduce((s,c)=>s+c.amount,0)
  const pendingRet    = data.returns.filter(r=>!r.paid).reduce((s,r)=>s+r.amount,0)
  const overdueDeb    = data.debtors.filter(d=>!d.paid&&d.due&&daysUntil(d.due)<0).length
  const overdueCred   = creditors.filter(c=>!c.paid&&c.due&&daysUntil(c.due)<0).length

  // Charts
  const monthMap = {}
  data.transactions.forEach(t => {
    const m = t.date?.slice(0,7); if (!m) return
    if (!monthMap[m]) monthMap[m] = { month: m, hotel: 0, tourism: 0, expense: 0 }
    if (t.type === 'income') {
      if (t.category === 'tourism') monthMap[m].tourism += t.amount
      else monthMap[m].hotel += t.amount
    } else if (t.category !== 'personal') monthMap[m].expense += t.amount
  })
  const chartData = Object.values(monthMap).sort((a,b)=>a.month.localeCompare(b.month)).map(d => ({
    ...d,
    income: d.hotel + d.tourism,
    profit: d.hotel + d.tourism - d.expense,
    month: new Intl.DateTimeFormat('uk', { month: 'short', year: '2-digit' }).format(new Date(d.month+'-01'))
  }))

  const catTotals = {}
  data.transactions.forEach(t => { catTotals[t.category] = (catTotals[t.category]||0) + t.amount })
  const pieData = Object.entries(catTotals).map(([k,v]) => ({
    name: [...CATEGORIES.income,...CATEGORIES.expense].find(c=>c.id===k)?.label || k,
    value: v, color: CAT_COLORS[k] || '#78716c'
  }))

  const tooltipStyle = { background:'#fff', border:'1px solid #e8e4dc', borderRadius:10, fontFamily:"'DM Sans',sans-serif", boxShadow:'0 4px 16px rgba(0,0,0,.08)' }

  return (
    <div>
      {finance&&!financeError?<GoalsBanner
        data={data}
        metrics={{ todayRevenue, weekRevenue, monthRevenue, yearRevenue, mHotelIncome, mTourismIncome, mHotelExp, mTourismExp, mPersonal }}
        onSave={g => save({ ...data, goals: g })}
      />:<div className="af-notice">{financeError?'Не вдалося уточнити дохід після розподілу. Оновіть фінансові дані.':'Завантаження показників доходу…'}</div>}

      {/* Stat cards row 1 */}
      <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:12 }}>
        <StatCard icon="💳" label="Баланс"        value={fmt(balance)}    color="#2c5f2e" sub={`Старт: ${fmt(data.startBalance)}`} />
        <StatCard icon="📈" label="Доходи всього" value={fmt(totalIncome)} color="#16a34a" />
        <StatCard icon="📉" label="Витрати бізнесу" value={fmt(totalExpense)} color="#dc2626" />
        <StatCard icon="💰" label="Чистий прибуток" value={fmt(netProfit)} color={netProfit>=0?'#16a34a':'#dc2626'} />
        <StatCard icon="👤" label="Вивів собі"    value={fmt(totalPersonal)} color="#0891b2" sub="частина прибутку" />
      </div>

      {/* Stat cards row 2 */}
      <div style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:24 }}>
        <StatCard icon="📥" label="Дебіторка"  value={fmt(pendingDebt)} color="#ca8a04" sub="очікуємо отримати" alert={overdueDeb>0?`${overdueDeb} прострочено`:null} />
        <StatCard icon="📤" label="Кредиторка" value={fmt(pendingCred)} color="#dc2626"  sub="маємо заплатити"  alert={overdueCred>0?`${overdueCred} прострочено`:null} />
        <StatCard icon="🔄" label="Повернення" value={fmt(pendingRet)}  color="#7c3aed"  sub="очікують оплати" />
        <StatCard icon="🔮" label="Прогноз балансу" value={fmt(balance+pendingDebt-pendingCred-pendingRet)} color="#0891b2" sub="з урахуванням боргів" />
      </div>

      {/* Charts */}
      {chartData.length > 0 ? (
        <>
          <Card style={{ marginBottom: 14 }}>
            <SectionTitle>Готель vs Туризм · динаміка</SectionTitle>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={chartData}>
                <defs>
                  {[['gh','#2c5f2e'],['gt','#4a7c59'],['ge','#dc2626']].map(([id,c])=>(
                    <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={c} stopOpacity={.15}/>
                      <stop offset="95%" stopColor={c} stopOpacity={0}/>
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8"/>
                <XAxis dataKey="month" stroke="#d1cdc7" fontSize={12}/>
                <YAxis stroke="#d1cdc7" fontSize={12} tickFormatter={v=>(v/1000)+'к'}/>
                <Tooltip formatter={v=>fmt(v)} contentStyle={tooltipStyle}/>
                <Legend wrapperStyle={{ fontFamily:"'DM Sans',sans-serif", fontSize:13 }}/>
                <Area type="monotone" dataKey="hotel"   name="🏨 Готель"  stroke="#2c5f2e" fill="url(#gh)" strokeWidth={2.5}/>
                <Area type="monotone" dataKey="tourism" name="🚌 Туризм"  stroke="#4a7c59" fill="url(#gt)" strokeWidth={2.5}/>
                <Area type="monotone" dataKey="expense" name="Витрати"    stroke="#dc2626" fill="url(#ge)" strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <Card>
              <SectionTitle>Прибуток по місяцях</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0ede8"/>
                  <XAxis dataKey="month" stroke="#d1cdc7" fontSize={12}/>
                  <YAxis stroke="#d1cdc7" fontSize={12} tickFormatter={v=>(v/1000)+'к'}/>
                  <Tooltip formatter={v=>fmt(v)} contentStyle={tooltipStyle}/>
                  <Bar dataKey="profit" name="Прибуток" radius={[5,5,0,0]}>
                    {chartData.map((e,i)=><Cell key={i} fill={e.profit>=0?'#2c5f2e':'#dc2626'}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {pieData.length > 0 && (
              <Card>
                <SectionTitle>Розподіл по категоріях</SectionTitle>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={78} innerRadius={32}
                      dataKey="value" label={({name,percent})=>`${(percent*100).toFixed(0)}%`} labelLine={true}>
                      {pieData.map((e,i)=><Cell key={i} fill={e.color}/>)}
                    </Pie>
                    <Tooltip formatter={v=>fmt(v)} contentStyle={tooltipStyle}/>
                    <Legend wrapperStyle={{ fontFamily:"'DM Sans',sans-serif", fontSize:11 }} layout="vertical" align="right" verticalAlign="middle"/>
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            )}
          </div>

          {/* Monthly profit table + Earned card */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginTop:14 }}>
            <Card>
              <SectionTitle>Прибуток по місяцях</SectionTitle>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:4, marginBottom:8 }}>
                {['Місяць','Доходи','Витрати','Прибуток'].map(h=>(
                  <div key={h} style={{ fontSize:10, color:'#b0a898', fontWeight:700, letterSpacing:.8, textTransform:'uppercase', padding:'4px 6px' }}>{h}</div>
                ))}
              </div>
              {chartData.map((row,i)=>{
                const income = row.hotel + row.tourism
                return(
                  <div key={i} style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:4, padding:'8px 6px', background:i%2===0?'#faf9f7':'transparent', borderRadius:8, marginBottom:2 }}>
                    <div style={{ fontSize:12, fontWeight:600, color:'#1a1a1a', textTransform:'capitalize' }}>{row.month}</div>
                    <div style={{ fontSize:12, color:'#16a34a', fontWeight:600 }}>+{(income/1000).toFixed(1)}к</div>
                    <div style={{ fontSize:12, color:'#dc2626' }}>-{(row.expense/1000).toFixed(1)}к</div>
                    <div style={{ fontSize:13, fontWeight:800, color:row.profit>=0?'#2c5f2e':'#dc2626', fontFamily:"'Spectral',serif" }}>
                      {row.profit>=0?'+':''}{(row.profit/1000).toFixed(1)}к
                    </div>
                  </div>
                )
              })}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:4, padding:'10px 6px', borderTop:'2px solid #e8e4dc', marginTop:6 }}>
                <div style={{ fontSize:11, fontWeight:700, color:'#78716c' }}>Разом</div>
                <div style={{ fontSize:12, color:'#16a34a', fontWeight:700 }}>+{(chartData.reduce((s,d)=>s+d.hotel+d.tourism,0)/1000).toFixed(1)}к</div>
                <div style={{ fontSize:12, color:'#dc2626', fontWeight:700 }}>-{(chartData.reduce((s,d)=>s+d.expense,0)/1000).toFixed(1)}к</div>
                <div style={{ fontSize:13, fontWeight:800, color:'#2c5f2e', fontFamily:"'Spectral',serif" }}>
                  +{(chartData.reduce((s,d)=>s+d.profit,0)/1000).toFixed(1)}к
                </div>
              </div>
            </Card>

            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ background:'linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%)', border:'1px solid #86efac', borderRadius:16, padding:'22px 22px', flex:1, boxShadow:'0 2px 8px rgba(44,95,46,.08)' }}>
                <div style={{ fontSize:10, color:'#16a34a', fontWeight:700, letterSpacing:1.5, textTransform:'uppercase', marginBottom:8 }}>💵 Зароблено чистими (всього)</div>
                <div style={{ fontFamily:"'Spectral',serif", fontSize:28, fontWeight:800, color:'#15803d', letterSpacing:-.5 }}>
                  {fmt(netProfit)}
                </div>
                <div style={{ marginTop:10, display:'flex', flexDirection:'column', gap:6 }}>
                  <span style={{ background:'#bbf7d0', borderRadius:5, padding:'3px 8px', color:'#15803d', fontWeight:600, fontSize:12, display:'inline-block' }}>
                    Доходи: {fmt(totalIncome)}
                  </span>
                  <span style={{ background:'#fecaca', borderRadius:5, padding:'3px 8px', color:'#dc2626', fontWeight:600, fontSize:12, display:'inline-block' }}>
                    - Витрати: {fmt(totalExpense)}
                  </span>
                </div>
              </div>
              <div style={{ background:'linear-gradient(135deg,#eff6ff 0%,#dbeafe 100%)', border:'1px solid #93c5fd', borderRadius:16, padding:'18px 22px', boxShadow:'0 2px 8px rgba(8,145,178,.06)' }}>
                <div style={{ fontSize:10, color:'#0891b2', fontWeight:700, letterSpacing:1.5, textTransform:'uppercase', marginBottom:6 }}>🏦 Залишок в бізнесі</div>
                <div style={{ fontFamily:"'Spectral',serif", fontSize:22, fontWeight:800, color:'#1d4ed8' }}>{fmt(balance)}</div>
                <div style={{ fontSize:11, color:'#93c5fd', marginTop:4 }}>на рахунку зараз</div>
              </div>
            </div>
          </div>

          {/* Recent + Upcoming */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginTop:14 }}>
            <Card>
              <SectionTitle>Останні операції</SectionTitle>
              {[...data.transactions].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6).map((t,i,arr)=>{
                const allCats=[...CATEGORIES.income,...CATEGORIES.expense]
                const cat=allCats.find(c=>c.id===t.category)
                const isP=t.category==='personal'
                const color=isP?'#0891b2':t.type==='income'?'#16a34a':'#dc2626'
                return(
                  <div key={t.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:i<arr.length-1?'1px solid #f5f3ef':'none' }}>
                    <div style={{ width:3, height:32, borderRadius:2, background:color, flexShrink:0 }}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:12, fontWeight:600, color:'#1a1a1a', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.counterparty||'—'}</div>
                      <div style={{ fontSize:10, color:'#b0a898' }}>{cat?.icon} {cat?.label} · {t.date ? new Intl.DateTimeFormat('uk',{day:'numeric',month:'short',year:'numeric'}).format(new Date(t.date)) : ''}</div>
                    </div>
                    <div style={{ fontSize:13, fontWeight:700, color, whiteSpace:'nowrap' }}>{t.type==='income'?'+':'-'}{fmt(t.amount)}</div>
                  </div>
                )
              })}
              {data.transactions.length===0&&<div style={{ color:'#b0a898', fontSize:13, textAlign:'center', padding:20 }}>Немає операцій</div>}
            </Card>
            <Card>
              <SectionTitle>Найближчі платежі</SectionTitle>
              {[
                ...data.debtors.filter(d=>!d.paid&&d.due).map(d=>({...d,color:'#16a34a',icon:'📥',prefix:'+'})),
                ...creditors.filter(c=>!c.paid&&c.due).map(c=>({...c,color:'#dc2626',icon:'📤',prefix:'-'})),
                ...data.returns.filter(r=>!r.paid&&r.due).map(r=>({...r,color:'#7c3aed',icon:'🔄',prefix:'-'})),
              ].sort((a,b)=>(a.due||'').localeCompare(b.due||'')).slice(0,5).map(item=>{
                const d=daysUntil(item.due)
                const lbl=d===null?null:d<0?{text:`Прострочено на ${Math.abs(d)} дн.`,color:'#dc2626'}:d===0?{text:'Сьогодні!',color:'#ea580c'}:d<=3?{text:`Через ${d} дн.`,color:'#ca8a04'}:{text:`Через ${d} дн.`,color:'#78716c'}
                return(
                  <div key={item.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 11px', background:lbl?.color==='#dc2626'?'#fef2f2':'#faf9f7', borderRadius:10, marginBottom:6, borderLeft:`3px solid ${item.color}` }}>
                    <div style={{ fontSize:15 }}>{item.icon}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:12, fontWeight:600, color:'#1a1a1a' }}>{item.name}</div>
                      <div style={{ fontSize:10, color:lbl?.color||'#b0a898', fontWeight:600, marginTop:1 }}>{item.due ? new Intl.DateTimeFormat('uk',{day:'numeric',month:'short',year:'numeric'}).format(new Date(item.due)) : ''} · {lbl?.text}</div>
                    </div>
                    <div style={{ fontSize:13, fontWeight:700, color:item.color, whiteSpace:'nowrap' }}>{item.prefix}{fmt(item.amount)}</div>
                  </div>
                )
              })}
              {data.debtors.filter(d=>!d.paid&&d.due).length+creditors.filter(c=>!c.paid&&c.due).length+data.returns.filter(r=>!r.paid&&r.due).length===0&&(
                <div style={{ color:'#b0a898', fontSize:13, textAlign:'center', padding:20 }}>Немає запланованих платежів</div>
              )}
            </Card>
          </div>
        </>
      ) : (
        <Card style={{ textAlign:'center', padding:56 }}>
          <div style={{ fontSize:44, marginBottom:14 }}>📊</div>
          <div style={{ fontFamily:"'Spectral',serif", fontSize:18, fontWeight:700, color:'#78716c', marginBottom:8 }}>
            Графіки з'являться після внесення даних
          </div>
          <div style={{ fontSize:13, color:'#b0a898' }}>Перейдіть у «Операції» або «⬆ Імпорт»</div>
        </Card>
      )}
    </div>
  )
}
