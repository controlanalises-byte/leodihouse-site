import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from 'recharts'
import { CRM_ETAPAS, CRM_TEMPERATURAS, fmtValor, normalizarEtapa, statusPrazo, fmtData } from './constants.js'

// Card container padrão dos painéis
function Painel({ titulo, children, span = 1 }) {
  return (
    <div style={{
      background:'var(--grafite)', padding:'20px 22px', borderTop:'3px solid var(--dourado)',
      gridColumn: span === 2 ? 'span 2' : 'span 1', minWidth:0
    }}>
      <h3 style={{fontFamily:'Georgia', fontWeight:300, fontSize:16, marginBottom:18, color:'var(--branco)'}}>{titulo}</h3>
      {children}
    </div>
  )
}

export function DashboardCRM({ contatos }) {
  const ativos = contatos.filter(c => normalizarEtapa(c.etapa) !== 'Perdido')

  // 1. IMÓVEIS MAIS COTADOS
  const contagemImoveis = {}
  contatos.forEach(c => {
    const imv = (c.imovel_interesse || '').trim()
    if (imv) contagemImoveis[imv] = (contagemImoveis[imv] || 0) + 1
  })
  const imoveisRank = Object.entries(contagemImoveis)
    .map(([nome, qtd]) => ({ nome: nome.length > 22 ? nome.slice(0, 22) + '…' : nome, qtd }))
    .sort((a, b) => b.qtd - a.qtd)
    .slice(0, 8)

  // 2. FUNIL DE VENDAS
  const funilData = CRM_ETAPAS.filter(e => e.id !== 'Perdido').map(etapa => ({
    nome: etapa.label,
    qtd: contatos.filter(c => normalizarEtapa(c.etapa) === etapa.id).length,
    cor: etapa.cor,
  }))

  // 3. TEMPERATURA
  const tempData = CRM_TEMPERATURAS.map(t => ({
    nome: t.id,
    valor: ativos.filter(c => (c.temperatura || 'Morno') === t.id).length,
    cor: t.cor,
  })).filter(t => t.valor > 0)

  // 4. RETORNOS ATRASADOS
  const atrasados = contatos
    .filter(c => normalizarEtapa(c.etapa) !== 'Perdido' && normalizarEtapa(c.etapa) !== 'Fechado')
    .filter(c => statusPrazo(c.prazo_retorno) === 'atrasado')
    .sort((a, b) => (a.prazo_retorno || '').localeCompare(b.prazo_retorno || ''))

  // 5. ORIGEM DOS LEADS
  const contagemOrigem = {}
  contatos.forEach(c => {
    const o = (c.origem || 'Não informado').trim()
    contagemOrigem[o] = (contagemOrigem[o] || 0) + 1
  })
  const CORES_ORIGEM = ['#c9a961', '#3498db', '#9b59b6', '#e67e22', '#16a085', '#e74c3c', '#95a5a6', '#f1c40f']
  const origemData = Object.entries(contagemOrigem)
    .map(([nome, valor], i) => ({ nome, valor, cor: CORES_ORIGEM[i % CORES_ORIGEM.length] }))
    .sort((a, b) => b.valor - a.valor)

  // KPIs topo
  const totalLeads = contatos.length
  const totalAtivos = ativos.length
  const totalFunil = ativos.reduce((s, c) => s + (Number(c.valor_estimado) || 0), 0)
  const totalQuentes = ativos.filter(c => c.temperatura === 'Quente').length

  const tooltipStyle = { background:'#1a1a1a', border:'1px solid rgba(201,169,97,0.3)', color:'#fff', fontSize:12 }

  return (
    <div>
      {/* KPIs */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(160px, 1fr))', gap:15, marginBottom:25}}>
        <div style={{background:'var(--grafite)', padding:'16px 20px', borderLeft:'3px solid var(--dourado)'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>Total de Leads</div>
          <div style={{fontFamily:'Georgia', fontSize:26, color:'var(--dourado)'}}>{totalLeads}</div>
        </div>
        <div style={{background:'var(--grafite)', padding:'16px 20px', borderLeft:'3px solid #3498db'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>Leads Ativos</div>
          <div style={{fontFamily:'Georgia', fontSize:26, color:'#3498db'}}>{totalAtivos}</div>
        </div>
        <div style={{background:'var(--grafite)', padding:'16px 20px', borderLeft:'3px solid #e74c3c'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>🔥 Leads Quentes</div>
          <div style={{fontFamily:'Georgia', fontSize:26, color:'#e74c3c'}}>{totalQuentes}</div>
        </div>
        <div style={{background:'var(--grafite)', padding:'16px 20px', borderLeft:'3px solid var(--verde)'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>Valor em Funil</div>
          <div style={{fontFamily:'Georgia', fontSize:22, color:'var(--verde)'}}>{fmtValor(totalFunil)}</div>
        </div>
      </div>

      {/* Grid de painéis */}
      <div className="crm-dashboard-grid" style={{display:'grid', gridTemplateColumns:'repeat(2, 1fr)', gap:20}}>

        {/* Imóveis mais cotados */}
        <Painel titulo="🏠 Imóveis Mais Cotados" span={2}>
          {imoveisRank.length === 0 ? (
            <p style={{color:'var(--cinza)', fontSize:13}}>Nenhum imóvel de interesse registrado ainda.</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, imoveisRank.length * 42)}>
              <BarChart data={imoveisRank} layout="vertical" margin={{ left: 10, right: 30 }}>
                <XAxis type="number" tick={{ fill: '#888', fontSize: 12 }} allowDecimals={false} />
                <YAxis type="category" dataKey="nome" tick={{ fill: '#ccc', fontSize: 12 }} width={150} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(201,169,97,0.08)' }} />
                <Bar dataKey="qtd" fill="#c9a961" radius={[0, 4, 4, 0]} name="Interessados">
                  <LabelList dataKey="qtd" position="right" fill="#c9a961" fontSize={12} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Painel>

        {/* Funil */}
        <Painel titulo="📊 Funil de Vendas">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={funilData} margin={{ top: 10 }}>
              <XAxis dataKey="nome" tick={{ fill: '#aaa', fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#888', fontSize: 12 }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(201,169,97,0.08)' }} />
              <Bar dataKey="qtd" radius={[4, 4, 0, 0]} name="Leads">
                {funilData.map((e, i) => <Cell key={i} fill={e.cor} />)}
                <LabelList dataKey="qtd" position="top" fill="#ccc" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Painel>

        {/* Temperatura */}
        <Painel titulo="🌡️ Temperatura dos Leads">
          {tempData.length === 0 ? (
            <p style={{color:'var(--cinza)', fontSize:13}}>Sem dados de temperatura.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={tempData} dataKey="valor" nameKey="nome" cx="50%" cy="50%" outerRadius={80} label={({ nome, valor }) => `${nome}: ${valor}`} labelLine={false}>
                  {tempData.map((t, i) => <Cell key={i} fill={t.cor} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Painel>

        {/* Origem */}
        <Painel titulo="📍 Origem dos Leads">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={origemData} dataKey="valor" nameKey="nome" cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={2}>
                {origemData.map((o, i) => <Cell key={i} fill={o.cor} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{display:'flex', flexWrap:'wrap', gap:8, marginTop:10, justifyContent:'center'}}>
            {origemData.map((o, i) => (
              <span key={i} style={{fontSize:11, color:'#ccc', display:'flex', alignItems:'center', gap:4}}>
                <span style={{width:10, height:10, background:o.cor, display:'inline-block', borderRadius:2}}></span>
                {o.nome} ({o.valor})
              </span>
            ))}
          </div>
        </Painel>

        {/* Retornos atrasados */}
        <Painel titulo="🔴 Retornos Atrasados" span={2}>
          {atrasados.length === 0 ? (
            <p style={{color:'var(--verde)', fontSize:13}}>✅ Nenhum retorno atrasado. Tudo em dia!</p>
          ) : (
            <div style={{maxHeight:280, overflowY:'auto'}} className="crm-coluna-scroll">
              <table style={{width:'100%', borderCollapse:'collapse', fontSize:13}}>
                <thead>
                  <tr style={{textAlign:'left', color:'var(--cinza)', fontSize:11, textTransform:'uppercase'}}>
                    <th style={{padding:'8px 10px'}}>Cliente</th>
                    <th style={{padding:'8px 10px'}}>Telefone</th>
                    <th style={{padding:'8px 10px'}}>Etapa</th>
                    <th style={{padding:'8px 10px'}}>Prazo era</th>
                    <th style={{padding:'8px 10px'}}>Corretor</th>
                  </tr>
                </thead>
                <tbody>
                  {atrasados.map(c => {
                    const etapaObj = CRM_ETAPAS.find(e => e.id === normalizarEtapa(c.etapa))
                    return (
                      <tr key={c.id} style={{borderTop:'1px solid rgba(255,255,255,0.05)'}}>
                        <td style={{padding:'8px 10px', fontWeight:600}}>{c.nome}</td>
                        <td style={{padding:'8px 10px', color:'var(--cinza)'}}>
                          {c.telefone ? <a href={`https://wa.me/55${(c.telefone||'').replace(/\D/g,'')}`} target="_blank" style={{color:'#25D366', textDecoration:'none'}}>{c.telefone}</a> : '—'}
                        </td>
                        <td style={{padding:'8px 10px'}}><span style={{color:etapaObj?.cor, fontSize:12}}>● {etapaObj?.label}</span></td>
                        <td style={{padding:'8px 10px', color:'#e74c3c'}}>{fmtData(c.prazo_retorno)}</td>
                        <td style={{padding:'8px 10px', color:'var(--cinza)'}}>{c.corretor || '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Painel>

      </div>
    </div>
  )
}