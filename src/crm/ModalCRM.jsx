import { useState } from 'react'
import { supabaseClient } from '../supabaseClient.js'
import { showToast } from '../toast.jsx'
import { CRM_ETAPAS, CRM_ORIGENS, CRM_PERFIS, CRM_TEMPERATURAS, CRM_PAGAMENTOS, CRM_MOTIVOS_PERDA, hoje } from './constants.js'

export function ModalCRM({ contato, onClose, onSave }) {
  const [form, setForm] = useState({
    nome: contato.nome || '',
    telefone: contato.telefone || '',
    email: contato.email || '',
    origem: contato.origem || 'Site',
    etapa: contato.etapa || 'Novo',
    corretor: contato.corretor || '',
    imovel_interesse: contato.imovel_interesse || '',
    valor_estimado: contato.valor_estimado || 0,
    observacoes: contato.observacoes || '',
    data_contato: contato.data_contato || hoje(),
    prazo_retorno: contato.prazo_retorno || '',
    previsao_compra: contato.previsao_compra || '',
    perfil: contato.perfil || '',
    temperatura: contato.temperatura || 'Morno',
    forma_pagamento: contato.forma_pagamento || 'Não definido',
    motivo_perda: contato.motivo_perda || '',
  })

  const salvar = async () => {
    if (!form.nome) { showToast('Preencha o nome', 'error'); return }
    if (form.etapa === 'Perdido' && !form.motivo_perda) {
      showToast('Informe o motivo da perda', 'error'); return
    }
    const dados = {
      ...form,
      valor_estimado: parseFloat(form.valor_estimado) || 0,
      prazo_retorno: form.prazo_retorno || null,
      previsao_compra: form.previsao_compra || null,
      data_contato: form.data_contato || null,
      ultimo_contato: hoje(),
      atualizado_em: new Date().toISOString(),
    }
    try {
      if (contato.id) {
        const { error } = await supabaseClient.from('crm_contatos').update(dados).eq('id', contato.id)
        if (error) throw error
        showToast('Contato atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('crm_contatos').insert([dados])
        if (error) throw error
        showToast('Contato cadastrado!', 'success')
      }
      onSave()
    } catch (err) { showToast('Erro: ' + err.message, 'error') }
  }

  const ehPerdido = form.etapa === 'Perdido'

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{contato.id ? 'Editar' : 'Novo'} Contato</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">

          <div className="modal-section">
            <h4>👤 Dados do Contato</h4>
            <div className="form-group">
              <label>Nome</label>
              <input type="text" value={form.nome} onChange={e => setForm({...form, nome:e.target.value})} placeholder="Nome completo" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Telefone / WhatsApp</label>
                <input type="text" value={form.telefone} onChange={e => setForm({...form, telefone:e.target.value})} placeholder="65999990000" />
              </div>
              <div className="form-group">
                <label>E-mail</label>
                <input type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="email@exemplo.com" />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>🎯 Funil & Qualificação</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Etapa do Funil</label>
                <select value={form.etapa} onChange={e => setForm({...form, etapa:e.target.value})}>
                  {CRM_ETAPAS.map(et => <option key={et.id} value={et.id}>{et.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Temperatura</label>
                <select value={form.temperatura} onChange={e => setForm({...form, temperatura:e.target.value})}>
                  {CRM_TEMPERATURAS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>
            </div>
            {ehPerdido && (
              <div className="form-group">
                <label style={{color:'var(--vermelho)'}}>Motivo da Perda *</label>
                <select value={form.motivo_perda} onChange={e => setForm({...form, motivo_perda:e.target.value})}>
                  <option value="">Selecione o motivo...</option>
                  {CRM_MOTIVOS_PERDA.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            )}
            <div className="form-row">
              <div className="form-group">
                <label>Perfil do Cliente</label>
                <select value={form.perfil} onChange={e => setForm({...form, perfil:e.target.value})}>
                  <option value="">Não definido</option>
                  {CRM_PERFIS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Origem</label>
                <select value={form.origem} onChange={e => setForm({...form, origem:e.target.value})}>
                  {CRM_ORIGENS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Corretor Responsável</label>
              <input type="text" value={form.corretor} onChange={e => setForm({...form, corretor:e.target.value})} placeholder="Nome do corretor" />
            </div>
          </div>

          <div className="modal-section">
            <h4>📅 Datas & Acompanhamento</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label>Data do Contato</label>
                <input type="date" value={form.data_contato} onChange={e => setForm({...form, data_contato:e.target.value})} />
              </div>
              <div className="form-group">
                <label>Prazo p/ Retornar</label>
                <input type="date" value={form.prazo_retorno} onChange={e => setForm({...form, prazo_retorno:e.target.value})} />
              </div>
              <div className="form-group">
                <label>Previsão de Compra</label>
                <input type="date" value={form.previsao_compra} onChange={e => setForm({...form, previsao_compra:e.target.value})} />
              </div>
            </div>
            {contato.ultimo_contato && (
              <p style={{fontSize:12, color:'var(--cinza)', marginTop:5}}>
                Último contato registrado: {contato.ultimo_contato.split('-').reverse().join('/')}
              </p>
            )}
          </div>

          <div className="modal-section">
            <h4>🏠 Interesse & Pagamento</h4>
            <div className="form-group">
              <label>Imóvel de Interesse</label>
              <input type="text" value={form.imovel_interesse} onChange={e => setForm({...form, imovel_interesse:e.target.value})} placeholder="Ex: Casa 3 quartos no Jardim Cuiabá" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Valor Estimado (R$)</label>
                <input type="number" value={form.valor_estimado} onChange={e => setForm({...form, valor_estimado:e.target.value})} placeholder="450000" />
              </div>
              <div className="form-group">
                <label>Forma de Pagamento</label>
                <select value={form.forma_pagamento} onChange={e => setForm({...form, forma_pagamento:e.target.value})}>
                  {CRM_PAGAMENTOS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Observações</h4>
            <div className="form-group">
              <textarea value={form.observacoes} onChange={e => setForm({...form, observacoes:e.target.value})} placeholder="Anotações sobre o contato..." rows="4"></textarea>
            </div>
          </div>

        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={salvar}>{contato.id ? 'Atualizar' : 'Cadastrar'}</button>
        </div>
      </div>
    </div>
  )
}