import { useState } from 'react'
import { Contratos } from './Contratos.jsx'
import { ImoveisLocacao } from './ImoveisLocacao.jsx'
import { Proprietarios } from './Proprietarios.jsx'
import { Inquilinos } from './Inquilinos.jsx'

const LOC_ABAS = [
  { id: 'contratos',     label: 'CONTRATOS' },
  { id: 'imoveis',       label: 'IMÓVEIS' },
  { id: 'proprietarios', label: 'PROPRIETÁRIOS' },
  { id: 'inquilinos',    label: 'INQUILINOS' },
  { id: 'financeiro',    label: 'FINANCEIRO' },
]

const estiloAba = (ativa) => ({
  padding: '10px 18px',
  background: ativa ? 'var(--dourado)' : 'transparent',
  color: ativa ? 'var(--preto)' : 'var(--dourado)',
  border: 'none',
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 600,
  whiteSpace: 'nowrap',
})

// Placeholder da Fase 2 (financeiro: boletos, recebimentos, repasses e PDF)
function FinanceiroEmBreve() {
  return (
    <div className="empty-state">
      <h3>💰 Financeiro — Em breve</h3>
      <p>Boletos, recebimentos, repasses ao proprietário e relatórios entram na Fase 2.</p>
    </div>
  )
}

export function GerenciarLocacao() {
  const [aba, setAba] = useState('contratos')

  return (
    <>
      <div className="page-header loc-page-header">
        <h1>Gestão de <span>Aluguéis</span></h1>
      </div>

      {/* Sub-abas do módulo */}
      <div className="loc-tabs" style={{display:'flex', border:'1px solid var(--dourado)', marginBottom:25}}>
        {LOC_ABAS.map(a => (
          <button key={a.id} onClick={() => setAba(a.id)} style={estiloAba(aba === a.id)}>
            {a.label}
          </button>
        ))}
      </div>

      {aba === 'contratos'     && <Contratos />}
      {aba === 'imoveis'       && <ImoveisLocacao />}
      {aba === 'proprietarios' && <Proprietarios />}
      {aba === 'inquilinos'    && <Inquilinos />}
      {aba === 'financeiro'    && <FinanceiroEmBreve />}
    </>
  )
}
