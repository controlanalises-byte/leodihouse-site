// ============ MÓDULO DE LOCAÇÃO — constantes e helpers ============

// Tipos de imóvel disponíveis para locação
export const LOC_TIPOS_IMOVEL = [
  'Casa', 'Apartamento', 'Sobrado', 'Kitnet', 'Sala Comercial', 'Galpão', 'Terreno',
]

// Status do imóvel (com cor para exibição na tabela)
export const LOC_STATUS_IMOVEL = [
  { id: 'Disponível', label: 'Disponível', cor: '#27ae60' },
  { id: 'Alugado',    label: 'Alugado',    cor: '#3498db' },
  { id: 'Inativo',    label: 'Inativo',    cor: '#95a5a6' },
]

// Status do contrato (com cor)
export const LOC_STATUS_CONTRATO = [
  { id: 'Ativo',     label: 'Ativo',     cor: '#27ae60' },
  { id: 'Encerrado', label: 'Encerrado', cor: '#95a5a6' },
  { id: 'Suspenso',  label: 'Suspenso',  cor: '#e67e22' },
]

// Índices de reajuste anual do aluguel
export const LOC_INDICES_REAJUSTE = ['IGP-M', 'IPCA', 'INPC', 'Sem reajuste']

// Estado civil do inquilino
export const LOC_ESTADOS_CIVIS = [
  'Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)', 'União Estável',
]

// Tipo de conta bancária do proprietário (para o repasse)
export const LOC_TIPOS_CONTA = ['Corrente', 'Poupança']

// Busca o objeto de status (imóvel ou contrato) por id; devolve o primeiro se não achar
export const acharStatus = (lista, id) => lista.find(s => s.id === id) || lista[0]

// ---------- Formatação ----------

// Valor em reais com centavos: 2500 -> "R$ 2.500,00" | vazio/zero -> "—"
export const fmtValor = (v) => {
  const n = Number(v)
  if (!n) return '—'
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

// Data ISO (yyyy-mm-dd ou timestamp) para dd/mm/yyyy
export const fmtData = (d) => {
  if (!d) return '—'
  const [a, m, dia] = d.slice(0, 10).split('-')
  return `${dia}/${m}/${a}`
}

// Vigência do contrato: "01/02/2026 a 31/01/2027"
export const fmtVigencia = (inicio, fim) => {
  if (!inicio && !fim) return '—'
  return `${fmtData(inicio)} a ${fmtData(fim)}`
}

// Data de hoje em yyyy-mm-dd (para inputs type="date")
export const hoje = () => new Date().toISOString().slice(0, 10)

// ---------- Helpers de imóvel ----------

// Endereço resumido: "Rua das Flores, 123 - Centro"
export const enderecoResumo = (imovel) => {
  if (!imovel) return '—'
  const rua = [imovel.rua, imovel.numero].filter(Boolean).join(', ')
  const partes = [rua, imovel.bairro].filter(Boolean)
  return partes.length ? partes.join(' - ') : '—'
}

// Rótulo do imóvel para selects e tabelas: "[A-102] Rua das Flores, 123 - Centro"
export const labelImovel = (imovel) => {
  if (!imovel) return '—'
  const end = enderecoResumo(imovel)
  return imovel.codigo ? `[${imovel.codigo}] ${end}` : end
}

// ---------- Contrato ----------

// Número sequencial automático: LOC-2026-0001 (baseado na contagem atual)
export const gerarNumeroContrato = (total = 0) => {
  const ano = new Date().getFullYear()
  return `LOC-${ano}-${String(total + 1).padStart(4, '0')}`
}
