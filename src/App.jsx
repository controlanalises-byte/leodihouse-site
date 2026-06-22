import { useState, useEffect, useRef } from 'react'
import { supabaseClient } from './supabaseClient.js'
import * as XLSX from 'xlsx'

// ============== PLATAFORMAS ==============
const PLATAFORMAS = [
  { key: 'link_zap', nome: 'ZAP', icon: '🏠', cor: '#FF6F00' },
  { key: 'link_vivareal', nome: 'Viva Real', icon: '🏘️', cor: '#00B0FF' },
  { key: 'link_olx', nome: 'OLX', icon: '🛒', cor: '#6E298D' },
  { key: 'link_instagram', nome: 'Instagram', icon: '📷', cor: '#E1306C' },
  { key: 'link_youtube', nome: 'YouTube', icon: '▶️', cor: '#FF0000' }
]

// ============== TOAST ==============
let toastFn = null
const showToast = (msg, type = 'info') => toastFn && toastFn(msg, type)

function Toast() {
  const [toast, setToast] = useState(null)
  useEffect(() => {
    toastFn = (msg, type) => {
      setToast({ msg, type })
      setTimeout(() => setToast(null), 3500)
    }
  }, [])
  if (!toast) return null
  return <div className={`toast ${toast.type}`}>{toast.msg}</div>
}

// ============== LOGO COMPONENT ==============
function Logo({ size = 'normal' }) {
  const [src, setSrc] = useState('/logo.jpeg')
  const [tries, setTries] = useState(0)
  const handleError = () => {
    if (tries === 0) { setSrc('/logo.png'); setTries(1) }
    else if (tries === 1) { setSrc('/logo.jpg'); setTries(2) }
    else { setTries(3) }
  }
  if (tries >= 3) {
    return (
      <div className="logo-fallback">
        <svg width="44" height="44" viewBox="0 0 100 100">
          <rect x="2" y="2" width="96" height="96" fill="#1a1a1a" stroke="#c9a961" strokeWidth="1"/>
          <path d="M 20 50 L 50 22 L 80 50 L 80 82 L 20 82 Z" fill="none" stroke="#c9a961" strokeWidth="4"/>
          <text x="34" y="70" fontFamily="Georgia" fontSize="32" fontWeight="bold" fill="#fff">L</text>
          <text x="50" y="70" fontFamily="Georgia" fontSize="32" fontWeight="bold" fill="#c9a961">D</text>
          <rect x="58" y="55" width="8" height="8" fill="#c9a961"/>
        </svg>
        <div className="logo-text">LÉO DI <span>HOUSE</span><small>NEGÓCIOS IMOBILIÁRIOS</small></div>
      </div>
    )
  }
  return <img src={src} alt="Léo di House" className="logo-img" style={{height: size === 'large' ? '60px' : '50px'}} onError={handleError} />
}

// ============== HELPERS ==============
function getFotoPrincipal(imovel) {
  if (imovel.fotos_urls && imovel.fotos_urls.length > 0) return imovel.fotos_urls[0]
  return imovel.foto_url || 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600'
}

function getTodasFotos(imovel) {
  if (imovel.fotos_urls && imovel.fotos_urls.length > 0) return imovel.fotos_urls
  if (imovel.foto_url) return [imovel.foto_url]
  return []
}

// ============== ROUTER ==============
export default function App() {
  const [route, setRoute] = useState(window.location.hash || '#home')
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabaseClient.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: listener } = supabaseClient.auth.onAuthStateChange((_e, s) => setSession(s))
    const handleHash = () => setRoute(window.location.hash || '#home')
    window.addEventListener('hashchange', handleHash)
    return () => {
      listener.subscription.unsubscribe()
      window.removeEventListener('hashchange', handleHash)
    }
  }, [])

  if (loading) return <div className="loading">Carregando...</div>

  const isDetalhes = route.startsWith('#imovel/')
  const imovelId = isDetalhes ? route.replace('#imovel/', '') : null

  return (
    <>
      <Toast />
      {route === '#admin' ? (
        session ? <AdminPanel /> : <LoginPage />
      ) : isDetalhes ? (
        <DetalhesImovel id={imovelId} />
      ) : (
        <PublicSite />
      )}
    </>
  )
}

// ============== SITE PÚBLICO ==============
function PublicSite() {
  const [imoveis, setImoveis] = useState([])
  const [textos, setTextos] = useState({})
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { carregarDados() }, [])

  const carregarDados = async () => {
    try {
      const { data: imv } = await supabaseClient
        .from('imoveis').select('*').eq('ativo', true)
        .order('destaque', { ascending: false })
        .order('created_at', { ascending: false })
      const { data: txt } = await supabaseClient.from('textos').select('*')
      const textosObj = {}
      ;(txt || []).forEach(t => textosObj[t.chave] = t.valor)
      setImoveis(imv || [])
      setTextos(textosObj)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const t = (chave, padrao) => textos[chave] || padrao
  const whatsapp = t('whatsapp', '5565999999999')

  const [formData, setFormData] = useState({nome:'', email:'', telefone:'', interesse:'Comprar imóvel', mensagem:''})

  const enviarMensagem = async () => {
    if (!formData.nome || !formData.email || !formData.mensagem) {
      showToast('Preencha nome, e-mail e mensagem', 'error')
      return
    }
    try {
      await supabaseClient.from('leads').insert([formData])
      const texto = encodeURIComponent(
        `Olá! Sou ${formData.nome}.\n\nE-mail: ${formData.email}\nTelefone: ${formData.telefone}\nInteresse: ${formData.interesse}\n\nMensagem: ${formData.mensagem}`
      )
      window.open(`https://wa.me/${whatsapp}?text=${texto}`, '_blank')
      setFormData({nome:'', email:'', telefone:'', interesse:'Comprar imóvel', mensagem:''})
      showToast('Mensagem enviada com sucesso!', 'success')
    } catch (e) { showToast('Erro ao enviar. Tente novamente.', 'error') }
  }

  return (
    <>
      <header>
        <nav>
          <a href="#home" className="logo" style={{textDecoration:'none', display:'flex', alignItems:'center'}}>
            <Logo />
          </a>
          <ul className={`nav-links ${menuOpen ? 'active' : ''}`}>
            <li><a onClick={() => {document.getElementById('inicio')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Início</a></li>
            <li><a onClick={() => {document.getElementById('sobre')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Sobre</a></li>
            <li><a onClick={() => {document.getElementById('imoveis')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Imóveis</a></li>
            <li><a onClick={() => {document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Serviços</a></li>
            <li><a onClick={() => {document.getElementById('parceria')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Reparix</a></li>
            <li><a onClick={() => {document.getElementById('contato')?.scrollIntoView({behavior:'smooth'}); setMenuOpen(false)}}>Contato</a></li>
          </ul>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </nav>
      </header>

      <section className="hero" id="inicio" style={{maxWidth:'100%', margin:0, padding:'0 5%'}}>
        <div className="hero-content">
          <div className="hero-tagline">{t('hero_tagline', 'Negócios Imobiliários')}</div>
          <h1 dangerouslySetInnerHTML={{__html: t('hero_titulo', 'O seu próximo <span>endereço</span><br>começa aqui')}} />
          <p>{t('hero_descricao', 'Compra, venda e locação de imóveis com excelência. Atendimento personalizado e os melhores imóveis selecionados para você.')}</p>
          <div className="hero-buttons">
            <a onClick={() => document.getElementById('imoveis')?.scrollIntoView({behavior:'smooth'})} className="btn btn-primary">Ver Imóveis</a>
            <a onClick={() => document.getElementById('contato')?.scrollIntoView({behavior:'smooth'})} className="btn btn-outline">Fale Conosco</a>
          </div>
        </div>
        <div className="partnership-badge">
          ✦ Em parceria com <strong>REPARIX</strong> &nbsp;|&nbsp; Manutenção e Serviços
        </div>
      </section>

      <section id="sobre">
        <div className="sobre">
          <div className="sobre-img">
            <div className="leonardo-label">
              <h4>{t('leonardo_nome', 'Leonardo')}</h4>
              <p>{t('leonardo_cargo', 'Léo di House — Corretor de Imóveis')}</p>
            </div>
          </div>
          <div className="sobre-content">
            <span className="section-tag">Quem é Léo di House</span>
            <h2 dangerouslySetInnerHTML={{__html: t('sobre_titulo', 'Leonardo, o corretor que <span>realiza sonhos</span>')}} />
            <p dangerouslySetInnerHTML={{__html: t('sobre_paragrafo1', 'Conhecido como <strong>Léo di House</strong>, Leonardo é um corretor de imóveis de confiança, com anos de experiência no mercado imobiliário de Cuiabá e região.')}} />
            <p dangerouslySetInnerHTML={{__html: t('sobre_paragrafo2', 'Mais do que vender imóveis, Léo acredita que cada negociação é uma história única — e seu compromisso é garantir transparência, segurança e atendimento humanizado do primeiro contato à entrega das chaves.')}} />
            <div className="diferenciais">
              <div className="diferencial">Anos de experiência no mercado</div>
              <div className="diferencial">Atendimento humanizado</div>
              <div className="diferencial">Centenas de sonhos realizados</div>
              <div className="diferencial">Suporte completo pós-venda</div>
            </div>
            <a onClick={() => document.getElementById('contato')?.scrollIntoView({behavior:'smooth'})} className="btn btn-primary" style={{marginTop:30, cursor:'pointer'}}>Falar com Léo</a>
          </div>
        </div>
      </section>

      <div className="imoveis-section" id="imoveis">
        <section style={{padding:'100px 5%'}}>
          <div className="section-header">
            <span className="section-tag">Portfólio</span>
            <h2 className="section-title">Imóveis em <span>destaque</span></h2>
          </div>
          {loading ? (
            <div className="loading">Carregando imóveis...</div>
          ) : imoveis.length === 0 ? (
            <div className="empty-state">
              <h3>Nenhum imóvel cadastrado ainda</h3>
              <p>Em breve novos imóveis estarão disponíveis.</p>
            </div>
          ) : (
            <div className="imoveis-grid">
              {imoveis.map(im => {
                const fotos = getTodasFotos(im)
                const fotoPrincipal = getFotoPrincipal(im)
                return (
                  <div key={im.id} className="imovel-card" onClick={() => window.location.hash = `#imovel/${im.id}`}>
                    <div className="imovel-img" style={{backgroundImage:`url(${fotoPrincipal})`}}>
                      <span className="imovel-tag">{im.status}</span>
                      {fotos.length > 1 && <span className="imovel-fotos-count">📷 {fotos.length} fotos</span>}
                    </div>
                    <div className="imovel-info">
                      <div className="imovel-tipo">{im.tipo}</div>
                      <h3>{im.titulo}</h3>
                      <div className="imovel-local">📍 {im.bairro && im.cidade ? `${im.bairro}, ${im.cidade}` : (im.localizacao || 'Localização sob consulta')}</div>
                      <div className="imovel-features">
                        {im.quartos > 0 && <div className="imovel-feature">🛏 {im.quartos} Qtos</div>}
                        {im.banheiros > 0 && <div className="imovel-feature">🚿 {im.banheiros} Banh.</div>}
                        {im.vagas_garagem > 0 && <div className="imovel-feature">🚗 {im.vagas_garagem} Vagas</div>}
                        {im.area_construida > 0 && <div className="imovel-feature">📐 {im.area_construida}m²</div>}
                      </div>
                      <div className="imovel-preco">
                        <span className="preco-valor">{im.preco}</span>
                        <button className="imovel-btn">Ver Detalhes →</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <section id="servicos">
        <div className="section-header">
          <span className="section-tag">Nossos Serviços</span>
          <h2 className="section-title">Soluções <span>completas</span> em imóveis</h2>
        </div>
        <div className="servicos-grid">
          <div className="servico"><div className="servico-icon">🏠</div><h3>Compra</h3><p>Encontre o imóvel ideal com consultoria especializada do início ao fim da negociação.</p></div>
          <div className="servico"><div className="servico-icon">💰</div><h3>Venda</h3><p>Vendemos seu imóvel com agilidade, valor justo e total segurança jurídica.</p></div>
          <div className="servico"><div className="servico-icon">🔑</div><h3>Locação</h3><p>Locações residenciais e comerciais com gestão completa e tranquilidade.</p></div>
          <div className="servico"><div className="servico-icon">📊</div><h3>Avaliação</h3><p>Avaliação técnica e precisa do valor real do seu imóvel no mercado.</p></div>
        </div>
      </section>

      <div className="parceria" id="parceria">
        <section style={{padding:'100px 5%'}}>
          <div className="parceria-container">
            <div>
              <div className="parceria-logos">
                <span className="brand-name">Léo di <span>House</span></span>
                <span className="brand-x">✦</span>
                <span className="reparix-name">REPARIX</span>
              </div>
              <span className="section-tag">Parceria Exclusiva</span>
              <h2>Seu novo lar com <span>manutenção</span> garantida</h2>
              <p className="parceria-desc">Comprou ou alugou um imóvel com a Léo di House? Você tem acesso facilitado aos serviços de manutenção e reparos da Reparix.</p>
              <div className="parceria-services">
                <div className="parceria-service">⚡ Elétrica</div>
                <div className="parceria-service">🚿 Hidráulica</div>
                <div className="parceria-service">🎨 Pintura</div>
                <div className="parceria-service">🔧 Reformas</div>
                <div className="parceria-service">🪚 Marcenaria</div>
                <div className="parceria-service">❄ Ar-condicionado</div>
              </div>
              <a href="https://www.reparix.com.br/" target="_blank" className="btn btn-primary">Conheça a Reparix</a>
            </div>
            <div className="parceria-img"></div>
          </div>
        </section>
      </div>

      <section id="contato">
        <div className="section-header">
          <span className="section-tag">Contato</span>
          <h2 className="section-title">Vamos <span>conversar</span></h2>
        </div>
        <div className="contato-grid">
          <div className="contato-info">
            <h3>Estamos prontos para <span>te atender</span></h3>
            <p>Entre em contato pelos canais abaixo ou envie sua mensagem.</p>
            <div className="contato-item">
              <div className="contato-icon">📞</div>
              <div>
                <h4>Telefone / WhatsApp</h4>
                <a href={`https://wa.me/${whatsapp}`} target="_blank">{t('telefone_exibicao', '(65) 99999-9999')}</a>
              </div>
            </div>
            <div className="contato-item">
              <div className="contato-icon">✉</div>
              <div>
                <h4>E-mail</h4>
                <a href={`mailto:${t('email', 'contato@leodihouse.com.br')}`}>{t('email', 'contato@leodihouse.com.br')}</a>
              </div>
            </div>
            <div className="contato-item">
              <div className="contato-icon">📍</div>
              <div>
                <h4>Endereço</h4>
                <p>{t('endereco', 'Cuiabá - MT, Brasil')}</p>
              </div>
            </div>
            <div className="contato-item">
              <div className="contato-icon">🕐</div>
              <div>
                <h4>Horário</h4>
                <p dangerouslySetInnerHTML={{__html: t('horario', 'Seg a Sex: 8h às 18h<br>Sáb: 8h às 12h')}} />
              </div>
            </div>
            <div className="redes-sociais">
              <a href="https://www.instagram.com/ldnegociosimobiliarios/" target="_blank" className="rede-social">📷</a>
              <a href={`https://wa.me/${whatsapp}`} target="_blank" className="rede-social">💬</a>
              <a href="https://www.reparix.com.br/" target="_blank" className="rede-social">🔧</a>
            </div>
          </div>
          <div className="contato-form">
            <div className="form-group"><label>Nome completo</label><input type="text" value={formData.nome} onChange={e => setFormData({...formData, nome:e.target.value})} placeholder="Seu nome" /></div>
            <div className="form-group"><label>E-mail</label><input type="email" value={formData.email} onChange={e => setFormData({...formData, email:e.target.value})} placeholder="seu@email.com" /></div>
            <div className="form-group"><label>Telefone</label><input type="tel" value={formData.telefone} onChange={e => setFormData({...formData, telefone:e.target.value})} placeholder="(00) 00000-0000" /></div>
            <div className="form-group">
              <label>Interesse</label>
              <select value={formData.interesse} onChange={e => setFormData({...formData, interesse:e.target.value})}>
                <option>Comprar imóvel</option>
                <option>Vender imóvel</option>
                <option>Alugar imóvel</option>
                <option>Serviços Reparix</option>
                <option>Avaliação</option>
                <option>Outros</option>
              </select>
            </div>
            <div className="form-group"><label>Mensagem</label><textarea value={formData.mensagem} onChange={e => setFormData({...formData, mensagem:e.target.value})} placeholder="Conte-nos como podemos ajudar..."></textarea></div>
            <button className="btn btn-primary" onClick={enviarMensagem} style={{width:'100%'}}>Enviar Mensagem</button>
          </div>
        </div>
      </section>

      <a href={`https://wa.me/${whatsapp}`} target="_blank" className="whatsapp-float">💬</a>
      <a href="#admin" className="admin-link">🔐 Painel Admin</a>

      <footer>
        <div className="footer-content">
          <div className="footer-col">
            <div style={{marginBottom:20}}><Logo size="large" /></div>
            <p>Leonardo, o Léo di House, é corretor de confiança com anos de experiência transformando sonhos em endereço.</p>
          </div>
          <div className="footer-col">
            <h4>Navegação</h4>
            <a onClick={() => document.getElementById('inicio')?.scrollIntoView({behavior:'smooth'})}>Início</a>
            <a onClick={() => document.getElementById('sobre')?.scrollIntoView({behavior:'smooth'})}>Sobre</a>
            <a onClick={() => document.getElementById('imoveis')?.scrollIntoView({behavior:'smooth'})}>Imóveis</a>
            <a onClick={() => document.getElementById('servicos')?.scrollIntoView({behavior:'smooth'})}>Serviços</a>
          </div>
          <div className="footer-col">
            <h4>Parceria</h4>
            <a href="https://www.reparix.com.br/" target="_blank">Site Reparix</a>
            <a onClick={() => document.getElementById('parceria')?.scrollIntoView({behavior:'smooth'})}>Como Funciona</a>
          </div>
          <div className="footer-col">
            <h4>Contato</h4>
            <a href={`https://wa.me/${whatsapp}`} target="_blank">{t('telefone_exibicao', '(65) 99999-9999')}</a>
            <a href={`mailto:${t('email', 'contato@leodihouse.com.br')}`}>{t('email', 'contato@leodihouse.com.br')}</a>
            <a href="https://www.instagram.com/ldnegociosimobiliarios/" target="_blank">@ldnegociosimobiliarios</a>
          </div>
        </div>
        <div className="footer-bottom">© 2026 Léo di House Negócios Imobiliários. Todos os direitos reservados.</div>
      </footer>
    </>
  )
}

// ============== DETALHES DO IMÓVEL ==============
function DetalhesImovel({ id }) {
  const [imovel, setImovel] = useState(null)
  const [textos, setTextos] = useState({})
  const [loading, setLoading] = useState(true)
  const [fotoAtual, setFotoAtual] = useState(0)

  useEffect(() => {
    const carregar = async () => {
      const { data: im } = await supabaseClient.from('imoveis').select('*').eq('id', id).single()
      const { data: txt } = await supabaseClient.from('textos').select('*')
      const tObj = {}
      ;(txt || []).forEach(t => tObj[t.chave] = t.valor)
      setImovel(im)
      setTextos(tObj)
      setLoading(false)
    }
    carregar()
    window.scrollTo(0, 0)
  }, [id])

  const t = (chave, padrao) => textos[chave] || padrao
  const whatsapp = t('whatsapp', '5565999999999')

  if (loading) return <div className="loading" style={{minHeight:'100vh'}}>Carregando...</div>
  if (!imovel) return (
    <div className="empty-state" style={{minHeight:'100vh', paddingTop:200}}>
      <h3>Imóvel não encontrado</h3>
      <button className="btn btn-primary" onClick={() => window.location.hash = '#home'} style={{marginTop:20}}>← Voltar ao site</button>
    </div>
  )

  const fotos = getTodasFotos(imovel)
  const fotoPrincipalUrl = fotos[fotoAtual] || fotos[0]

  const contatoImovel = () => {
    const msg = encodeURIComponent(`Olá! Tenho interesse no imóvel "${imovel.titulo}" (${imovel.preco}). Pode me passar mais informações e o endereço completo?`)
    window.open(`https://wa.me/${whatsapp}?text=${msg}`, '_blank')
  }

  const proximaFoto = () => setFotoAtual((fotoAtual + 1) % fotos.length)
  const fotoAnterior = () => setFotoAtual((fotoAtual - 1 + fotos.length) % fotos.length)

  const plataformasAtivas = PLATAFORMAS.filter(p => imovel[p.key])

  return (
    <>
      <header>
        <nav>
          <a href="#home" className="logo" style={{textDecoration:'none', display:'flex', alignItems:'center'}}>
            <Logo />
          </a>
          <ul className="nav-links">
            <li><a href="#home">Voltar ao Site</a></li>
            <li><a href={`https://wa.me/${whatsapp}`} target="_blank">WhatsApp</a></li>
          </ul>
        </nav>
      </header>

      <div className="detalhes-page">
        <button className="voltar-btn" onClick={() => window.history.back()}>← Voltar aos Imóveis</button>

        <div className="detalhes-grid">
          <div className="carrossel">
            <div className="carrossel-main">
              {fotos.length > 0 ? (
                <>
                  <img src={fotoPrincipalUrl} alt={imovel.titulo} className="carrossel-img" />
                  {fotos.length > 1 && (
                    <>
                      <button className="carrossel-btn prev" onClick={fotoAnterior}>‹</button>
                      <button className="carrossel-btn next" onClick={proximaFoto}>›</button>
                      <div className="carrossel-counter">{fotoAtual + 1} / {fotos.length}</div>
                    </>
                  )}
                </>
              ) : (
                <div style={{color:'var(--cinza)'}}>Sem fotos disponíveis</div>
              )}
            </div>
            {fotos.length > 1 && (
              <div className="carrossel-thumbs">
                {fotos.map((url, i) => (
                  <div key={i} className={`carrossel-thumb ${i === fotoAtual ? 'ativo' : ''}`} style={{backgroundImage:`url(${url})`}} onClick={() => setFotoAtual(i)}></div>
                ))}
              </div>
            )}
          </div>

          <div className="detalhes-sidebar">
            <span className="detalhes-tag">{imovel.status}</span>
            <div className="detalhes-tipo">{imovel.tipo}</div>
            <h1>{imovel.titulo}</h1>
            <div className="detalhes-local">📍 {imovel.bairro && imovel.cidade ? `${imovel.bairro}, ${imovel.cidade}${imovel.estado ? ' - ' + imovel.estado : ''}` : (imovel.localizacao || 'Localização sob consulta')}</div>
            <div className="detalhes-preco">{imovel.preco}</div>

            <div className="detalhes-specs">
              {imovel.quartos > 0 && <div className="spec-item"><div className="spec-label">🛏 Quartos</div><div className="spec-value">{imovel.quartos}</div></div>}
              {imovel.banheiros > 0 && <div className="spec-item"><div className="spec-label">🚿 Banheiros</div><div className="spec-value">{imovel.banheiros}</div></div>}
              {imovel.vagas_garagem > 0 && <div className="spec-item"><div className="spec-label">🚗 Vagas</div><div className="spec-value">{imovel.vagas_garagem}</div></div>}
              {imovel.area_construida > 0 && <div className="spec-item"><div className="spec-label">📐 Construída</div><div className="spec-value">{imovel.area_construida} m²</div></div>}
              {imovel.area_terreno > 0 && <div className="spec-item"><div className="spec-label">🌳 Terreno</div><div className="spec-value">{imovel.area_terreno} m²</div></div>}
            </div>

            <div className="detalhes-acoes">
              <button className="btn btn-primary" onClick={contatoImovel}>💬 Falar com Léo (WhatsApp)</button>
              <a href="#contato" onClick={() => {setTimeout(() => {window.location.hash = '#home'; setTimeout(() => document.getElementById('contato')?.scrollIntoView({behavior:'smooth'}), 100)}, 0)}} className="btn btn-outline">Enviar Mensagem</a>
            </div>

            {plataformasAtivas.length > 0 && (
              <div className="plataformas">
                <div className="plataformas-titulo">✦ Também disponível em</div>
                <div className="plataformas-grid">
                  {plataformasAtivas.map(p => (
                    <a key={p.key} href={imovel[p.key]} target="_blank" className="plataforma-btn">
                      <span className="plataforma-icon">{p.icon}</span>
                      <span>{p.nome}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="detalhes-info-extras">
            {imovel.descricao && (
              <div className="info-bloco">
                <h3>Sobre este Imóvel</h3>
                <p style={{whiteSpace:'pre-wrap'}}>{imovel.descricao}</p>
              </div>
            )}

            <div className="info-bloco">
              <h3>Localização</h3>
              {imovel.bairro && imovel.cidade ? (
                <>
                  <p><strong>Bairro:</strong> {imovel.bairro}</p>
                  <p><strong>Cidade:</strong> {imovel.cidade}{imovel.estado ? ' - ' + imovel.estado : ''}</p>
                  {imovel.cep && <p><strong>CEP da região:</strong> {imovel.cep}</p>}
                  <div className="endereco-bloqueado" style={{marginTop:20}}>
                    <p>🔒 O endereço completo (rua e número) será informado após contato com o corretor.</p>
                    <button className="btn btn-primary" onClick={contatoImovel}>Solicitar Endereço Completo</button>
                  </div>
                </>
              ) : (
                <p style={{color:'var(--cinza)'}}>Entre em contato para mais informações sobre a localização.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <a href={`https://wa.me/${whatsapp}`} target="_blank" className="whatsapp-float">💬</a>
    </>
  )
}

// ============== LOGIN ==============
function LoginPage() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    if (!email || !senha) { showToast('Preencha e-mail e senha', 'error'); return }
    setLoading(true)
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password: senha })
    setLoading(false)
    if (error) showToast('E-mail ou senha incorretos', 'error')
    else showToast('Login realizado!', 'success')
  }

  return (
    <div className="admin-body">
      <div className="login-container">
        <div className="login-box">
          <h2>Painel <span>Administrativo</span></h2>
          <div className="subtitle">LÉO DI HOUSE</div>
          <div className="form-group"><label>E-mail</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" onKeyPress={e => e.key === 'Enter' && handleLogin()} /></div>
          <div className="form-group"><label>Senha</label><input type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="••••••••" onKeyPress={e => e.key === 'Enter' && handleLogin()} /></div>
          <button className="btn btn-primary" onClick={handleLogin} disabled={loading} style={{width:'100%', marginTop:10}}>{loading ? 'Entrando...' : 'Entrar'}</button>
          <a href="#home" style={{display:'block', textAlign:'center', marginTop:20, color:'var(--cinza)', fontSize:13, textDecoration:'none'}}>← Voltar ao site</a>
        </div>
      </div>
    </div>
  )
}

// ============== PAINEL ADMIN ==============
function AdminPanel() {
  const [page, setPage] = useState('dashboard')

  const logout = async () => {
    await supabaseClient.auth.signOut()
    window.location.hash = '#home'
  }

  return (
    <div className="admin-body">
      <div className="admin-layout">
        <aside className="sidebar">
          <div className="sidebar-header">
            <h3>Léo di <span>House</span></h3>
            <small>PAINEL ADMIN</small>
          </div>
          <ul className="sidebar-menu">
            <li className={`sidebar-item ${page === 'dashboard' ? 'active' : ''}`} onClick={() => setPage('dashboard')}>📊 Dashboard</li>
            <li className={`sidebar-item ${page === 'imoveis' ? 'active' : ''}`} onClick={() => setPage('imoveis')}>🏠 Imóveis</li>
            <li className={`sidebar-item ${page === 'leads' ? 'active' : ''}`} onClick={() => setPage('leads')}>📋 Leads</li>
            <li className={`sidebar-item ${page === 'crm' ? 'active' : ''}`} onClick={() => setPage('crm')}>🎯 CRM</li>
            <li className={`sidebar-item ${page === 'textos' ? 'active' : ''}`} onClick={() => setPage('textos')}>✏️ Textos do Site</li>
            <li className={`sidebar-item ${page === 'contato' ? 'active' : ''}`} onClick={() => setPage('contato')}>📞 Contato</li>
          </ul>
          <button className="sidebar-logout" onClick={logout}>Sair</button>
        </aside>
        <main className="main-content">
          {page === 'dashboard' && <Dashboard onNav={setPage} />}
          {page === 'imoveis' && <GerenciarImoveis />}
          {page === 'leads' && <GerenciarLeads />}
          {page === 'crm' && <GerenciarCRM />}
          {page === 'textos' && <GerenciarTextos />}
          {page === 'contato' && <GerenciarContato />}
        </main>
      </div>
    </div>
  )
}

// ============== DASHBOARD ==============
function Dashboard({ onNav }) {
  const [stats, setStats] = useState({imoveis:0, leadsMes:0, destaques:0, leadsTotal:0})

  useEffect(() => {
    const carregar = async () => {
      const { count: c1 } = await supabaseClient.from('imoveis').select('*', {count:'exact', head:true}).eq('ativo', true)
      const { count: c2 } = await supabaseClient.from('imoveis').select('*', {count:'exact', head:true}).eq('destaque', true)
      const { count: c3 } = await supabaseClient.from('leads').select('*', {count:'exact', head:true})
      const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
      const { count: c4 } = await supabaseClient.from('leads').select('*', {count:'exact', head:true}).gte('created_at', inicioMes)
      setStats({imoveis:c1||0, destaques:c2||0, leadsTotal:c3||0, leadsMes:c4||0})
    }
    carregar()
  }, [])

  return (
    <>
      <div className="page-header"><h1>Dashboard <span>Geral</span></h1></div>
      <div className="stats-grid">
        <div className="stat-card"><div className="label">Imóveis Ativos</div><div className="value">{stats.imoveis}</div></div>
        <div className="stat-card"><div className="label">Em Destaque</div><div className="value">{stats.destaques}</div></div>
        <div className="stat-card"><div className="label">Leads este Mês</div><div className="value">{stats.leadsMes}</div></div>
        <div className="stat-card"><div className="label">Leads Totais</div><div className="value">{stats.leadsTotal}</div></div>
      </div>
      <div style={{marginTop:40}}>
        <h3 style={{fontFamily:'Georgia', fontWeight:300, marginBottom:20}}>Ações Rápidas</h3>
        <div style={{display:'flex', gap:15, flexWrap:'wrap'}}>
          <button className="btn btn-primary" onClick={() => onNav('imoveis')}>+ Novo Imóvel</button>
          <button className="btn btn-outline" onClick={() => onNav('leads')}>Ver Leads</button>
          <button className="btn btn-outline" onClick={() => onNav('textos')}>Editar Textos</button>
        </div>
      </div>
    </>
  )
}

// ============== GERENCIAR IMÓVEIS ==============
function GerenciarImoveis() {
  const [imoveis, setImoveis] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('imoveis').select('*').order('created_at', {ascending:false})
    setImoveis(data || [])
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const excluir = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este imóvel?')) return
    const { error } = await supabaseClient.from('imoveis').delete().eq('id', id)
    if (error) showToast('Erro ao excluir', 'error')
    else { showToast('Imóvel excluído', 'success'); carregar() }
  }

  return (
    <>
      <div className="page-header">
        <h1>Gerenciar <span>Imóveis</span></h1>
        <button className="btn btn-primary" onClick={() => setModal({})}>+ Novo Imóvel</button>
      </div>
      {loading ? <div className="loading">Carregando...</div> : imoveis.length === 0 ? (
        <div className="empty-state"><h3>Nenhum imóvel cadastrado</h3><p>Clique em "Novo Imóvel" para começar.</p></div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Foto</th><th>Título</th><th>Tipo</th><th>Fotos</th><th>Preço</th><th>Status</th><th>Destaque</th><th>Ações</th></tr></thead>
          <tbody>
            {imoveis.map(im => {
              const fotos = getTodasFotos(im)
              return (
                <tr key={im.id}>
                  <td><div className="table-img" style={{backgroundImage:`url(${getFotoPrincipal(im)})`}}></div></td>
                  <td><strong>{im.titulo}</strong><br/><small style={{color:'var(--cinza)'}}>{im.bairro || im.localizacao}</small></td>
                  <td>{im.tipo}</td>
                  <td>{fotos.length} 📷</td>
                  <td style={{color:'var(--dourado)'}}>{im.preco}</td>
                  <td>{im.status}</td>
                  <td>{im.destaque ? '⭐ Sim' : '—'}</td>
                  <td>
                    <button className="btn-sm btn-edit" onClick={() => setModal(im)}>Editar</button>
                    <button className="btn-sm btn-delete" onClick={() => excluir(im.id)}>Excluir</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {modal && <ModalImovel imovel={modal} onClose={() => setModal(null)} onSave={() => { carregar(); setModal(null) }} />}
    </>
  )
}

// ============== MODAL IMÓVEL ==============
function ModalImovel({ imovel, onClose, onSave }) {
  const [form, setForm] = useState({
    titulo: imovel.titulo || '',
    tipo: imovel.tipo || 'Casa',
    cep: imovel.cep || '',
    rua: imovel.rua || '',
    numero: imovel.numero || '',
    bairro: imovel.bairro || '',
    cidade: imovel.cidade || '',
    estado: imovel.estado || '',
    localizacao: imovel.localizacao || '',
    preco: imovel.preco || '',
    quartos: imovel.quartos || 0,
    banheiros: imovel.banheiros || 0,
    area_construida: imovel.area_construida || 0,
    area_terreno: imovel.area_terreno || 0,
    vagas_garagem: imovel.vagas_garagem || 0,
    area: imovel.area || 0,
    descricao: imovel.descricao || '',
    status: imovel.status || 'Venda',
    foto_url: imovel.foto_url || '',
    fotos_urls: imovel.fotos_urls || [],
    destaque: imovel.destaque || false,
    ativo: imovel.ativo !== undefined ? imovel.ativo : true,
    link_zap: imovel.link_zap || '',
    link_vivareal: imovel.link_vivareal || '',
    link_olx: imovel.link_olx || '',
    link_instagram: imovel.link_instagram || '',
    link_youtube: imovel.link_youtube || ''
  })
  const [uploading, setUploading] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)
  const fileRef = useRef()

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

  const uploadFotos = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    const totalFotos = form.fotos_urls.length + files.length
    if (totalFotos > 15) {
      showToast('Máximo 15 fotos por imóvel', 'error')
      return
    }
    setUploading(true)
    const novasUrls = [...form.fotos_urls]
    for (const file of files) {
      try {
        const ext = file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${ext}`
        const { error } = await supabaseClient.storage.from('imoveis').upload(fileName, file)
        if (error) throw error
        const { data } = supabaseClient.storage.from('imoveis').getPublicUrl(fileName)
        novasUrls.push(data.publicUrl)
      } catch (err) {
        showToast('Erro ao enviar foto: ' + err.message, 'error')
      }
    }
    setForm({...form, fotos_urls: novasUrls, foto_url: novasUrls[0] || form.foto_url})
    setUploading(false)
    showToast(`${files.length} foto(s) enviada(s)!`, 'success')
  }

  const removerFoto = (index) => {
    const novasUrls = form.fotos_urls.filter((_, i) => i !== index)
    setForm({...form, fotos_urls: novasUrls, foto_url: novasUrls[0] || ''})
  }

  const tornarPrincipal = (index) => {
    const novasUrls = [...form.fotos_urls]
    const [foto] = novasUrls.splice(index, 1)
    novasUrls.unshift(foto)
    setForm({...form, fotos_urls: novasUrls, foto_url: novasUrls[0]})
    showToast('Foto principal definida!', 'success')
  }

  const salvar = async () => {
    if (!form.titulo || !form.preco) {
      showToast('Preencha pelo menos título e preço', 'error')
      return
    }
    const localizacao = form.bairro && form.cidade
      ? `${form.bairro}, ${form.cidade}${form.estado ? ' - ' + form.estado : ''}`
      : form.localizacao
    const dataToSave = { ...form, localizacao, area: form.area_construida || form.area }
    try {
      if (imovel.id) {
        const { error } = await supabaseClient.from('imoveis').update(dataToSave).eq('id', imovel.id)
        if (error) throw error
        showToast('Imóvel atualizado!', 'success')
      } else {
        const { error } = await supabaseClient.from('imoveis').insert([dataToSave])
        if (error) throw error
        showToast('Imóvel cadastrado!', 'success')
      }
      onSave()
    } catch (err) {
      showToast('Erro: ' + err.message, 'error')
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{imovel.id ? 'Editar' : 'Novo'} Imóvel</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="modal-section">
            <h4>📷 Fotos do Imóvel (até 15)</h4>
            <input type="file" ref={fileRef} accept="image/*" multiple onChange={uploadFotos} style={{display:'none'}} />
            <div className="image-upload" onClick={() => fileRef.current?.click()}>
              {uploading ? '⏳ Enviando fotos...' : `📷 Clique para adicionar fotos (${form.fotos_urls.length}/15)`}
            </div>
            {form.fotos_urls.length > 0 && (
              <>
                <p style={{fontSize:12, color:'var(--cinza)', marginTop:15}}>⭐ A primeira foto é a principal. Clique na estrela para mudar.</p>
                <div className="fotos-grid">
                  {form.fotos_urls.map((url, i) => (
                    <div key={i} className={`foto-item ${i === 0 ? 'principal' : ''}`} style={{backgroundImage:`url(${url})`}}>
                      {i === 0 && <div className="foto-badge-principal">PRINCIPAL</div>}
                      <div className="foto-actions">
                        {i !== 0 && <button className="foto-btn foto-btn-star" onClick={() => tornarPrincipal(i)} title="Tornar principal">⭐</button>}
                        <button className="foto-btn foto-btn-remove" onClick={() => removerFoto(i)} title="Remover">×</button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="modal-section">
            <h4>🏠 Informações Básicas</h4>
            <div className="form-group">
              <label>Título</label>
              <input type="text" value={form.titulo} onChange={e => setForm({...form, titulo:e.target.value})} placeholder="Ex: Casa Moderna no Jardim Cuiabá" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Tipo</label>
                <select value={form.tipo} onChange={e => setForm({...form, tipo:e.target.value})}>
                  <option>Casa</option>
                  <option>Apartamento</option>
                  <option>Cobertura</option>
                  <option>Casa em Condomínio</option>
                  <option>Terreno</option>
                  <option>Sala Comercial</option>
                  <option>Sítio/Chácara</option>
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => setForm({...form, status:e.target.value})}>
                  <option>Venda</option>
                  <option>Locação</option>
                  <option>Vendido</option>
                  <option>Alugado</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Preço</label>
              <input type="text" value={form.preco} onChange={e => setForm({...form, preco:e.target.value})} placeholder="Ex: R$ 850.000 ou R$ 4.500/mês" />
            </div>
          </div>

          <div className="modal-section">
            <h4>📍 Endereço {buscandoCep && <span className="cep-loading">🔍 Buscando CEP...</span>}</h4>
            <div className="form-row">
              <div className="form-group">
                <label>CEP</label>
                <input type="text" value={form.cep} onChange={handleCepChange} placeholder="00000-000" maxLength="9" />
              </div>
              <div className="form-group">
                <label>Número</label>
                <input type="text" value={form.numero} onChange={e => setForm({...form, numero:e.target.value})} placeholder="Ex: 123" />
              </div>
            </div>
            <div className="form-group">
              <label>Rua / Logradouro</label>
              <input type="text" value={form.rua} onChange={e => setForm({...form, rua:e.target.value})} placeholder="Será preenchido automaticamente pelo CEP" />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label>Bairro</label>
                <input type="text" value={form.bairro} onChange={e => setForm({...form, bairro:e.target.value})} />
              </div>
              <div className="form-group">
                <label>Cidade</label>
                <input type="text" value={form.cidade} onChange={e => setForm({...form, cidade:e.target.value})} />
              </div>
              <div className="form-group">
                <label>UF</label>
                <input type="text" value={form.estado} onChange={e => setForm({...form, estado:e.target.value})} maxLength="2" />
              </div>
            </div>
            <p style={{fontSize:12, color:'var(--cinza)', marginTop:10}}>🔒 No site público aparece apenas Bairro e Cidade. O endereço completo só é mostrado após contato.</p>
          </div>

          <div className="modal-section">
            <h4>📐 Especificações</h4>
            <div className="form-row-3">
              <div className="form-group">
                <label>Quartos</label>
                <input type="number" value={form.quartos} onChange={e => setForm({...form, quartos:parseInt(e.target.value)||0})} />
              </div>
              <div className="form-group">
                <label>Banheiros</label>
                <input type="number" value={form.banheiros} onChange={e => setForm({...form, banheiros:parseInt(e.target.value)||0})} />
              </div>
              <div className="form-group">
                <label>Vagas Garagem</label>
                <input type="number" value={form.vagas_garagem} onChange={e => setForm({...form, vagas_garagem:parseInt(e.target.value)||0})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Área Construída (m²)</label>
                <input type="number" value={form.area_construida} onChange={e => setForm({...form, area_construida:parseInt(e.target.value)||0})} />
              </div>
              <div className="form-group">
                <label>Área Terreno (m²)</label>
                <input type="number" value={form.area_terreno} onChange={e => setForm({...form, area_terreno:parseInt(e.target.value)||0})} />
              </div>
            </div>
          </div>

          <div className="modal-section">
            <h4>📝 Descrição</h4>
            <div className="form-group">
              <textarea value={form.descricao} onChange={e => setForm({...form, descricao:e.target.value})} placeholder="Descreva o imóvel: acabamentos, características, diferenciais..." rows="5"></textarea>
            </div>
          </div>

          <div className="modal-section">
            <h4>🌐 Links em Plataformas (Opcional)</h4>
            <p style={{fontSize:12, color:'var(--cinza)', marginBottom:15}}>Cole os links onde este imóvel está anunciado. Aparecerão como botões no site.</p>
            {PLATAFORMAS.map(p => (
              <div className="form-group" key={p.key}>
                <label>{p.icon} {p.nome}</label>
                <input type="url" value={form[p.key]} onChange={e => setForm({...form, [p.key]:e.target.value})} placeholder={`https://...`} />
              </div>
            ))}
          </div>

          <div className="modal-section">
            <h4>⚙️ Configurações</h4>
            <div className="form-row">
              <div className="form-group">
                <label style={{display:'flex', alignItems:'center', gap:10, cursor:'pointer'}}>
                  <input type="checkbox" checked={form.destaque} onChange={e => setForm({...form, destaque:e.target.checked})} style={{width:'auto'}} />
                  ⭐ Destacar na home
                </label>
              </div>
              <div className="form-group">
                <label style={{display:'flex', alignItems:'center', gap:10, cursor:'pointer'}}>
                  <input type="checkbox" checked={form.ativo} onChange={e => setForm({...form, ativo:e.target.checked})} style={{width:'auto'}} />
                  Imóvel ativo (visível)
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={salvar}>{imovel.id ? 'Atualizar' : 'Cadastrar'}</button>
        </div>
      </div>
    </div>
  )
}

// ============== LEADS ==============
function GerenciarLeads() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)

  const carregar = async () => {
    setLoading(true)
    const { data } = await supabaseClient.from('leads').select('*').order('created_at', {ascending:false})
    setLeads(data || [])
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const excluir = async (id) => {
    if (!confirm('Excluir este lead?')) return
    await supabaseClient.from('leads').delete().eq('id', id)
    showToast('Lead excluído', 'success')
    carregar()
  }

  const exportarCSV = () => {
    if (leads.length === 0) { showToast('Nenhum lead para exportar', 'error'); return }
    const headers = ['Data', 'Nome', 'E-mail', 'Telefone', 'Interesse', 'Mensagem']
    const rows = leads.map(l => [
      new Date(l.created_at).toLocaleString('pt-BR'),
      l.nome, l.email, l.telefone || '', l.interesse, (l.mensagem || '').replace(/"/g, '""')
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8;'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `leads-${new Date().toISOString().slice(0,10)}.csv`; a.click()
  }

  return (
    <>
      <div className="page-header">
        <h1>Leads <span>Recebidos</span></h1>
        <button className="btn btn-primary" onClick={exportarCSV}>📥 Exportar CSV</button>
      </div>
      {loading ? <div className="loading">Carregando...</div> : leads.length === 0 ? (
        <div className="empty-state"><h3>Nenhum lead recebido ainda</h3></div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Data</th><th>Nome</th><th>Contato</th><th>Interesse</th><th>Mensagem</th><th>Ações</th></tr></thead>
          <tbody>
            {leads.map(l => (
              <tr key={l.id}>
                <td>{new Date(l.created_at).toLocaleDateString('pt-BR')}<br/><small style={{color:'var(--cinza)'}}>{new Date(l.created_at).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}</small></td>
                <td><strong>{l.nome}</strong></td>
                <td><small>{l.email}</small><br/><small style={{color:'var(--cinza)'}}>{l.telefone}</small></td>
                <td>{l.interesse}</td>
                <td><div style={{maxWidth:300, fontSize:13, color:'#ccc'}}>{l.mensagem}</div></td>
                <td>
                  {l.telefone && <a href={`https://wa.me/55${l.telefone.replace(/\D/g, '')}`} target="_blank" className="btn-sm btn-edit" style={{textDecoration:'none', display:'inline-block'}}>WhatsApp</a>}
                  <button className="btn-sm btn-delete" onClick={() => excluir(l.id)}>Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

// ============== TEXTOS ==============
function GerenciarTextos() {
  const [textos, setTextos] = useState({})
  const [loading, setLoading] = useState(true)

  const campos = [
    {chave:'hero_tagline', label:'Tag do Hero (topo)', tipo:'text'},
    {chave:'hero_titulo', label:'Título do Hero (use <span>palavra</span> para destacar em dourado)', tipo:'text'},
    {chave:'hero_descricao', label:'Descrição do Hero', tipo:'textarea'},
    {chave:'sobre_titulo', label:'Título da Seção Sobre', tipo:'text'},
    {chave:'sobre_paragrafo1', label:'Sobre - Parágrafo 1', tipo:'textarea'},
    {chave:'sobre_paragrafo2', label:'Sobre - Parágrafo 2', tipo:'textarea'},
    {chave:'leonardo_nome', label:'Nome do Corretor (foto)', tipo:'text'},
    {chave:'leonardo_cargo', label:'Cargo do Corretor (foto)', tipo:'text'},
  ]

  const carregar = async () => {
    const { data } = await supabaseClient.from('textos').select('*')
    const obj = {}
    ;(data || []).forEach(t => obj[t.chave] = t.valor)
    setTextos(obj)
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const salvar = async (chave) => {
    const { error } = await supabaseClient.from('textos').upsert({chave, valor:textos[chave]}, {onConflict:'chave'})
    if (error) showToast('Erro ao salvar', 'error')
    else showToast('Texto salvo!', 'success')
  }

  if (loading) return <div className="loading">Carregando...</div>

  return (
    <>
      <div className="page-header"><h1>Textos do <span>Site</span></h1></div>
      <div style={{maxWidth:800}}>
        {campos.map(c => (
          <div key={c.chave} style={{background:'var(--grafite)', padding:25, marginBottom:20, borderLeft:'3px solid var(--dourado)'}}>
            <div className="form-group">
              <label>{c.label}</label>
              {c.tipo === 'textarea' ? (
                <textarea value={textos[c.chave] || ''} onChange={e => setTextos({...textos, [c.chave]:e.target.value})} rows="3"></textarea>
              ) : (
                <input type="text" value={textos[c.chave] || ''} onChange={e => setTextos({...textos, [c.chave]:e.target.value})} />
              )}
            </div>
            <button className="btn btn-primary" onClick={() => salvar(c.chave)} style={{padding:'10px 25px', fontSize:12}}>Salvar</button>
          </div>
        ))}
      </div>
    </>
  )
}

// ============== CONTATO ==============
function GerenciarContato() {
  const [textos, setTextos] = useState({})
  const [loading, setLoading] = useState(true)

  const campos = [
    {chave:'whatsapp', label:'Número do WhatsApp (só números, ex: 5565999999999)', tipo:'text'},
    {chave:'telefone_exibicao', label:'Telefone (como exibir no site)', tipo:'text'},
    {chave:'email', label:'E-mail de contato', tipo:'text'},
    {chave:'endereco', label:'Endereço', tipo:'text'},
    {chave:'horario', label:'Horário de atendimento (use <br> para nova linha)', tipo:'textarea'},
  ]

  const carregar = async () => {
    const { data } = await supabaseClient.from('textos').select('*')
    const obj = {}
    ;(data || []).forEach(t => obj[t.chave] = t.valor)
    setTextos(obj)
    setLoading(false)
  }

  useEffect(() => { carregar() }, [])

  const salvar = async (chave) => {
    const { error } = await supabaseClient.from('textos').upsert({chave, valor:textos[chave]}, {onConflict:'chave'})
    if (error) showToast('Erro ao salvar', 'error')
    else showToast('Salvo!', 'success')
  }

  if (loading) return <div className="loading">Carregando...</div>

  return (
    <>
      <div className="page-header"><h1>Informações de <span>Contato</span></h1></div>
      <div style={{maxWidth:800}}>
        {campos.map(c => (
          <div key={c.chave} style={{background:'var(--grafite)', padding:25, marginBottom:20, borderLeft:'3px solid var(--dourado)'}}>
            <div className="form-group">
              <label>{c.label}</label>
              {c.tipo === 'textarea' ? (
                <textarea value={textos[c.chave] || ''} onChange={e => setTextos({...textos, [c.chave]:e.target.value})} rows="2"></textarea>
              ) : (
                <input type="text" value={textos[c.chave] || ''} onChange={e => setTextos({...textos, [c.chave]:e.target.value})} />
              )}
            </div>
            <button className="btn btn-primary" onClick={() => salvar(c.chave)} style={{padding:'10px 25px', fontSize:12}}>Salvar</button>
          </div>
        ))}
      </div>
    </>
  )
 } 

// ============================================================
// COMPONENTE CRM — cole este bloco INTEIRO no final do App.jsx
// (logo antes do último fechamento de arquivo, depois de GerenciarContato)
// ============================================================
//
// PRÉ-REQUISITOS:
// 1. npm install xlsx
// 2. No topo do App.jsx, adicione o import:  import * as XLSX from 'xlsx'
// 3. Tabela crm_contatos criada no Supabase (já feito)
//
// As ETAPAS e CORES já estão definidas aqui dentro.
// ============================================================

const CRM_ETAPAS = [
  { id: 'Novo',       label: 'Novo',        cor: '#3498db' },
  { id: 'Em Contato', label: 'Em Contato',  cor: '#9b59b6' },
  { id: 'Visita',     label: 'Visita',      cor: '#e67e22' },
  { id: 'Proposta',   label: 'Proposta',    cor: '#f1c40f' },
  { id: 'Fechado',    label: 'Fechado',     cor: '#27ae60' },
  { id: 'Perdido',    label: 'Perdido',     cor: '#e74c3c' },
]

const CRM_ORIGENS = ['Site', 'Instagram', 'Indicacao', 'WhatsApp', 'ZAP', 'Viva Real', 'OLX', 'Outro']

function GerenciarCRM() {
  const [contatos, setContatos] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('kanban') // 'kanban' | 'lista'
  const [modal, setModal] = useState(null)
  const [busca, setBusca] = useState('')
  const [filtroCorretor, setFiltroCorretor] = useState('')
  const [dragId, setDragId] = useState(null)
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
      'Corretor': c.corretor || '',
      'Imovel de Interesse': c.imovel_interesse || '',
      'Valor Estimado': c.valor_estimado || 0,
      'Observacoes': c.observacoes || '',
      'Cadastrado em': c.created_at ? new Date(c.created_at).toLocaleDateString('pt-BR') : '',
    }))
    const ws = XLSX.utils.json_to_sheet(dados)
    ws['!cols'] = [{wch:22},{wch:16},{wch:24},{wch:14},{wch:14},{wch:16},{wch:30},{wch:16},{wch:30},{wch:14}]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Contatos')
    XLSX.writeFile(wb, `crm-leodihouse-${new Date().toISOString().slice(0,10)}.xlsx`)
    showToast('Excel exportado!', 'success')
  }

  const fmtValor = (v) => v ? `R$ ${Number(v).toLocaleString('pt-BR')}` : '—'

  // estatísticas rápidas
  const totalValor = contatosFiltrados
    .filter(c => c.etapa !== 'Perdido')
    .reduce((s, c) => s + (Number(c.valor_estimado) || 0), 0)

  return (
    <>
      <div className="page-header">
        <h1>CRM — <span>Funil de Vendas</span></h1>
        <div style={{display:'flex', gap:10}}>
          <input type="file" ref={fileRef} accept=".xlsx,.xls" onChange={importarExcel} style={{display:'none'}} />
          <button className="btn btn-outline" onClick={() => fileRef.current?.click()} style={{padding:'12px 20px', fontSize:12}}>📥 Importar Excel</button>
          <button className="btn btn-outline" onClick={exportarExcel} style={{padding:'12px 20px', fontSize:12}}>📤 Exportar Excel</button>
          <button className="btn btn-primary" onClick={() => setModal({})} style={{padding:'12px 20px', fontSize:12}}>+ Novo Contato</button>
        </div>
      </div>

      {/* Barra de controles */}
      <div style={{display:'flex', gap:15, marginBottom:25, flexWrap:'wrap', alignItems:'center'}}>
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
        <div style={{display:'flex', border:'1px solid var(--dourado)'}}>
          <button onClick={() => setView('kanban')} style={{padding:'10px 18px', background: view==='kanban'?'var(--dourado)':'transparent', color: view==='kanban'?'var(--preto)':'var(--dourado)', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:12, fontWeight:600}}>KANBAN</button>
          <button onClick={() => setView('lista')} style={{padding:'10px 18px', background: view==='lista'?'var(--dourado)':'transparent', color: view==='lista'?'var(--preto)':'var(--dourado)', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:12, fontWeight:600}}>LISTA</button>
        </div>
      </div>

      {/* Resumo */}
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

      {loading ? <div className="loading">Carregando...</div> : (
        view === 'kanban' ? (
          // ---------- KANBAN ----------
          <div style={{display:'flex', gap:15, overflowX:'auto', paddingBottom:20}}>
            {CRM_ETAPAS.map(etapa => {
              const cards = contatosFiltrados.filter(c => c.etapa === etapa.id)
              const valorColuna = cards.reduce((s,c) => s + (Number(c.valor_estimado)||0), 0)
              return (
                <div key={etapa.id}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => { if (dragId) { moverEtapa(dragId, etapa.id); setDragId(null) } }}
                  style={{minWidth:260, flex:'0 0 260px', background:'var(--grafite)', borderTop:`3px solid ${etapa.cor}`, display:'flex', flexDirection:'column', maxHeight:'70vh'}}>
                  <div style={{padding:'15px 18px', borderBottom:'1px solid rgba(255,255,255,0.05)'}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                      <span style={{fontWeight:600, color:etapa.cor, fontSize:13, textTransform:'uppercase', letterSpacing:1}}>{etapa.label}</span>
                      <span style={{background:'rgba(255,255,255,0.1)', borderRadius:12, padding:'2px 10px', fontSize:12}}>{cards.length}</span>
                    </div>
                    {valorColuna > 0 && <div style={{fontSize:11, color:'var(--cinza)', marginTop:4}}>{fmtValor(valorColuna)}</div>}
                  </div>
                  <div style={{padding:12, overflowY:'auto', flex:1, display:'flex', flexDirection:'column', gap:10}}>
                    {cards.length === 0 ? (
                      <div style={{color:'var(--cinza-escuro)', fontSize:12, textAlign:'center', padding:'20px 0'}}>Vazio</div>
                    ) : cards.map(c => (
                      <div key={c.id}
                        draggable
                        onDragStart={() => setDragId(c.id)}
                        onClick={() => setModal(c)}
                        style={{background:'var(--grafite-claro)', padding:14, cursor:'grab', borderLeft:`2px solid ${etapa.cor}`}}>
                        <div style={{fontWeight:600, fontSize:14, marginBottom:6}}>{c.nome}</div>
                        {c.telefone && <div style={{fontSize:12, color:'var(--cinza)', marginBottom:3}}>📱 {c.telefone}</div>}
                        {c.imovel_interesse && <div style={{fontSize:12, color:'#bbb', marginBottom:6}}>🏠 {c.imovel_interesse}</div>}
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                          {c.valor_estimado > 0 && <span style={{color:'var(--dourado)', fontSize:13, fontWeight:600}}>{fmtValor(c.valor_estimado)}</span>}
                          {c.corretor && <span style={{fontSize:10, color:'var(--cinza)', background:'rgba(201,169,97,0.1)', padding:'2px 8px'}}>{c.corretor}</span>}
                        </div>
                      </div>
                    ))}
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
                  const etapaObj = CRM_ETAPAS.find(e => e.id === c.etapa) || CRM_ETAPAS[0]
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

// ============== MODAL CONTATO CRM ==============
function ModalCRM({ contato, onClose, onSave }) {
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
  })

  const salvar = async () => {
    if (!form.nome) { showToast('Preencha o nome', 'error'); return }
    const dados = { ...form, valor_estimado: parseFloat(form.valor_estimado) || 0, atualizado_em: new Date().toISOString() }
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
            <h4>🎯 Funil & Origem</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Etapa do Funil</label>
                <select value={form.etapa} onChange={e => setForm({...form, etapa:e.target.value})}>
                  {CRM_ETAPAS.map(et => <option key={et.id} value={et.id}>{et.label}</option>)}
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
            <h4>🏠 Interesse</h4>
            <div className="form-group">
              <label>Imóvel de Interesse</label>
              <input type="text" value={form.imovel_interesse} onChange={e => setForm({...form, imovel_interesse:e.target.value})} placeholder="Ex: Casa 3 quartos no Jardim Cuiabá" />
            </div>
            <div className="form-group">
              <label>Valor Estimado (R$)</label>
              <input type="number" value={form.valor_estimado} onChange={e => setForm({...form, valor_estimado:e.target.value})} placeholder="450000" />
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

