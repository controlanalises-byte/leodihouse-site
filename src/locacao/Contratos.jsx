import { useState, useEffect } from 'react'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import {
  LOC_INDICES_REAJUSTE, LOC_STATUS_CONTRATO, acharStatus,
  fmtValor, fmtVigencia, labelImovel, hoje, gerarNumeroContrato,
} from './constants.js'

// Vigência padrão de locação: 12 meses menos 1 dia (01/02/2026 -> 31/01/2027).
// O meio-dia no parse evita que o fuso horário jogue a data pro dia anterior.
const somar12Meses = (inicio) => {
  const d = new Date(inicio + 'T12:00:00')
  if (isNaN(d)) return ''
  d.setFullYear(d.getFullYear() + 1)
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

// ============ MODAL (definido FORA do componente pai) ============
export function ModalContrato({ item, imoveis, inquilinos, totalContratos, onClose, onSave }) {
  const [form, setForm] = useState({
    numero_contrato: item.numero_contrato || '',
    imovel_id: item.imovel_id || '',
    inquilino_id: item.inquilino_id || '',
    data_inicio: item.data_inicio || hoje(),
    data_fim: item.data_fim || '',
    dia_vencimento: item.dia_vencimento ?? 10,
    valor_aluguel: item.valor_aluguel ?? '',
    valor_condominio: item.valor_condominio ?? '',
    valor_iptu: item.valor_iptu ?? '',
    percentual_comissao: item.percentual_comissao ?? 10,
    indice_reajuste: item.indice_reajuste || 'IGP-M',
    percentual_multa: item.percentual_multa ?? 10,
    percentual_juros_dia: item.percentual_juros_dia ?? 0.033,
    dia_util_repasse: item.dia_util_repasse ?? 5,
    status: item.status || 'Ativo',
    observacoes: item.observacoes || '',
  })

  // Ao ESCOLHER um imóvel, copia os valores dele para o contrato (seguem editáveis).
  // Só roda no onChange — nunca na abertura do modal, para não sobrescrever
  // os valores já negociados de um contrato existente.
  const trocarImovel = (imovelId) => {
    const im = imoveis.find(i => i.id === imovelId)
    if (!im) { setForm(f => ({ ...f, imovel_id: imovelId })); return }
    setForm(f => ({
      ...f,
      imovel_id: imovelId,
      valor_aluguel: im.valor_aluguel ?? '',
      valor_condominio: im.valor_condominio ?? '',
      valor_iptu: im.valor_iptu ?? '',
      percentual_comissao: im.percentual_comissao ?? 10,
    }))
  }

  // Sugere data_fim = 12 meses, apenas se ainda estiver vazia
  const trocarDataInicio = (valor) => {
    setForm(f => ({
      ...f,
      data_inicio: valor,
      data_fim: f.data_fim || (valor ? somar12Meses(valor) : ''),
    }))
  }

  const salvar = async () => {
    if (!form.imovel_id) { showToast('Selecione o imóvel', 'error'); return }
    if (!form.inquilino_id) { showToast('Selecione o inquilino', 'error'); return }
    if (!form.data_inicio) { showToast('Informe a data de início', 'error'); return }
    if (form.data_fim && form.data_fim <= form.data_inicio) {
      showToast('A data de fim deve ser posterior à data de início', 'error'); return
    }

    const dados = {
      ...form,
      // numeração automática quando o campo fica vazio
      numero_contrato: form.numero_contrato.trim() || gerarNumeroContrato(totalContratos),
      // FK uuid não aceita string vazia
      imovel_id: form.imovel_id || null,
      inquilino_id: form.inquilino_id || null,
      // colunas date: vazio precisa virar null
      data_inicio: form.data_inicio || null,
      data_fim: form.data_fim || null,
      // colunas int
      dia_vencimento: parseInt(form.dia_vencimento) || 10,
      dia_util_repasse: parseInt(form.dia_util_repasse) || 5,
      // colunas numeric
      valor_aluguel: parseFloat(form.valor_aluguel) || 0,
      valor_condominio: parseFloat(form.valor_condominio) || 0,
      valor_iptu: parseFloat(form.valor_iptu) || 0,
      percentual_comissao: parseFloat(form.percentual_comissao) || 0,
      percentual_multa: parseFloat(form.percentual_multa) || 0,
      percentual_juros_dia: parseFloat(form.percentual_juros_dia) || 0,
      atualizado_em: new Date().toISOString(),
    }

    try {
      if (item.id) {
        const { error } = await supabaseClient.from('loc_contratos').update(dados).eq('id', item.id)
        if (error) throw error
        showToast('Contrato atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('loc_contratos').insert([dados])
        if (error) throw error
        showToast('Contrato cadastrado!', 'success')
      }
      onSave()
    } catch (err) { showToast('Erro: ' + err.message, 'error') }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{item.id ? 'Editar' : 'Novo'} Contrato de Locação</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="modal-section">
            <h4>🏠 Imóvel e Inquilino</h4>
            <div className="form-group">
              <label>Imóvel *</label>
              <select value={form.imovel_id} onChange={e => trocarImovel(e.target.value)}>
                <option value="">Selecione o imóvel...</option>
                {imoveis.map(im => (
                  <option key={im.id} value={im.id}>
                    {labelImovel(im)}{im.status ? ` (${im.status})` : ''}
                  </option>
                ))}
              </select>
              <small style={{color:'var(--cinza)', fontSize:11}}>
                Ao escolher o imóvel, os valores abaixo são preenchidos automaticamente e seguem editáveis.
              </small>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Inquilino *</label>
                <select value={form.inquilino_id} onChange={e => setForm({...form, inquilino_id:e.target.value})}>
                  <option value="">Selecione o inquilino...</option>
                  {inquilinos.map(iq => <option key={iq.id} value={iq.id}>{iq.nome}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Número do Contrato</label>
                <input type="text" value={form.numero_contrato}
                  onChange={e => setForm({...form, numero_contrato:e.target.value})}
                  placeholder={`Automático: ${gerarNumeroContrato(totalContratos)}`} />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📅 Vigência</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label>Data de Início *</label>
                <input type="date" value={form.data_inicio} onChange={e => trocarDataInicio(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Data de Fim</label>
                <input type="date" value={form.data_fim} onChange={e => setForm({...form, data_fim:e.target.value})} />
              </div>
              <div className="form-group">
                <label>Dia do Vencimento</label>
                <input type="number" min="1" max="31" value={form.dia_vencimento}
                  onChange={e => setForm({...form, dia_vencimento:e.target.value})} placeholder="10" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>💰 Valores</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Valor do Aluguel (R$)</label>
                <input type="number" step="0.01" value={form.valor_aluguel}
                  onChange={e => setForm({...form, valor_aluguel:e.target.value})} placeholder="2500.00" />
              </div>
              <div className="form-group">
                <label>Condomínio (R$)</label>
                <input type="number" step="0.01" value={form.valor_condominio}
                  onChange={e => setForm({...form, valor_condominio:e.target.value})} placeholder="0.00" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>IPTU (R$)</label>
                <input type="number" step="0.01" value={form.valor_iptu}
                  onChange={e => setForm({...form, valor_iptu:e.target.value})} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label>Comissão da Imobiliária (%)</label>
                <input type="number" step="0.01" value={form.percentual_comissao}
                  onChange={e => setForm({...form, percentual_comissao:e.target.value})} placeholder="10" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📋 Condições</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Índice de Reajuste</label>
                <select value={form.indice_reajuste} onChange={e => setForm({...form, indice_reajuste:e.target.value})}>
                  {LOC_INDICES_REAJUSTE.map(ix => <option key={ix} value={ix}>{ix}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Multa por Atraso (%)</label>
                <input type="number" step="0.01" value={form.percentual_multa}
                  onChange={e => setForm({...form, percentual_multa:e.target.value})} placeholder="10" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Juros por Dia de Atraso (%)</label>
                <input type="number" step="0.001" value={form.percentual_juros_dia}
                  onChange={e => setForm({...form, percentual_juros_dia:e.target.value})} placeholder="0.033" />
              </div>
              <div className="form-group">
                <label>Dia Útil do Repasse</label>
                <input type="number" min="1" max="31" value={form.dia_util_repasse}
                  onChange={e => setForm({...form, dia_util_repasse:e.target.value})} placeholder="5" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>🔖 Status</h4>
            <div className="form-group">
              <label>Situação do Contrato</label>
              <select value={form.status} onChange={e => setForm({...form, status:e.target.value})}>
                {LOC_STATUS_CONTRATO.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Observações</h4>
            <div className="form-group">
              <textarea value={form.observacoes} onChange={e => setForm({...form, observacoes:e.target.value})}
                placeholder="Anotações sobre o contrato..." rows="3"></textarea>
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
export function Contratos() {
  const [lista, setLista] = useState([])
  const [imoveis, setImoveis] = useState([])
  const [inquilinos, setInquilinos] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('loc_contratos')
      .select('*').order('created_at', { ascending: false })
    setLista(data || [])

    // Imóveis: alimentam o select, o auto-preenchimento de valores e o endereço na tabela
    const { data: ims } = await supabaseClient.from('loc_imoveis')
      .select('id, codigo, rua, numero, bairro, status, valor_aluguel, valor_condominio, valor_iptu, percentual_comissao')
      .order('codigo')
    setImoveis(ims || [])

    const { data: iqs } = await supabaseClient.from('loc_inquilinos')
      .select('id, nome').order('nome')
    setInquilinos(iqs || [])

    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const acharImovel = (id) => imoveis.find(i => i.id === id)
  const nomeInquilino = (id) => inquilinos.find(i => i.id === id)?.nome || '—'

  const abrirNovo = () => {
    if (imoveis.length === 0) {
      showToast('Cadastre um imóvel antes de criar contratos', 'error')
      return
    }
    if (inquilinos.length === 0) {
      showToast('Cadastre um inquilino antes de criar contratos', 'error')
      return
    }
    setModal({})
  }

  const excluir = async (c) => {
    if (!confirm(`Excluir o contrato ${c.numero_contrato || ''} de ${nomeInquilino(c.inquilino_id)}?`)) return
    const { error } = await supabaseClient.from('loc_contratos').delete().eq('id', c.id)
    if (error) { showToast('Erro ao excluir: ' + error.message, 'error'); return }
    showToast('Contrato excluído', 'success')
    carregar()
  }

  return (
    <>
      <div className="loc-subheader" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:20}}>
        <div style={{color:'var(--cinza)', fontSize:13}}>
          {lista.length} contrato(s) · {lista.filter(c => c.status === 'Ativo').length} ativo(s)
        </div>
        <button className="btn btn-primary" onClick={abrirNovo} style={{padding:'12px 20px', fontSize:12}}>+ Novo Contrato</button>
      </div>

      {loading ? <div className="loading">Carregando...</div> : (
        lista.length === 0 ? (
          <div className="empty-state">
            <h3>Nenhum contrato cadastrado</h3>
            <p>{imoveis.length === 0 || inquilinos.length === 0
              ? 'Cadastre um imóvel e um inquilino antes de criar o primeiro contrato.'
              : 'Cadastre o primeiro contrato de locação.'}</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Contrato</th><th>Imóvel</th><th>Inquilino</th><th>Aluguel</th><th>Vigência</th><th>Status</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map(c => {
                const st = acharStatus(LOC_STATUS_CONTRATO, c.status)
                const im = acharImovel(c.imovel_id)
                return (
                  <tr key={c.id}>
                    <td><strong>{c.numero_contrato || '—'}</strong></td>
                    <td><small>{im ? labelImovel(im) : '—'}</small></td>
                    <td><small>{nomeInquilino(c.inquilino_id)}</small></td>
                    <td>
                      <span style={{color:'var(--dourado)'}}>{fmtValor(c.valor_aluguel)}</span>
                      <br/><small style={{color:'var(--cinza)'}}>vence dia {c.dia_vencimento || 10}</small>
                    </td>
                    <td><small>{fmtVigencia(c.data_inicio, c.data_fim)}</small></td>
                    <td><span style={{color:st.cor, fontWeight:600, fontSize:12}}>● {st.label}</span></td>
                    <td>
                      <button className="btn-sm btn-edit" onClick={() => setModal(c)}>Editar</button>
                      <button className="btn-sm btn-delete" onClick={() => excluir(c)}>Excluir</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )
      )}

      {modal && (
        <ModalContrato
          item={modal}
          imoveis={imoveis}
          inquilinos={inquilinos}
          totalContratos={lista.length}
          onClose={() => setModal(null)}
          onSave={() => { carregar(); setModal(null) }}
        />
      )}
    </>
  )
}
