/* ================================================================
   app.js — Lista de Casamento
   Toda a lógica do site: banco de dados, renderização e interações.

   SUMÁRIO:
   1.  Banco de dados (armazenamento local com localStorage)
   2.  Dados padrão (presentes de exemplo)
   3.  Estado da aplicação (variáveis globais)
   4.  Inicialização
   5.  Configurações (nome do casal, PIX, etc.)
   6.  Hero — estatísticas no topo
   7.  Página de Presentes (filtros e grid)
   8.  Modal de contribuição
   9.  Confirmar contribuição
   10. Página "Minhas Contribuições" (tracker)
   11. Página PIX
   12. Painel de administração
   13. Navegação entre páginas
   14. Utilitários (toast, copiar, etc.)
   ================================================================ */


/* ── 1. BANCO DE DADOS ───────────────────────────────────────── */
/*
   Usamos o localStorage do navegador para persistir os dados.
   É gratuito, não exige servidor e funciona offline.

   localStorage funciona com strings, então convertemos tudo para
   JSON ao salvar (JSON.stringify) e ao ler (JSON.parse).

   Limitação: os dados ficam apenas no dispositivo/navegador do usuário.
   Para um site real publicado, o ideal seria um backend (Firebase,
   Supabase, etc.) — mas para uso doméstico/compartilhado numa rede,
   este modelo funciona perfeitamente.
*/
const DB = {
  /**
   * Salva um valor no localStorage.
   * @param {string} chave  - Nome da entrada (ex: 'wedd_gifts')
   * @param {any}    valor  - Qualquer tipo de dado; será convertido para JSON
   */
  salvar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
      return true;
    } catch (erro) {
      console.error('Erro ao salvar no localStorage:', erro);
      return false;
    }
  },

  /**
   * Lê um valor do localStorage.
   * @param  {string} chave    - Nome da entrada
   * @param  {any}    padrao   - Valor retornado se a chave não existir
   * @returns {any}
   */
  ler(chave, padrao = null) {
    try {
      const valor = localStorage.getItem(chave);
      return valor !== null ? JSON.parse(valor) : padrao;
    } catch (erro) {
      console.error('Erro ao ler do localStorage:', erro);
      return padrao;
    }
  }
};


/* ── 2. DADOS PADRÃO ─────────────────────────────────────────── */
/*
   Lista de presentes inicial exibida na primeira vez que o site é aberto.
   O painel de Gerenciamento permite adicionar/remover itens.
   Cada item tem:
   - id:        identificador único (número)
   - name:      nome do presente
   - cat:       categoria (usada nos filtros)
   - price:     valor total em reais
   - emoji:     ícone decorativo
   - desc:      descrição curta
   - collected: quanto já foi arrecadado (começa em 0)
*/
const PRESENTES_PADRAO = [
  { id: 1,  name: 'Geladeira Duplex',   cat: 'Eletrodomésticos', price: 4500, emoji: '❄️',  desc: 'Para guardar tudo com carinho',       collected: 0 },
  { id: 2,  name: 'Jogo de Panelas',    cat: 'Cozinha',          price:  890, emoji: '🍳',  desc: 'Para cozinhar com amor',              collected: 0 },
  { id: 3,  name: 'Jogo de Cama Queen', cat: 'Quarto',           price:  650, emoji: '🛏',  desc: '200 fios, algodão premium',           collected: 0 },
  { id: 4,  name: 'Air Fryer',          cat: 'Eletrodomésticos', price:  480, emoji: '🔥',  desc: 'Fritar sem culpa!',                   collected: 0 },
  { id: 5,  name: 'Lua de Mel',         cat: 'Viagem',           price: 8000, emoji: '✈️',  desc: 'Nossa viagem dos sonhos',             collected: 0 },
  { id: 6,  name: 'Smart TV 65"',       cat: 'Sala',             price: 3200, emoji: '📺',  desc: 'Para maratonar juntos',               collected: 0 },
  { id: 7,  name: 'Jogo de Toalhas',    cat: 'Banheiro',         price:  320, emoji: '🚿',  desc: 'Felpudas e macias',                   collected: 0 },
  { id: 8,  name: 'Aspirador Robot',    cat: 'Eletrodomésticos', price: 1200, emoji: '🤖',  desc: 'Para limpar enquanto relaxamos',      collected: 0 },
];

/* Mapa de emojis padrão por categoria — usado quando o usuário não informa emoji */
const EMOJI_POR_CATEGORIA = {
  'Eletrodomésticos': '🏠',
  'Cozinha':  '🍳',
  'Quarto':   '🛏',
  'Sala':     '🛋',
  'Banheiro': '🚿',
  'Viagem':   '✈️',
  'Casa':     '🏡',
  'Outros':   '🎁',
};


/* ── 3. ESTADO DA APLICAÇÃO ──────────────────────────────────── */
/*
   Variáveis "globais" deste módulo que representam o estado atual.
   São carregadas do DB na inicialização e atualizadas a cada ação.
*/
let presentes   = [];       // Array de objetos de presente
let contribuicoes = [];     // Array de contribuições realizadas
let config      = {         // Configurações gerais do site
  couple: 'Kailany & Renato',
  date:   '22 de Novembro de 2027',
  pix:    '16981032213',
  bank:   'Configure na aba Gerenciar',
};

let filtroAtivo    = 'Todos'; // Categoria atualmente filtrada
let presenteAtualId = null;   // ID do presente aberto no modal


/* ── 4. INICIALIZAÇÃO ────────────────────────────────────────── */
/*
   Executada assim que o script carrega (última linha do arquivo).
   Carrega os dados do localStorage e renderiza todas as seções.
*/
function init() {
  // Lê os dados salvos; se não houver, usa os padrões
  presentes     = DB.ler('wedd_gifts', PRESENTES_PADRAO);
  contribuicoes = DB.ler('wedd_contribs', []);
  config        = DB.ler('wedd_config', config);

  // Se for a primeira vez (sem dados salvos), persiste os padrões
  if (!DB.ler('wedd_gifts')) {
    DB.salvar('wedd_gifts', presentes);
  }

  // Aplica as configurações na interface
  aplicarConfig();

  // Renderiza a lista de presentes
  renderizarPresentes();

  // Preenche os campos do painel de administração com os valores atuais
  document.getElementById('cfg-couple').value = config.couple;
  document.getElementById('cfg-date').value   = config.date;
  document.getElementById('cfg-pix').value    = config.pix;
  document.getElementById('cfg-bank').value   = config.bank;
}


/* ── 5. CONFIGURAÇÕES ────────────────────────────────────────── */
/*
   Atualiza textos do hero, chave PIX, etc. com os dados de config.
   Chamada sempre que as configurações mudam.
*/
function aplicarConfig() {
  // Nome do casal — coloca em itálico a parte após o "&"
  const nomeEl = document.getElementById('couple-names');
  const partes  = config.couple.split('&');
  nomeEl.innerHTML = partes.length === 2
    ? `${partes[0].trim()} &amp; <em>${partes[1].trim()}</em>`
    : config.couple;

  document.getElementById('wedding-date').textContent = `• ${config.date} •`;
  document.getElementById('pix-key').textContent      = config.pix;
  document.getElementById('bank-info').textContent    = config.bank;
  document.getElementById('modal-pix-key').textContent = config.pix;

  renderizarEstatisticasHero();
}

/* Chamada pelo botão "Salvar Configurações" no painel admin */
function saveConfig() {
  config.couple = document.getElementById('cfg-couple').value.trim() || config.couple;
  config.date   = document.getElementById('cfg-date').value.trim()   || config.date;
  config.pix    = document.getElementById('cfg-pix').value.trim()    || config.pix;
  config.bank   = document.getElementById('cfg-bank').value.trim()   || config.bank;

  DB.salvar('wedd_config', config);
  aplicarConfig();
  showToast('Configurações salvas com sucesso! ✨');
}


/* ── 6. HERO — ESTATÍSTICAS ──────────────────────────────────── */
function renderizarEstatisticasHero() {
  // Calcula totais
  const totalItens   = presentes.length;
  const totalArrecad = presentes.reduce((soma, p) => soma + p.collected, 0);
  const totalPix     = contribuicoes
    .filter(c => c.giftId === 'pix')
    .reduce((soma, c) => soma + c.amount, 0);
  const totalGeral   = totalArrecad + totalPix;
  const totalConcl   = presentes.filter(p => p.collected >= p.price).length;

  // Formata e injeta no HTML
  document.getElementById('hero-stats').innerHTML = `
    <div class="stat-pill">
      <span class="n">${totalItens}</span>
      <span class="l">Itens</span>
    </div>
    <div class="stat-pill">
      <span class="n">R$ ${totalGeral.toLocaleString('pt-BR')}</span>
      <span class="l">Arrecadado</span>
    </div>
    <div class="stat-pill">
      <span class="n">${totalConcl}</span>
      <span class="l">Presenteados</span>
    </div>
  `;
}


/* ── 7. PÁGINA DE PRESENTES ──────────────────────────────────── */
/* Define o filtro ativo e re-renderiza o grid */
function setFilter(categoria) {
  filtroAtivo = categoria;
  renderizarPresentes();
}

/*
   Renderiza botões de filtro + grid de cards.
   Chamada sempre que os dados ou o filtro mudam.
*/
function renderizarPresentes() {
  // ── Filtros ──
  const categorias = ['Todos', ...new Set(presentes.map(p => p.cat))];
  document.getElementById('filter-row').innerHTML = categorias
    .map(cat => `
      <button
        class="filter-btn ${filtroAtivo === cat ? 'active' : ''}"
        onclick="setFilter('${cat}')"
      >${cat}</button>
    `).join('');

  // ── Cards ──
  const lista = filtroAtivo === 'Todos'
    ? presentes
    : presentes.filter(p => p.cat === filtroAtivo);

  document.getElementById('gift-grid').innerHTML = lista
    .map(p => gerarCardPresente(p))
    .join('');
}

/* Gera o HTML de um card de presente */
function gerarCardPresente(p) {
  // Calcula porcentagem arrecadada (máximo 100%)
  const pct      = Math.min(100, Math.round((p.collected / p.price) * 100));
  const restante = p.price - p.collected;

  // Define status para estilo e badge
  const status = p.collected >= p.price ? 'done'
               : p.collected > 0        ? 'partial'
               : 'available';

  const labels = { done: 'Presenteado', partial: 'Parcial', available: 'Disponível' };
  const classes = { done: 'badge-done', partial: 'badge-partial', available: 'badge-available' };

  const emoji = p.emoji || EMOJI_POR_CATEGORIA[p.cat] || '🎁';

  return `
    <div class="gift-card ${status === 'done' ? 'done' : ''}" onclick="abrirModal(${p.id})">
      <div class="gift-img">
        ${emoji}
        <span class="gift-badge ${classes[status]}">${labels[status]}</span>
      </div>
      <div class="gift-body">
        <div class="gift-cat">${p.cat}</div>
        <div class="gift-name">${p.name}</div>
        <div class="gift-desc">${p.desc || ''}</div>

        <div class="gift-price-row">
          <div class="gift-price">
            R$ ${p.price.toLocaleString('pt-BR')}
            <small> total</small>
          </div>
          <div style="font-size: 12px; color: var(--rose-dark); font-weight: 500">${pct}%</div>
        </div>

        <div class="progress-bar">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
        <div class="progress-label">
          R$ ${p.collected.toLocaleString('pt-BR')} de R$ ${p.price.toLocaleString('pt-BR')} arrecadados
        </div>

        <button class="btn-contribute ${status === 'done' ? 'btn-disabled' : 'btn-primary'}">
          ${status === 'done' ? '✓ Presenteado' : 'Contribuir →'}
        </button>
      </div>
    </div>
  `;
}


/* ── 8. MODAL DE CONTRIBUIÇÃO ────────────────────────────────── */
/* Abre o modal para um presente específico */
function abrirModal(id) {
  const presente = presentes.find(p => p.id === id);
  if (!presente || presente.collected >= presente.price) return;

  presenteAtualId = id;
  const restante  = presente.price - presente.collected;

  // Preenche os textos do modal
  document.getElementById('m-emoji').textContent = presente.emoji || '🎁';
  document.getElementById('m-title').textContent = presente.name;
  document.getElementById('m-sub').textContent   = `Faltam R$ ${restante.toLocaleString('pt-BR')} para completar`;

  // Limpa os campos
  document.getElementById('m-name').value   = '';
  document.getElementById('m-amount').value = '';
  document.getElementById('m-msg').value    = '';

  // Gera chips de valores sugeridos
  // Remove duplicatas e filtra valores maiores que o restante
  const sugestoes = [50, 100, 200, 500, restante]
    .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
    .slice(0, 6);

  document.getElementById('amount-chips').innerHTML = sugestoes
    .map(v => `
      <div class="amount-chip" onclick="selecionarChip(this, ${v})">
        R$ ${v.toLocaleString('pt-BR')}
      </div>
    `).join('');

  document.getElementById('modal-pix-key').textContent = config.pix;
  document.getElementById('modal-pix-val').textContent = 'R$ 0';

  // Exibe o modal (remove a classe 'hidden')
  document.getElementById('contrib-modal').classList.remove('hidden');
}

/* Seleciona um chip de valor e preenche o input */
function selecionarChip(el, valor) {
  // Remove seleção anterior
  document.querySelectorAll('.amount-chip').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('m-amount').value = valor;
  document.getElementById('modal-pix-val').textContent = `R$ ${valor.toLocaleString('pt-BR')}`;
}

/* Atualiza o valor do lembrete PIX quando o usuário digita */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('m-amount').addEventListener('input', function () {
    // Remove seleção de chips ao digitar manualmente
    document.querySelectorAll('.amount-chip').forEach(c => c.classList.remove('selected'));
    const val = parseFloat(this.value) || 0;
    document.getElementById('modal-pix-val').textContent = `R$ ${val.toLocaleString('pt-BR')}`;
  });
});

/* Fecha o modal quando clica no fundo escuro */
function closeModalOnOverlay(event) {
  if (event.target.classList.contains('modal-overlay')) {
    closeModal();
  }
}

function closeModal() {
  document.getElementById('contrib-modal').classList.add('hidden');
}


/* ── 9. CONFIRMAR CONTRIBUIÇÃO ───────────────────────────────── */
/*
   Valida os dados, cria o registro de contribuição,
   atualiza o presente e salva tudo no banco.
*/
function confirmContrib() {
  const nome   = document.getElementById('m-name').value.trim();
  const valor  = parseFloat(document.getElementById('m-amount').value);
  const recado = document.getElementById('m-msg').value.trim();

  // Validação simples
  if (!nome)            { showToast('Por favor, informe seu nome 💛');    return; }
  if (!valor || valor <= 0) { showToast('Informe o valor da contribuição'); return; }

  const presente = presentes.find(p => p.id === presenteAtualId);
  if (!presente) return;

  // Cria registro da contribuição
  const novaContrib = {
    id:        Date.now(),  // Timestamp como ID único
    name:      nome,
    giftId:    presenteAtualId,
    giftName:  presente.name,
    amount:    valor,
    msg:       recado,
    date:      new Date().toLocaleDateString('pt-BR'),
  };

  contribuicoes.push(novaContrib);

  // Atualiza o valor arrecadado (não pode ultrapassar o preço total)
  presente.collected = Math.min(presente.price, presente.collected + valor);

  // Persiste no banco
  DB.salvar('wedd_gifts',   presentes);
  DB.salvar('wedd_contribs', contribuicoes);

  // Fecha modal e atualiza a interface
  closeModal();
  renderizarPresentes();
  renderizarEstatisticasHero();
  renderizarResumoAdmin();
  renderizarTabelaPresentes();
  renderizarTabelaContribuicoes();

  showToast('Presente registrado com carinho! 💕 Não esqueça de fazer o PIX 💛');
}


/* ── 10. TRACKER DE CONTRIBUIÇÕES ────────────────────────────── */
/*
   Busca as contribuições pelo nome e exibe na aba "Minhas Contribuições".
*/
function lookupContrib() {
  const termoBusca = document.getElementById('lookup-input').value.trim().toLowerCase();
  if (!termoBusca) { showToast('Digite seu nome para buscar'); return; }

  // Filtra contribuições que contenham o termo digitado no nome
  const minhas = contribuicoes.filter(c =>
    c.name.toLowerCase().includes(termoBusca)
  );

  const el = document.getElementById('tracker-result');

  if (!minhas.length) {
    el.innerHTML = `
      <div class="empty-state">
        <span class="e-icon">🔍</span>
        <p>
          Nenhuma contribuição encontrada para "<strong>${termoBusca}</strong>".<br>
          Verifique se o nome está correto.
        </p>
      </div>
    `;
    return;
  }

  // Calcula total contribuído pela pessoa
  const totalPessoa = minhas.reduce((soma, c) => soma + c.amount, 0);

  // Gera iniciais para o avatar circular
  const iniciais = minhas[0].name
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Monta o card de resultado
  el.innerHTML = `
    <div class="tracker-card">
      <div class="tracker-header">
        <div class="tracker-avatar">${iniciais}</div>
        <div>
          <div class="tracker-name">${minhas[0].name}</div>
          <div class="tracker-total">
            Total contribuído: <strong>R$ ${totalPessoa.toLocaleString('pt-BR')}</strong>
          </div>
        </div>
      </div>

      <div class="contrib-list">
        ${minhas.map(c => {
          // Busca o emoji do presente relacionado
          const emojiPresente = c.giftId === 'pix'
            ? '💳'
            : (presentes.find(p => p.id === c.giftId)?.emoji || '🎁');

          return `
            <div class="contrib-item">
              <div class="contrib-icon">${emojiPresente}</div>
              <div class="contrib-info">
                <div class="contrib-name">${c.giftName || 'Contribuição PIX'}</div>
                <div class="contrib-date">
                  ${c.date}${c.msg ? ` · "${c.msg}"` : ''}
                </div>
              </div>
              <div class="contrib-amount">R$ ${c.amount.toLocaleString('pt-BR')}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}


/* ── 11. PÁGINA PIX ──────────────────────────────────────────── */
/* Registra uma contribuição em dinheiro via PIX */
function registerPixContrib() {
  const nome   = document.getElementById('pix-name').value.trim();
  const valor  = parseFloat(document.getElementById('pix-amount').value);
  const recado = document.getElementById('pix-msg').value.trim();

  if (!nome)            { showToast('Informe seu nome 💛');          return; }
  if (!valor || valor <= 0) { showToast('Informe o valor transferido'); return; }

  const novaContrib = {
    id:       Date.now(),
    name:     nome,
    giftId:   'pix',         // Identificador especial para contribuições em dinheiro
    giftName: 'Contribuição PIX',
    amount:   valor,
    msg:      recado,
    date:     new Date().toLocaleDateString('pt-BR'),
  };

  contribuicoes.push(novaContrib);
  DB.salvar('wedd_contribs', contribuicoes);

  // Atualiza estatísticas e tabelas
  renderizarEstatisticasHero();
  renderizarTabelaContribuicoes();
  renderizarResumoAdmin();

  // Limpa o formulário
  document.getElementById('pix-name').value   = '';
  document.getElementById('pix-amount').value = '';
  document.getElementById('pix-msg').value    = '';

  showToast('Contribuição registrada com amor! 💕');
}

/* Copia a chave PIX para a área de transferência */
function copyPix() {
  navigator.clipboard.writeText(config.pix)
    .then(() => showToast('Chave PIX copiada! 💛'))
    .catch(() => showToast(`Chave: ${config.pix}`));
}


/* ── 12. PAINEL DE ADMINISTRAÇÃO ─────────────────────────────── */
/* Renderiza os 5 cartões de resumo numérico */
function renderizarResumoAdmin() {
  const totalItens   = presentes.length;
  const totalArrecad = presentes.reduce((soma, p) => soma + p.collected, 0);
  const totalPix     = contribuicoes
    .filter(c => c.giftId === 'pix')
    .reduce((soma, c) => soma + c.amount, 0);
  const totalGeral   = totalArrecad + totalPix;
  const totalPreco   = presentes.reduce((soma, p) => soma + p.price, 0);
  const totalFalta   = totalPreco - totalArrecad;
  const totalConcl   = presentes.filter(p => p.collected >= p.price).length;

  document.getElementById('admin-summary').innerHTML = `
    <div class="summary-item"><div class="sn">${totalItens}</div><div class="sl">Itens</div></div>
    <div class="summary-item"><div class="sn">R$ ${totalGeral.toLocaleString('pt-BR')}</div><div class="sl">Arrecadado</div></div>
    <div class="summary-item"><div class="sn">R$ ${totalFalta.toLocaleString('pt-BR')}</div><div class="sl">Faltando</div></div>
    <div class="summary-item"><div class="sn">${totalConcl}</div><div class="sl">Concluídos</div></div>
    <div class="summary-item"><div class="sn">${contribuicoes.length}</div><div class="sl">Contribuições</div></div>
  `;
}

/* Renderiza a tabela de itens da lista */
function renderizarTabelaPresentes() {
  const tbody = document.getElementById('admin-tbody');
  tbody.innerHTML = presentes.map(p => `
    <tr>
      <td>${p.emoji || ''} ${p.name}</td>
      <td>${p.cat}</td>
      <td>R$ ${p.price.toLocaleString('pt-BR')}</td>
      <td style="color: var(--rose-dark)">R$ ${p.collected.toLocaleString('pt-BR')}</td>
      <td><button class="btn-del" onclick="deletarPresente(${p.id})">Remover</button></td>
    </tr>
  `).join('');
}

/* Renderiza a tabela de todas as contribuições */
function renderizarTabelaContribuicoes() {
  const tbody = document.getElementById('contrib-tbody');

  if (!contribuicoes.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; color: var(--mid); padding: 20px">
          Nenhuma contribuição ainda
        </td>
      </tr>
    `;
    return;
  }

  // Exibe as mais recentes primeiro (reverse não muta o array original)
  tbody.innerHTML = [...contribuicoes].reverse().map(c => `
    <tr>
      <td>${c.name}</td>
      <td>${c.giftName || 'PIX'}</td>
      <td style="color: var(--rose-dark)">R$ ${c.amount.toLocaleString('pt-BR')}</td>
      <td>${c.date}</td>
    </tr>
  `).join('');
}

/* Adiciona um novo presente à lista */
function addGift() {
  const nome  = document.getElementById('add-name').value.trim();
  const preco = parseFloat(document.getElementById('add-price').value);
  const cat   = document.getElementById('add-cat').value;
  const emoji = document.getElementById('add-emoji').value.trim() || EMOJI_POR_CATEGORIA[cat] || '🎁';
  const desc  = document.getElementById('add-desc').value.trim();

  if (!nome || !preco) { showToast('Preencha nome e valor'); return; }

  const novoPresente = {
    id:        Date.now(),
    name:      nome,
    cat:       cat,
    price:     preco,
    emoji:     emoji,
    desc:      desc,
    collected: 0,
  };

  presentes.push(novoPresente);
  DB.salvar('wedd_gifts', presentes);

  // Limpa o formulário
  ['add-name', 'add-price', 'add-emoji', 'add-desc'].forEach(id => {
    document.getElementById(id).value = '';
  });

  // Atualiza interface
  renderizarPresentes();
  renderizarResumoAdmin();
  renderizarTabelaPresentes();
  renderizarEstatisticasHero();

  showToast('Item adicionado à lista! 🎁');
}

/* Remove um presente da lista */
function deletarPresente(id) {
  if (!confirm('Remover este item da lista? As contribuições relacionadas serão mantidas.')) return;

  presentes = presentes.filter(p => p.id !== id);
  DB.salvar('wedd_gifts', presentes);

  renderizarPresentes();
  renderizarResumoAdmin();
  renderizarTabelaPresentes();
  renderizarEstatisticasHero();
}


/* ── 13. NAVEGAÇÃO ENTRE PÁGINAS ─────────────────────────────── */
/*
   Troca a página visível removendo/adicionando a classe 'active'.
   O botão clicado também recebe a classe 'active' para destaque visual.

   @param {string} pagina  - ID da seção sem o prefixo 'page-' (ex: 'gifts')
   @param {HTMLElement} el - O botão clicado (referência para ativar estilo)
*/
function showPage(pagina, el) {
  // Esconde todas as páginas
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Desativa todas as abas
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));

  // Ativa a página e a aba selecionadas
  document.getElementById(`page-${pagina}`).classList.add('active');
  if (el) el.classList.add('active');

  // Ao abrir o admin, re-renderiza as tabelas para exibir dados atualizados
  if (pagina === 'admin') {
    renderizarResumoAdmin();
    renderizarTabelaPresentes();
    renderizarTabelaContribuicoes();
  }
}


/* ── 14. UTILITÁRIOS ─────────────────────────────────────────── */
/*
   Exibe uma notificação temporária (toast) na parte inferior da tela.
   Remove-se automaticamente após 2.6 segundos (controlado pelo CSS).

   @param {string} mensagem - Texto a exibir
*/
function showToast(mensagem) {
  const toast = document.createElement('div');
  toast.className   = 'toast';
  toast.textContent = mensagem;
  document.body.appendChild(toast);

  // Remove o elemento do DOM após a animação terminar
  setTimeout(() => toast.remove(), 2700);
}


/* ── INICIALIZA A APLICAÇÃO ──────────────────────────────────── */
/*
   O script é carregado no final do <body>, então o DOM já está pronto.
   Chamamos init() diretamente, sem precisar de DOMContentLoaded.
*/
init();
