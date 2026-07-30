import { useState, useEffect } from 'react'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import { LOC_ESTADOS_CIVIS } from './constants.js'

// ============ MODAL (definido FORA do componente pai) ============
export function ModalInquilino({ item, onClose, onSave }) {
  const [form, setForm] = useState({
    nome: item.nome || '',
    cpf: item.cpf || '',
    rg: item.rg || '',
    telefone: item.telefone || '',
    email: item.email || '',
    profissao: item.profissao || '',
    estado_civil: item.estado_civil || '',
    nacionalidade: item.nacionalidade || 'Brasileira',
    observacoes: item.observacoes || '',
  })

  const salvar = async () => {
    if (!form.nome.trim()) { showToast('Preencha o nome', 'error'); return }
    const dados = {
      ...form,
      nome: form.nome.trim(),
      atualizado_em: new Date().toISOString(),
    }
    try {
      if (item.id) {
        const { error } = await supabaseClient.from('loc_inquilinos').update(dados).eq('id', item.id)
        if (error) throw error
        showToast('Inquilino atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('loc_inquilinos').insert([dados])
        if (error) throw error
        showToast('Inquilino cadastrado!', 'success')
      }
      onSave()
    } catch (err) { showToast('Erro: ' + err.message, 'error') }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{item.id ? 'Editar' : 'Novo'} Inquilino</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="modal-section">
            <h4>👤 Dados Pessoais</h4>
            <div className="form-group">
              <label>Nome Completo *</label>
              <input type="text" value={form.nome} onChange={e => setForm({...form, nome:e.target.value})} placeholder="Nome completo do inquilino" />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>CPF</label>
                <input type="text" value={form.cpf} onChange={e => setForm({...form, cpf:e.target.value})} placeholder="000.000.000-00" />
              </div>
              <div className="form-group">
                <label>RG</label>
                <input type="text" value={form.rg} onChange={e => setForm({...form, rg:e.target.value})} placeholder="0000000-0" />
              </div>
              <div className="form-group">
                <label>Telefone / WhatsApp</label>
                <input type="text" value={form.telefone} onChange={e => setForm({...form, telefone:e.target.value})} placeholder="65999990000" />
              </div>
            </div>
            <div className="form-group">
              <label>E-mail</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="email@exemplo.com" />
            </div>
          </div>

          <div className="modal-section">
            <h4>📋 Dados Complementares</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label>Profissão</label>
                <input type="text" value={form.profissao} onChange={e => setForm({...form, profissao:e.target.value})} placeholder="Ex: Engenheiro" />
              </div>
              <div className="form-group">
                <label>Estado Civil</label>
                <select value={form.estado_civil} onChange={e => setForm({...form, estado_civil:e.target.value})}>
                  <option value="">Não informado</option>
                  {LOC_ESTADOS_CIVIS.map(ec => <option key={ec} value={ec}>{ec}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Nacionalidade</label>
                <input type="text" value={form.nacionalidade} onChange={e => setForm({...form, nacionalidade:e.target.value})} placeholder="Brasileira" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Observações</h4>
            <div className="form-group">
              <textarea value={form.observacoes} onChange={e => setForm({...form, observacoes:e.target.value})} placeholder="Anotações sobre o inquilino..." rows="3"></textarea>
            </div>
          </div>

        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={salvar}>{item.id ? 'Atualizar' : 'Cadastrar'}</button>
        </div>
      </div>
    </div>
  )
}

// ============ LISTA ============
export function Inquilinos() {
  const [lista, setLista] = useState([])
  const [contagemContratos, setContagemContratos] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('loc_inquilinos')
      .select('*').order('created_at', { ascending: false })
    setLista(data || [])

    // Conta contratos por inquilino (usado na tabela e na trava de exclusão)
    const { data: contratos } = await supabaseClient.from('loc_contratos').select('inquilino_id')
    const cont = {}
    for (const c of (contratos || [])) {
      if (c.inquilino_id) cont[c.inquilino_id] = (cont[c.inquilino_id] || 0) + 1
    }
    setContagemContratos(cont)
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const excluir = async (i) => {
    const qtd = contagemContratos[i.id] || 0
    if (qtd > 0) {
      showToast(`Não é possível excluir: ${qtd} contrato(s) vinculado(s) a este inquilino`, 'error')
      return
    }
    if (!confirm(`Excluir o inquilino ${i.nome}?`)) return
    const { error } = await supabaseClient.from('loc_inquilinos').delete().eq('id', i.id)
    if (error) { showToast('Erro ao excluir: ' + error.message, 'error'); return }
    showToast('Inquilino excluído', 'success')
    carregar()
  }

  return (
    <>
      <div className="loc-subheader" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:20}}>
        <div style={{color:'var(--cinza)', fontSize:13}}>
          {lista.length} inquilino(s) cadastrado(s)
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})} style={{padding:'12px 20px', fontSize:12}}>+ Novo Inquilino</button>
      </div>

      {loading ? <div className="loading">Carregando...</div> : (
        lista.length === 0 ? (
          <div className="empty-state">
            <h3>Nenhum inquilino cadastrado</h3>
            <p>Cadastre os inquilinos para poder vinculá-los aos contratos.</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nome</th><th>CPF</th><th>Contato</th><th>Contratos</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map(i => (
                <tr key={i.id}>
                  <td>
                    <strong>{i.nome}</strong>
                    {i.profissao && <><br/><small style={{color:'var(--cinza)'}}>{i.profissao}</small></>}
                    {!i.cpf && <><br/><small style={{color:'var(--cinza)'}}>⚠ sem CPF</small></>}
                  </td>
                  <td><small>{i.cpf || '—'}</small></td>
                  <td>
                    <small>{i.telefone || '—'}</small>
                    {i.email && <><br/><small style={{color:'var(--cinza)'}}>{i.email}</small></>}
                  </td>
                  <td>
                    <span style={{color: (contagemContratos[i.id] || 0) > 0 ? 'var(--dourado)' : 'var(--cinza)', fontWeight:600}}>
                      {contagemContratos[i.id] || 0}
                    </span>
                  </td>
                  <td>
                    {i.telefone && (
                      <a href={`https://wa.me/55${(i.telefone||'').replace(/\D/g,'')}`} target="_blank" className="btn-sm btn-edit" style={{textDecoration:'none', display:'inline-block'}}>WhatsApp</a>
                    )}
                    <button className="btn-sm btn-edit" onClick={() => setModal(i)}>Editar</button>
                    <button className="btn-sm btn-delete" onClick={() => excluir(i)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {modal && <ModalInquilino item={modal} onClose={() => setModal(null)} onSave={() => { carregar(); setModal(null) }} />}
    </>
  )
}
