import { useEffect } from 'react'

// ============== POLÍTICA DE PRIVACIDADE (rota pública /privacidade) ==============
const EMAIL_CONTATO = 'contato@ldnegociosimobiliarios.com'
const TELEFONE_CONTATO = '(65) 99981-4370'
const ULTIMA_ATUALIZACAO = '19/11/2026'

export function Privacidade({ Logo }) {
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = 'Política de Privacidade | Léo di House'
  }, [])

  return (
    <>
      <header>
        <nav>
          <a href="/" className="logo" style={{textDecoration:'none', display:'flex', alignItems:'center'}}>
            <Logo />
          </a>
          <ul className="nav-links">
            <li><a href="/">Voltar ao Site</a></li>
          </ul>
        </nav>
      </header>

      <div className="detalhes-page privacidade-page">
        <span className="section-tag">LGPD · Lei 13.709/2018</span>
        <h1 className="privacidade-titulo">Política de <span>Privacidade</span></h1>
        <p className="privacidade-atualizacao">Última atualização: {ULTIMA_ATUALIZACAO}</p>

        <div className="info-bloco">
          <p>
            Esta Política explica como coletamos, usamos, compartilhamos e protegemos os seus dados pessoais
            quando você navega neste site, preenche nossos formulários ou responde aos nossos anúncios no
            Facebook e no Instagram, em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018).
          </p>
        </div>

        <div className="info-bloco">
          <h3>1. Quem é o controlador dos dados</h3>
          <p>
            <strong>LD Empreendimentos e Gestão Imobiliários Ltda</strong> (nome fantasia <strong>LD Negócios Imobiliários</strong>)<br />
            CNPJ: 36.548.914/0001-39 · CRECI: 11.111-J<br />
            Endereço: Rua B, 145, Sala 02, Cidade Alta, Cuiabá-MT, CEP 78030-735<br />
            E-mail: <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a><br />
            Telefone: {TELEFONE_CONTATO}
          </p>
        </div>

        <div className="info-bloco">
          <h3>2. Quais dados coletamos</h3>
          <ul>
            <li>Nome;</li>
            <li>Telefone;</li>
            <li>E-mail, quando informado;</li>
            <li>Respostas de qualificação: faixa de renda, tempo de carteira assinada, se já possui imóvel e prazo pretendido para a compra.</li>
          </ul>
          <p>
            Esses dados são recebidos pelos formulários deste site e pelos formulários de anúncios do
            Facebook e do Instagram (Meta Platforms), preenchidos voluntariamente por você.
          </p>
        </div>

        <div className="info-bloco">
          <h3>3. Para que usamos os seus dados</h3>
          <ul>
            <li>Entrar em contato com você para apresentar imóveis do seu interesse;</li>
            <li>Realizar a simulação de financiamento, incluindo programas como o Minha Casa Minha Vida e o uso do FGTS;</li>
            <li>Elaborar e enviar a proposta de compra.</li>
          </ul>
        </div>

        <div className="info-bloco">
          <h3>4. Base legal</h3>
          <p>
            Tratamos os seus dados com base no seu <strong>consentimento</strong> (art. 7º, I, da LGPD) e na execução de
            <strong> procedimentos preliminares relacionados a contrato</strong> do qual você seja parte, a seu pedido (art. 7º, V, da LGPD).
          </p>
        </div>

        <div className="info-bloco">
          <h3>5. Com quem compartilhamos</h3>
          <p>Seus dados podem ser compartilhados apenas com:</p>
          <ul>
            <li>A incorporadora ou construtora do empreendimento de seu interesse;</li>
            <li>Instituições financeiras, para a simulação de crédito, quando você solicitar.</li>
          </ul>
          <p><strong>Nunca vendemos os seus dados pessoais.</strong></p>
        </div>

        <div className="info-bloco">
          <h3>6. Armazenamento e segurança</h3>
          <p>
            Os dados ficam armazenados em sistema próprio de gestão de clientes (CRM), com acesso restrito à
            nossa equipe. Eles são mantidos pelo tempo necessário ao seu atendimento ou pelo prazo exigido por lei,
            e depois são eliminados.
          </p>
        </div>

        <div className="info-bloco">
          <h3>7. Seus direitos</h3>
          <p>Conforme o art. 18 da LGPD, você pode, a qualquer momento:</p>
          <ul>
            <li>Confirmar a existência de tratamento e acessar os seus dados;</li>
            <li>Corrigir dados incompletos, inexatos ou desatualizados;</li>
            <li>Solicitar a exclusão dos seus dados;</li>
            <li>Solicitar a portabilidade dos dados a outro fornecedor;</li>
            <li>Revogar o consentimento.</li>
          </ul>
          <p>
            Para exercer qualquer desses direitos, envie um e-mail para{' '}
            <a href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a>.
          </p>
        </div>

        <div className="info-bloco">
          <h3>8. Cookies e Pixel da Meta</h3>
          <p>
            Este site utiliza cookies e o Pixel da Meta (Facebook/Instagram) para medir o desempenho dos nossos
            anúncios. Essas ferramentas registram informações de navegação, como páginas visitadas e ações
            realizadas no site. Você pode bloquear ou apagar cookies nas configurações do seu navegador.
          </p>
        </div>

        <div className="info-bloco">
          <h3>9. Alterações desta Política</h3>
          <p>
            Esta Política pode ser atualizada periodicamente. A data da versão vigente está indicada no topo desta página.
          </p>
        </div>
      </div>

      <RodapeLegal />
    </>
  )
}

// Rodapé simples com o link da Política, para páginas que não têm o rodapé completo
export function RodapeLegal() {
  return (
    <footer style={{paddingTop:30}}>
      <div className="footer-bottom" style={{borderTop:'none', paddingTop:0}}>
        © 2026 Léo di House Negócios Imobiliários. Todos os direitos reservados.
        {' · '}<a href="/privacidade" className="footer-privacidade">Política de Privacidade</a>
      </div>
    </footer>
  )
}
