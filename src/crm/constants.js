// Etapas do funil de vendas (com cores) — funil orientado a fechamento
export const CRM_ETAPAS = [
  { id: 'Novo',            label: 'Novo',              cor: '#3498db' },
  { id: 'Em Atendimento',  label: 'Em Atendimento',    cor: '#9b59b6' },
  { id: 'Visita',          label: 'Visita',            cor: '#e67e22' },
  { id: 'Proposta',        label: 'Proposta/Negociação', cor: '#f1c40f' },
  { id: 'Contrato',        label: 'Contrato',          cor: '#16a085' },
  { id: 'Fechado',         label: 'Fechado',           cor: '#27ae60' },
  { id: 'Perdido',         label: 'Perdido',           cor: '#e74c3c' },
]

// Mapeamento de etapas antigas -> novas (retrocompatibilidade de contatos já cadastrados)
const MAPA_ETAPAS_ANTIGAS = {
  'Em Contato': 'Em Atendimento',
}

// Retorna a etapa canônica (converte nomes antigos e cai em 'Novo' se desconhecida)
export const normalizarEtapa = (etapa) => {
  if (!etapa) return 'Novo'
  if (MAPA_ETAPAS_ANTIGAS[etapa]) return MAPA_ETAPAS_ANTIGAS[etapa]
  const existe = CRM_ETAPAS.some(e => e.id === etapa)
  return existe ? etapa : 'Novo'
}

export const CRM_ORIGENS = ['Site', 'Instagram', 'Indicacao', 'WhatsApp', 'ZAP', 'Viva Real', 'OLX', 'Outro']

// Helper de formatação de valor em reais
export const fmtValor = (v) => v ? `R$ ${Number(v).toLocaleString('pt-BR')}` : '—'

// Perfil do cliente
export const CRM_PERFIS = ['Primeira Compra', 'Investidor', 'Troca de Imóvel', 'Locação']

// Temperatura do lead (com ícone e cor)
export const CRM_TEMPERATURAS = [
  { id: 'Quente', label: '🔥 Quente', cor: '#e74c3c' },
  { id: 'Morno',  label: '🌤 Morno',  cor: '#f39c12' },
  { id: 'Frio',   label: '❄️ Frio',   cor: '#3498db' },
]

// Formas de pagamento
export const CRM_PAGAMENTOS = ['À Vista', 'Financiamento', 'FGTS', 'Consórcio', 'Não definido']

// Motivos de perda mais comuns
export const CRM_MOTIVOS_PERDA = [
  'Preço acima do orçamento',
  'Financiamento negado',
  'Desistiu da compra',
  'Comprou com concorrente',
  'Sem retorno / sumiu',
  'Imóvel não atendia',
  'Outro',
]

// Helpers de data
export const hoje = () => new Date().toISOString().slice(0, 10)

// Retorna status do prazo de retorno: 'atrasado' | 'hoje' | 'ok' | null
export const statusPrazo = (prazo) => {
  if (!prazo) return null
  const hojeStr = hoje()
  if (prazo < hojeStr) return 'atrasado'
  if (prazo === hojeStr) return 'hoje'
  return 'ok'
}

// Formata data ISO (yyyy-mm-dd) para dd/mm/yyyy
export const fmtData = (d) => {
  if (!d) return '—'
  const [a, m, dia] = d.split('-')
  return `${dia}/${m}/${a}`
}