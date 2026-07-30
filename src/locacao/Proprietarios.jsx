import { useState, useEffect } from 'react'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import { LOC_TIPOS_CONTA } from './constants.js'

// ============ MODAL (definido FORA do componente pai) ============
export function ModalProprietario({ item, onClose, onSave }) {
  const [form, setForm] = useState({
    nome: item.nome || '',
    cpf_cnpj: item.cpf_cnpj || '',
    telefone: item.telefone || '',
    email: item.email || '',
    endereco: item.endereco || '',
    banco: item.banco || '',
    agencia: item.agencia || '',
    conta: item.conta || '',
    tipo_conta: item.tipo_conta || '',
    pix: item.pix || '',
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
        const { error } = await supabaseClient.from('loc_proprietarios').update(dados).eq('id', item.id)
        if (error) throw error
        showToast('Proprietário atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('loc_proprietarios').insert([dados])
        if (error) throw error
        showToast('Proprietário cadastrado!', 'success')
      }
      onSave()
    } catch (err) { showToast('Erro: ' + err.message, 'error') }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{item.id ? 'Editar' : 'Novo'} Proprietário</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="modal-section">
            <h4>👤 Dados Pessoais</h4>
            <div className="form-group">
              <label>Nome / Razão Social *</label>
              <input type="text" value={form.nome} onChange={e => setForm({...form, nome:e.target.value})} placeholder="Nome completo do proprietário" />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>CPF / CNPJ</label>
                <input type="text" value={form.cpf_cnpj} onChange={e => setForm({...form, cpf_cnpj:e.target.value})} placeholder="000.000.000-00" />
              </div>
              <div className="form-group">
                <label>Telefone / WhatsApp</label>
                <input type="text" value={form.telefone} onChange={e => setForm({...form, telefone:e.target.value})} placeholder="65999990000" />
              </div>
              <div className="form-group">
                <label>E-mail</label>
                <input type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="email@exemplo.com" />
              </div>
            </div>
            <div className="form-group">
              <label>Endereço</label>
              <input type="text" value={form.endereco} onChange={e => setForm({...form, endereco:e.target.value})} placeholder="Rua, número, bairro, cidade" />
            </div>
          </div>

          <div className="modal-section">
            <h4>🏦 Dados Bancários p/ Repasse</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label>Banco</label>
                <input type="text" value={form.banco} onChange={e => setForm({...form, banco:e.target.value})} placeholder="Ex: Banco do Brasil" />
              </div>
              <div className="form-group">
                <label>Agência</label>
                <input type="text" value={form.agencia} onChange={e => setForm({...form, agencia:e.target.value})} placeholder="0000" />
              </div>
              <div className="form-group">
                <label>Conta</label>
                <input type="text" value={form.conta} onChange={e => setForm({...form, conta:e.target.value})} placeholder="00000-0" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Tipo de Conta</label>
                <select value={form.tipo_conta} onChange={e => setForm({...form, tipo_conta:e.target.value})}>
                  <option value="">Não informado</option>
                  {LOC_TIPOS_CONTA.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Chave PIX</label>
                <input type="text" value={form.pix} onChange={e => setForm({...form, pix:e.target.value})} placeholder="CPF, e-mail, telefone ou aleatória" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Observações</h4>
            <div className="form-group">
              <textarea value={form.observacoes} onChange={e => setForm({...form, observacoes:e.target.value})} placeholder="Anotações sobre o proprietário..." rows="3"></textarea>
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
export function Proprietarios() {
  const [lista, setLista] = useState([])
  const [contagemImoveis, setContagemImoveis] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('loc_proprietarios')
      .select('*').order('created_at', { ascending: false })
    setLista(data || [])

    // Conta quantos imóveis cada proprietário tem (usado na tabela e na trava de exclusão)
    const { data: imoveis } = await supabaseClient.from('loc_imoveis').select('proprietario_id')
    const cont = {}
    for (const i of (imoveis || [])) {
      if (i.proprietario_id) cont[i.proprietario_id] = (cont[i.proprietario_id] || 0) + 1
    }
    setContagemImoveis(cont)
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const excluir = async (p) => {
    const qtd = contagemImoveis[p.id] || 0
    if (qtd > 0) {
      showToast(`Não é possível excluir: ${qtd} imóvel(is) vinculado(s) a este proprietário`, 'error')
      return
    }
    if (!confirm(`Excluir o proprietário ${p.nome}?`)) return
    const { error } = await supabaseClient.from('loc_proprietarios').delete().eq('id', p.id)
    if (error) { showToast('Erro ao excluir: ' + error.message, 'error'); return }
    showToast('Proprietário excluído', 'success')
    carregar()
  }

  const temDadosBancarios = (p) => !!(p.pix || (p.banco && p.conta))

  return (
    <>
      <div className="loc-subheader" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:20}}>
        <div style={{color:'var(--cinza)', fontSize:13}}>
          {lista.length} proprietário(s) cadastrado(s)
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})} style={{padding:'12px 20px', fontSize:12}}>+ Novo Proprietário</button>
      </div>

      {loading ? <div className="loading">Carregando...</div> : (
        lista.length === 0 ? (
          <div className="empty-state">
            <h3>Nenhum proprietário cadastrado</h3>
            <p>Cadastre os proprietários antes de cadastrar os imóveis de locação.</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nome</th><th>CPF / CNPJ</th><th>Contato</th><th>Imóveis</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map(p => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nome}</strong>
                    {!temDadosBancarios(p) && (
                      <><br/><small style={{color:'var(--cinza)'}}>⚠ sem dados bancários</small></>
                    )}
                  </td>
                  <td><small>{p.cpf_cnpj || '—'}</small></td>
                  <td>
                    <small>{p.telefone || '—'}</small>
                    {p.email && <><br/><small style={{color:'var(--cinza)'}}>{p.email}</small></>}
                  </td>
                  <td>
                    <span style={{color: (contagemImoveis[p.id] || 0) > 0 ? 'var(--dourado)' : 'var(--cinza)', fontWeight:600}}>
                      {contagemImoveis[p.id] || 0}
                    </span>
                  </td>
                  <td>
                    {p.telefone && (
                      <a href={`https://wa.me/55${(p.telefone||'').replace(/\D/g,'')}`} target="_blank" className="btn-sm btn-edit" style={{textDecoration:'none', display:'inline-block'}}>WhatsApp</a>
                    )}
                    <button className="btn-sm btn-edit" onClick={() => setModal(p)}>Editar</button>
                    <button className="btn-sm btn-delete" onClick={() => excluir(p)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {modal && <ModalProprietario item={modal} onClose={() => setModal(null)} onSave={() => { carregar(); setModal(null) }} />}
    </>
  )
}
