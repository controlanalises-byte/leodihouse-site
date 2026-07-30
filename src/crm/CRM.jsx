import { useState, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import { CRM_ETAPAS, CRM_ORIGENS, fmtValor, normalizarEtapa, CRM_TEMPERATURAS, statusPrazo, fmtData } from './constants.js'
import { ModalCRM } from './ModalCRM.jsx'
import { DashboardCRM } from './DashboardCRM.jsx'

export function GerenciarCRM() {
  const [contatos, setContatos] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('kanban') // 'kanban' | 'lista'
  const [modal, setModal] = useState(null)
  const [busca, setBusca] = useState('')
  const [filtroCorretor, setFiltroCorretor] = useState('')
  const [dragId, setDragId] = useState(null)
  const [dragOverEtapa, setDragOverEtapa] = useState(null)
  const fileRef = useRef()

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('crm_contatos').select('*').order('atualizado_em', { ascending: false })
    setContatos(data || [])
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const corretores = [...new Set(contatos.map(c => c.corretor).filter(Boolean))]

  const contatosFiltrados = contatos.filter(c => {
    const matchBusca = !busca || (c.nome || '').toLowerCase().includes(busca.toLowerCase()) || (c.telefone || '').includes(busca)
    const matchCorretor = !filtroCorretor || c.corretor === filtroCorretor
    return matchBusca && matchCorretor
  })

  const excluir = async (id) => {
    if (!confirm('Excluir este contato?')) return
    await supabaseClient.from('crm_contatos').delete().eq('id', id)
    showToast('Contato excluído', 'success')
    carregar()
  }

  const moverEtapa = async (id, novaEtapa) => {
    const contato = contatos.find(c => c.id === id)
    if (!contato || contato.etapa === novaEtapa) return
    // atualização otimista
    setContatos(prev => prev.map(c => c.id === id ? { ...c, etapa: novaEtapa } : c))
    const { error } = await supabaseClient.from('crm_contatos')
      .update({ etapa: novaEtapa, atualizado_em: new Date().toISOString() }).eq('id', id)
    if (error) { showToast('Erro ao mover', 'error'); carregar() }
    else showToast(`Movido para ${novaEtapa}`, 'success')
  }

  // ---------- IMPORTAR EXCEL ----------
  const importarExcel = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer)
      const sheet = wb.Sheets['Contatos'] || wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet, { raw: false, defval: '' })

      const mapEtapa = (v) => {
        const validas = CRM_ETAPAS.map(et => et.id)
        return validas.includes(v) ? v : 'Novo'
      }

      const normalizarTel = (t) => (t || '').toString().replace(/\D/g, '')
      const normalizarEmail = (em) => (em || '').toString().trim().toLowerCase()

      // Registros válidos vindos da planilha
      const registrosBrutos = rows
        .filter(r => (r['Nome'] || '').toString().trim() !== '')
        .map(r => ({
          nome: (r['Nome'] || '').toString().trim(),
          telefone: (r['Telefone'] || '').toString().trim(),
          email: (r['E-mail'] || r['Email'] || '').toString().trim(),
          origem: (r['Origem'] || 'Site').toString().trim(),
          etapa: mapEtapa((r['Etapa'] || 'Novo').toString().trim()),
          corretor: (r['Corretor'] || '').toString().trim(),
          imovel_interesse: (r['Imovel de Interesse'] || r['Imóvel de Interesse'] || '').toString().trim(),
          valor_estimado: parseFloat((r['Valor Estimado'] || '0').toString().replace(/[^\d,.-]/g, '').replace(',', '.')) || 0,
          observacoes: (r['Observacoes'] || r['Observações'] || '').toString().trim(),
          perfil: (r['Perfil'] || '').toString().trim(),
          temperatura: (r['Temperatura'] || 'Morno').toString().trim(),
          forma_pagamento: (r['Forma de Pagamento'] || 'Não definido').toString().trim(),
        }))

      if (registrosBrutos.length === 0) {
        showToast('Nenhum contato válido na planilha (coluna Nome vazia?)', 'error')
        return
      }

      // Buscar telefones e e-mails que já existem no banco
      const { data: existentes } = await supabaseClient.from('crm_contatos').select('telefone, email')
      const telExistentes = new Set((existentes || []).map(c => normalizarTel(c.telefone)).filter(Boolean))
      const emailExistentes = new Set((existentes || []).map(c => normalizarEmail(c.email)).filter(Boolean))

      // Conjuntos para detectar duplicatas DENTRO da própria planilha
      const telVistos = new Set()
      const emailVistos = new Set()

      const novos = []
      let ignorados = 0

      for (const reg of registrosBrutos) {
        const tel = normalizarTel(reg.telefone)
        const email = normalizarEmail(reg.email)

        const jaNoBanco = (tel && telExistentes.has(tel)) || (email && emailExistentes.has(email))
        const jaNaPlanilha = (tel && telVistos.has(tel)) || (email && emailVistos.has(email))

        if (jaNoBanco || jaNaPlanilha) {
          ignorados++
          continue
        }

        if (tel) telVistos.add(tel)
        if (email) emailVistos.add(email)
        novos.push(reg)
      }

      if (novos.length === 0) {
        showToast(`Nenhum contato novo. ${ignorados} já existia(m).`, 'info')
        if (fileRef.current) fileRef.current.value = ''
        return
      }

      const { error } = await supabaseClient.from('crm_contatos').insert(novos)
      if (error) throw error
      const msgIgnorados = ignorados > 0 ? ` (${ignorados} ignorado(s) por já existir)` : ''
      showToast(`${novos.length} contato(s) importado(s)!${msgIgnorados}`, 'success')
      carregar()
    } catch (err) {
      showToast('Erro ao importar: ' + err.message, 'error')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  // ---------- EXPORTAR EXCEL ----------
  const exportarExcel = () => {
    if (contatos.length === 0) { showToast('Nenhum contato para exportar', 'error'); return }
    const dados = contatos.map(c => ({
      'Nome': c.nome,
      'Telefone': c.telefone || '',
      'E-mail': c.email || '',
      'Origem': c.origem || '',
      'Etapa': c.etapa || '',
      'Temperatura': c.temperatura || '',
      'Perfil': c.perfil || '',
      'Corretor': c.corretor || '',
      'Imovel de Interesse': c.imovel_interesse || '',
      'Valor Estimado': c.valor_estimado || 0,
      'Forma de Pagamento': c.forma_pagamento || '',
      'Data do Contato': c.data_contato ? new Date(c.data_contato).toLocaleDateString('pt-BR') : '',
      'Prazo Retorno': c.prazo_retorno ? new Date(c.prazo_retorno).toLocaleDateString('pt-BR') : '',
      'Previsao Compra': c.previsao_compra ? new Date(c.previsao_compra).toLocaleDateString('pt-BR') : '',
      'Ultimo Contato': c.ultimo_contato ? new Date(c.ultimo_contato).toLocaleDateString('pt-BR') : '',
      'Motivo Perda': c.motivo_perda || '',
      'Observacoes': c.observacoes || '',
      'Cadastrado em': c.created_at ? new Date(c.created_at).toLocaleDateString('pt-BR') : '',
    }))
    const ws = XLSX.utils.json_to_sheet(dados)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Contatos')
    XLSX.writeFile(wb, `crm-leodihouse-${new Date().toISOString().slice(0,10)}.xlsx`)
    showToast('Excel exportado!', 'success')
  }

  // estatísticas rápidas
  const totalValor = contatosFiltrados
    .filter(c => c.etapa !== 'Perdido')
    .reduce((s, c) => s + (Number(c.valor_estimado) || 0), 0)

  return (
    <>
      <div className="page-header crm-page-header">
        <h1>CRM — <span>Funil de Vendas</span></h1>
        <div className="crm-header-actions" style={{display:'flex', gap:10}}>
          <input type="file" ref={fileRef} accept=".xlsx,.xls" onChange={importarExcel} style={{display:'none'}} />
          <button className="btn btn-outline" onClick={() => fileRef.current?.click()} style={{padding:'12px 20px', fontSize:12}}>📥 Importar Excel</button>
          <button className="btn btn-outline" onClick={exportarExcel} style={{padding:'12px 20px', fontSize:12}}>📤 Exportar Excel</button>
          <button className="btn btn-primary" onClick={() => setModal({})} style={{padding:'12px 20px', fontSize:12}}>+ Novo Contato</button>
        </div>
      </div>

      {/* Barra de controles */}
      <div className="crm-controles" style={{display:'flex', gap:15, marginBottom:25, flexWrap:'wrap', alignItems:'center'}}>
        <input
          type="text" placeholder="🔍 Buscar por nome ou telefone..."
          value={busca} onChange={e => setBusca(e.target.value)}
          style={{flex:1, minWidth:220, padding:12, background:'var(--preto)', border:'1px solid rgba(255,255,255,0.1)', color:'var(--branco)', fontFamily:'inherit', fontSize:14}}
        />
        <select value={filtroCorretor} onChange={e => setFiltroCorretor(e.target.value)}
          style={{padding:12, background:'var(--preto)', border:'1px solid rgba(255,255,255,0.1)', color:'var(--branco)', fontFamily:'inherit', fontSize:14}}>
          <option value="">Todos os corretores</option>
          {corretores.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="crm-view-toggle" style={{display:'flex', border:'1px solid var(--dourado)'}}>
          <button onClick={() => setView('kanban')} style={{padding:'10px 18px', background: view==='kanban'?'var(--dourado)':'transparent', color: view==='kanban'?'var(--preto)':'var(--dourado)', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:12, fontWeight:600}}>KANBAN</button>
          <button onClick={() => setView('lista')} style={{padding:'10px 18px', background: view==='lista'?'var(--dourado)':'transparent', color: view==='lista'?'var(--preto)':'var(--dourado)', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:12, fontWeight:600}}>LISTA</button>
          <button onClick={() => setView('dashboard')} style={{padding:'10px 18px', background: view==='dashboard'?'var(--dourado)':'transparent', color: view==='dashboard'?'var(--preto)':'var(--dourado)', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:12, fontWeight:600}}>DASHBOARD</button>
        </div>
      </div>

      {/* Resumo */}
      {view !== 'dashboard' && (
      <div style={{display:'flex', gap:20, marginBottom:25, flexWrap:'wrap'}}>
        <div style={{background:'var(--grafite)', padding:'14px 22px', borderLeft:'3px solid var(--dourado)'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>Contatos</div>
          <div style={{fontFamily:'Georgia', fontSize:24, color:'var(--dourado)'}}>{contatosFiltrados.length}</div>
        </div>
        <div style={{background:'var(--grafite)', padding:'14px 22px', borderLeft:'3px solid var(--verde)'}}>
          <div style={{color:'var(--cinza)', fontSize:11, textTransform:'uppercase', letterSpacing:1}}>Valor em Funil</div>
          <div style={{fontFamily:'Georgia', fontSize:24, color:'var(--verde)'}}>{fmtValor(totalValor)}</div>
        </div>
      </div>
      )}

      {loading ? <div className="loading">Carregando...</div> : (
        view === 'dashboard' ? (
          <DashboardCRM contatos={contatosFiltrados} />
        ) : view === 'kanban' ? (
          // ---------- KANBAN ----------
          <div className="crm-kanban" style={{display:'flex', gap:15, overflowX:'auto', paddingBottom:20}}>
            {CRM_ETAPAS.map(etapa => {
              const cards = contatosFiltrados.filter(c => normalizarEtapa(c.etapa) === etapa.id)
              const valorColuna = cards.reduce((s,c) => s + (Number(c.valor_estimado)||0), 0)
              const isDragOver = dragOverEtapa === etapa.id
              return (
                <div key={etapa.id}
                  onDragOver={e => { e.preventDefault(); if (dragOverEtapa !== etapa.id) setDragOverEtapa(etapa.id) }}
                  onDragLeave={() => setDragOverEtapa(prev => prev === etapa.id ? null : prev)}
                  onDrop={() => { if (dragId) { moverEtapa(dragId, etapa.id); setDragId(null) } setDragOverEtapa(null) }}
                  style={{
                    minWidth:270, flex:'0 0 270px',
                    background: isDragOver ? 'rgba(201,169,97,0.08)' : 'var(--grafite)',
                    borderTop:`3px solid ${etapa.cor}`,
                    outline: isDragOver ? `2px dashed ${etapa.cor}` : 'none',
                    outlineOffset: -2,
                    display:'flex', flexDirection:'column', maxHeight:'72vh',
                    transition:'background 0.15s'
                  }}>
                  <div style={{padding:'15px 18px', borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                      <span style={{fontWeight:600, color:etapa.cor, fontSize:13, textTransform:'uppercase', letterSpacing:1}}>{etapa.label}</span>
                      <span style={{background:'rgba(255,255,255,0.1)', borderRadius:12, padding:'2px 10px', fontSize:12}}>{cards.length}</span>
                    </div>
                    {valorColuna > 0 && <div style={{fontSize:11, color:'var(--cinza)', marginTop:4}}>{fmtValor(valorColuna)}</div>}
                  </div>
                  <div className="crm-coluna-scroll" style={{padding:12, overflowY:'auto', flex:1, display:'flex', flexDirection:'column', gap:10}}>
                    {cards.length === 0 ? (
                      <div style={{color:'var(--cinza-escuro)', fontSize:12, textAlign:'center', padding:'20px 0'}}>Vazio</div>
                    ) : cards.map(c => {
                      const temp = CRM_TEMPERATURAS.find(t => t.id === c.temperatura)
                      const sp = statusPrazo(c.prazo_retorno)
                      return (
                      <div key={c.id}
                        className="crm-card"
                        draggable
                        onDragStart={() => setDragId(c.id)}
                        onDragEnd={() => { setDragId(null); setDragOverEtapa(null) }}
                        onClick={() => setModal(c)}
                        style={{
                          background:'var(--grafite-claro)', padding:14, cursor:'grab',
                          borderLeft:`2px solid ${etapa.cor}`, position:'relative',
                          opacity: dragId === c.id ? 0.4 : 1
                        }}>
                        <button
                          className="crm-card-del"
                          onClick={(e) => { e.stopPropagation(); excluir(c.id) }}
                          title="Excluir contato"
                          style={{
                            position:'absolute', top:8, right:8, width:24, height:24,
                            border:'none', borderRadius:'50%', background:'rgba(231,76,60,0.15)',
                            color:'var(--vermelho)', cursor:'pointer', fontSize:13, lineHeight:1,
                            display:'flex', alignItems:'center', justifyContent:'center'
                          }}>🗑</button>
                        <div style={{display:'flex', alignItems:'center', gap:6, marginBottom:6, paddingRight:24}}>
                          {temp && <span title={`Lead ${temp.id}`} style={{fontSize:13}}>{temp.label.split(' ')[0]}</span>}
                          <span style={{fontWeight:600, fontSize:14}}>{c.nome}</span>
                        </div>
                        {c.telefone && <div style={{fontSize:12, color:'var(--cinza)', marginBottom:3}}>📱 {c.telefone}</div>}
                        {c.imovel_interesse && <div style={{fontSize:12, color:'#bbb', marginBottom:6}}>🏠 {c.imovel_interesse}</div>}
                        {sp && (
                          <div style={{
                            fontSize:11, marginBottom:6, padding:'3px 8px', borderRadius:4, display:'inline-block',
                            background: sp === 'atrasado' ? 'rgba(231,76,60,0.15)' : sp === 'hoje' ? 'rgba(243,156,18,0.15)' : 'rgba(255,255,255,0.05)',
                            color: sp === 'atrasado' ? '#e74c3c' : sp === 'hoje' ? '#f39c12' : 'var(--cinza)'
                          }}>
                            {sp === 'atrasado' ? '🔴 Retorno atrasado' : sp === 'hoje' ? '🟡 Retornar hoje' : `📅 Retorno ${fmtData(c.prazo_retorno)}`}
                          </div>
                        )}
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                          {c.valor_estimado > 0 && <span style={{color:'var(--dourado)', fontSize:13, fontWeight:600}}>{fmtValor(c.valor_estimado)}</span>}
                          {c.corretor && <span style={{fontSize:10, color:'var(--cinza)', background:'rgba(201,169,97,0.1)', padding:'2px 8px'}}>{c.corretor}</span>}
                        </div>
                      </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          // ---------- LISTA ----------
          contatosFiltrados.length === 0 ? (
            <div className="empty-state"><h3>Nenhum contato encontrado</h3><p>Importe uma planilha ou cadastre manualmente.</p></div>
          ) : (
            <table className="admin-table">
              <thead><tr><th>Nome</th><th>Contato</th><th>Etapa</th><th>Origem</th><th>Imóvel</th><th>Valor</th><th>Corretor</th><th>Ações</th></tr></thead>
              <tbody>
                {contatosFiltrados.map(c => {
                  const etapaObj = CRM_ETAPAS.find(e => e.id === normalizarEtapa(c.etapa)) || CRM_ETAPAS[0]
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.nome}</strong></td>
                      <td><small>{c.telefone}</small><br/><small style={{color:'var(--cinza)'}}>{c.email}</small></td>
                      <td><span style={{color:etapaObj.cor, fontWeight:600, fontSize:12}}>● {etapaObj.label}</span></td>
                      <td><small>{c.origem}</small></td>
                      <td><small style={{color:'#bbb'}}>{c.imovel_interesse}</small></td>
                      <td style={{color:'var(--dourado)'}}>{fmtValor(c.valor_estimado)}</td>
                      <td><small>{c.corretor}</small></td>
                      <td>
                        {c.telefone && <a href={`https://wa.me/55${(c.telefone||'').replace(/\D/g,'')}`} target="_blank" className="btn-sm btn-edit" style={{textDecoration:'none', display:'inline-block'}}>WhatsApp</a>}
                        <button className="btn-sm btn-edit" onClick={() => setModal(c)}>Editar</button>
                        <button className="btn-sm btn-delete" onClick={() => excluir(c.id)}>Excluir</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )
        )
      )}

      {modal && <ModalCRM contato={modal} onClose={() => setModal(null)} onSave={() => { carregar(); setModal(null) }} />}
    </>
  )
}