import { useState, useEffect } from 'react'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import {
  LOC_TIPOS_IMOVEL, LOC_STATUS_IMOVEL, acharStatus,
  fmtValor, enderecoResumo,
} from './constants.js'

// ============ MODAL (definido FORA do componente pai) ============
export function ModalImovelLocacao({ item, proprietarios, onClose, onSave }) {
  const [form, setForm] = useState({
    proprietario_id: item.proprietario_id || '',
    codigo: item.codigo || '',
    tipo: item.tipo || 'Casa',
    cep: item.cep || '',
    rua: item.rua || '',
    numero: item.numero || '',
    complemento: item.complemento || '',
    bairro: item.bairro || '',
    cidade: item.cidade || '',
    estado: item.estado || '',
    quartos: item.quartos ?? '',
    banheiros: item.banheiros ?? '',
    vagas_garagem: item.vagas_garagem ?? '',
    area: item.area ?? '',
    valor_aluguel: item.valor_aluguel ?? '',
    valor_condominio: item.valor_condominio ?? '',
    valor_iptu: item.valor_iptu ?? '',
    percentual_comissao: item.percentual_comissao ?? 10,
    status: item.status || 'Disponível',
    observacoes: item.observacoes || '',
  })
  const [buscandoCep, setBuscandoCep] = useState(false)

  // ViaCEP — mesma lógica do ModalImovel de venda (App.jsx)
  const buscarCep = async (cepValue) => {
    const cepLimpo = cepValue.replace(/\D/g, '')
    if (cepLimpo.length !== 8) return
    setBuscandoCep(true)
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)
      const data = await res.json()
      if (data.erro) {
        showToast('CEP não encontrado', 'error')
      } else {
        setForm(f => ({
          ...f,
          rua: data.logradouro || f.rua,
          bairro: data.bairro || f.bairro,
          cidade: data.localidade || f.cidade,
          estado: data.uf || f.estado
        }))
        showToast('Endereço encontrado!', 'success')
      }
    } catch (err) {
      showToast('Erro ao buscar CEP', 'error')
    }
    setBuscandoCep(false)
  }

  const handleCepChange = (e) => {
    const valor = e.target.value
    setForm({...form, cep: valor})
    const cepLimpo = valor.replace(/\D/g, '')
    if (cepLimpo.length === 8) buscarCep(valor)
  }

  const salvar = async () => {
    if (!form.proprietario_id) { showToast('Selecione o proprietário', 'error'); return }
    if (!form.rua.trim()) { showToast('Preencha a rua do imóvel', 'error'); return }
    const dados = {
      ...form,
      // FK uuid não aceita string vazia
      proprietario_id: form.proprietario_id || null,
      codigo: form.codigo.trim(),
      rua: form.rua.trim(),
      // colunas int
      quartos: parseInt(form.quartos) || 0,
      banheiros: parseInt(form.banheiros) || 0,
      vagas_garagem: parseInt(form.vagas_garagem) || 0,
      area: parseInt(form.area) || 0,
      // colunas numeric
      valor_aluguel: parseFloat(form.valor_aluguel) || 0,
      valor_condominio: parseFloat(form.valor_condominio) || 0,
      valor_iptu: parseFloat(form.valor_iptu) || 0,
      percentual_comissao: parseFloat(form.percentual_comissao) || 0,
      atualizado_em: new Date().toISOString(),
    }
    try {
      if (item.id) {
        const { error } = await supabaseClient.from('loc_imoveis').update(dados).eq('id', item.id)
        if (error) throw error
        showToast('Imóvel atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('loc_imoveis').insert([dados])
        if (error) throw error
        showToast('Imóvel cadastrado!', 'success')
      }
      onSave()
    } catch (err) { showToast('Erro: ' + err.message, 'error') }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{item.id ? 'Editar' : 'Novo'} Imóvel de Locação</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="modal-section">
            <h4>🏦 Proprietário</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Proprietário *</label>
                <select value={form.proprietario_id} onChange={e => setForm({...form, proprietario_id:e.target.value})}>
                  <option value="">Selecione o proprietário...</option>
                  {proprietarios.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Código do Imóvel</label>
                <input type="text" value={form.codigo} onChange={e => setForm({...form, codigo:e.target.value})} placeholder="Ex: A-102" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📍 Endereço</h4>
            <div className="form-row">
              <div className="form-group">
                <label>
                  CEP
                  {buscandoCep && <span className="cep-loading">buscando...</span>}
                </label>
                <input type="text" value={form.cep} onChange={handleCepChange} placeholder="78000-000" maxLength="9" />
              </div>
              <div className="form-group">
                <label>Rua *</label>
                <input type="text" value={form.rua} onChange={e => setForm({...form, rua:e.target.value})} placeholder="Rua das Flores" />
              </div>
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>Número</label>
                <input type="text" value={form.numero} onChange={e => setForm({...form, numero:e.target.value})} placeholder="123" />
              </div>
              <div className="form-group">
                <label>Complemento</label>
                <input type="text" value={form.complemento} onChange={e => setForm({...form, complemento:e.target.value})} placeholder="Apto 101" />
              </div>
              <div className="form-group">
                <label>Bairro</label>
                <input type="text" value={form.bairro} onChange={e => setForm({...form, bairro:e.target.value})} placeholder="Centro" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Cidade</label>
                <input type="text" value={form.cidade} onChange={e => setForm({...form, cidade:e.target.value})} placeholder="Cuiabá" />
              </div>
              <div className="form-group">
                <label>Estado</label>
                <input type="text" value={form.estado} onChange={e => setForm({...form, estado:e.target.value})} placeholder="MT" maxLength="2" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>🏠 Características</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Tipo</label>
                <select value={form.tipo} onChange={e => setForm({...form, tipo:e.target.value})}>
                  {LOC_TIPOS_IMOVEL.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Área (m²)</label>
                <input type="number" value={form.area} onChange={e => setForm({...form, area:e.target.value})} placeholder="120" />
              </div>
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>Quartos</label>
                <input type="number" value={form.quartos} onChange={e => setForm({...form, quartos:e.target.value})} placeholder="3" />
              </div>
              <div className="form-group">
                <label>Banheiros</label>
                <input type="number" value={form.banheiros} onChange={e => setForm({...form, banheiros:e.target.value})} placeholder="2" />
              </div>
              <div className="form-group">
                <label>Vagas de Garagem</label>
                <input type="number" value={form.vagas_garagem} onChange={e => setForm({...form, vagas_garagem:e.target.value})} placeholder="2" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>💰 Valores</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Valor do Aluguel (R$)</label>
                <input type="number" step="0.01" value={form.valor_aluguel} onChange={e => setForm({...form, valor_aluguel:e.target.value})} placeholder="2500.00" />
              </div>
              <div className="form-group">
                <label>Condomínio (R$)</label>
                <input type="number" step="0.01" value={form.valor_condominio} onChange={e => setForm({...form, valor_condominio:e.target.value})} placeholder="0.00" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>IPTU (R$)</label>
                <input type="number" step="0.01" value={form.valor_iptu} onChange={e => setForm({...form, valor_iptu:e.target.value})} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label>Comissão da Imobiliária (%)</label>
                <input type="number" step="0.01" value={form.percentual_comissao} onChange={e => setForm({...form, percentual_comissao:e.target.value})} placeholder="10" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>🔖 Status</h4>
            <div className="form-group">
              <label>Situação do Imóvel</label>
              <select value={form.status} onChange={e => setForm({...form, status:e.target.value})}>
                {LOC_STATUS_IMOVEL.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Observações</h4>
            <div className="form-group">
              <textarea value={form.observacoes} onChange={e => setForm({...form, observacoes:e.target.value})} placeholder="Anotações sobre o imóvel..." rows="3"></textarea>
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
export function ImoveisLocacao() {
  const [lista, setLista] = useState([])
  const [proprietarios, setProprietarios] = useState([])
  const [contagemContratos, setContagemContratos] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('loc_imoveis')
      .select('*').order('created_at', { ascending: false })
    setLista(data || [])

    // Proprietários: alimentam o select do modal e o nome na tabela
    const { data: props } = await supabaseClient.from('loc_proprietarios')
      .select('id, nome').order('nome')
    setProprietarios(props || [])

    // Contratos por imóvel (usado na trava de exclusão)
    const { data: contratos } = await supabaseClient.from('loc_contratos').select('imovel_id')
    const cont = {}
    for (const c of (contratos || [])) {
      if (c.imovel_id) cont[c.imovel_id] = (cont[c.imovel_id] || 0) + 1
    }
    setContagemContratos(cont)
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const nomeProprietario = (id) => proprietarios.find(p => p.id === id)?.nome || '—'

  const abrirNovo = () => {
    if (proprietarios.length === 0) {
      showToast('Cadastre um proprietário antes de cadastrar imóveis', 'error')
      return
    }
    setModal({})
  }

  const excluir = async (im) => {
    const qtd = contagemContratos[im.id] || 0
    if (qtd > 0) {
      showToast(`Não é possível excluir: ${qtd} contrato(s) vinculado(s) a este imóvel`, 'error')
      return
    }
    if (!confirm(`Excluir o imóvel ${im.codigo || enderecoResumo(im)}?`)) return
    const { error } = await supabaseClient.from('loc_imoveis').delete().eq('id', im.id)
    if (error) { showToast('Erro ao excluir: ' + error.message, 'error'); return }
    showToast('Imóvel excluído', 'success')
    carregar()
  }

  return (
    <>
      <div className="loc-subheader" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:20}}>
        <div style={{color:'var(--cinza)', fontSize:13}}>
          {lista.length} imóvel(is) de locação
        </div>
        <button className="btn btn-primary" onClick={abrirNovo} style={{padding:'12px 20px', fontSize:12}}>+ Novo Imóvel</button>
      </div>

      {loading ? <div className="loading">Carregando...</div> : (
        lista.length === 0 ? (
          <div className="empty-state">
            <h3>Nenhum imóvel de locação cadastrado</h3>
            <p>{proprietarios.length === 0
              ? 'Cadastre um proprietário primeiro, na aba Proprietários.'
              : 'Cadastre os imóveis disponíveis para locação.'}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Imóvel</th><th>Tipo</th><th>Proprietário</th><th>Aluguel</th><th>Status</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map(im => {
                const st = acharStatus(LOC_STATUS_IMOVEL, im.status)
                return (
                  <tr key={im.id}>
                    <td>
                      {im.codigo && <><strong>{im.codigo}</strong><br/></>}
                      <small>{enderecoResumo(im)}</small>
                      {im.cidade && (
                        <><br/><small style={{color:'var(--cinza)'}}>{im.cidade}{im.estado ? ` - ${im.estado}` : ''}</small></>
                      )}
                    </td>
                    <td><small>{im.tipo || '—'}</small></td>
                    <td><small>{nomeProprietario(im.proprietario_id)}</small></td>
                    <td>
                      <span style={{color:'var(--dourado)'}}>{fmtValor(im.valor_aluguel)}</span>
                      {im.valor_condominio > 0 && (
                        <><br/><small style={{color:'var(--cinza)'}}>+ cond. {fmtValor(im.valor_condominio)}</small></>
                      )}
                    </td>
                    <td><span style={{color:st.cor, fontWeight:600, fontSize:12}}>● {st.label}</span></td>
                    <td>
                      <button className="btn-sm btn-edit" onClick={() => setModal(im)}>Editar</button>
                      <button className="btn-sm btn-delete" onClick={() => excluir(im)}>Excluir</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )
      )}

      {modal && (
        <ModalImovelLocacao
          item={modal}
          proprietarios={proprietarios}
          onClose={() => setModal(null)}
          onSave={() => { carregar(); setModal(null) }}
        />
      )}
    </>
  )
}
