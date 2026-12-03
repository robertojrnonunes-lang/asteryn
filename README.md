# ΛSTΞRYN — Guilda de Free Fire · X3 4v4

Site institucional e central de organização da guilda **ΛSTΞRYN**. Reúne apresentação da guilda, elenco, ranking interno e um hub completo para organizar X3 (4v4) internos e externos: agenda, inscrições, chaveamento, resultados e desafios.

O projeto é **100% estático** — HTML, CSS e JavaScript puros, sem build, sem dependências e sem framework. Basta abrir o `index.html` ou publicar a pasta em qualquer hospedagem estática.

---

## Índice

- [Como rodar](#como-rodar)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Funcionalidades](#funcionalidades)
- [Modo organizador](#modo-organizador)
- [Editor do site](#editor-do-site)
- [Personalização](#personalização)
- [Conectando um backend real](#conectando-um-backend-real)
- [Deploy](#deploy)
- [Observações e limitações](#observações-e-limitações)

---

## Como rodar

### Opção 1 — Abrir direto

Dê um duplo clique em `index.html`. O site funciona via `file://` na maioria dos navegadores modernos.

> Para testar com mais fidelidade (e evitar restrições de `file://` em alguns navegadores), prefira um servidor local.

### Opção 2 — Servidor local

Com Python instalado:

```bash
# na raiz do projeto
python -m http.server 8000
```

Depois acesse <http://localhost:8000>.

Alternativas:

```bash
npx serve .
# ou
npx http-server .
```

Não há instalação, `npm install` nem etapa de build.

---

## Estrutura do projeto

```text
Projeto Padrão/
├─ index.html              # Página única com todas as seções e modais
├─ README.md
└─ assets/
   ├─ css/
   │  └─ styles.css       # Design system, layout, animações e responsividade
   ├─ js/
   │  └─ app.js           # Dados, inscrições, desafios, organizador e interações
   └─ img/
      ├─ logo.svg         # Emblema da guilda (header, hero e footer)
      └─ favicon.svg      # Favicon
```

### Seções da página

| Seção | Âncora | Conteúdo |
| --- | --- | --- |
| Início | `#inicio` | Hero com emblema, estatísticas e CTAs |
| Guilda | `#guilda` | Manifesto, pilares e dossiê da guilda |
| Elenco | `#elenco` | Line-up com filtros por função |
| X3 · 4v4 | `#x3` | Agenda, chaveamento, resultados e painel do organizador |
| Ranking | `#ranking` | Pódio e tabela de pontuação interna |
| Regras | `#regras` | Regulamento e download do arquivo `.txt` |
| Recrutamento | `#recrutamento` | Requisitos e formulário de candidatura |
| Contato | `#contato` | Discord, Instagram, TikTok e CTAs |
| Rodapé | — | Navegação secundária, créditos e ID da guilda |

---

## Funcionalidades

- **Design responsivo** para desktop, tablet e celular, com menu mobile acessível.
- **Tema visual Free Fire**: fundo navy/black, gradientes ciano-azul, painéis de vidro, brilhos, partículas e grid sutil.
- **Animações de entrada** com `IntersectionObserver`, contadores animados, barra de progresso de leitura, tilt 3D, spotlight, ripple e parallax no hero.
- **Agenda de X3 e treinos** com filtros (todos / X3 internos / X3 externos / treinos) e status (aberto, confirmado, ao vivo, encerrado).
- **Treinos internos e externos** com cards explicativos, eventos próprios na agenda e categoria no organizador.
- **Inscrição de times** em eventos internos, com validação de vagas e persistência local.
- **Desafios externos** com data, formato e mensagem.
- **Chaveamento e resultados** em abas, com confrontos e placares.
- **Ranking interno** com pódio e tabela gerados a partir das estatísticas do elenco.
- **Editor do site** para trocar dados da guilda e montar o elenco real, com restauração para o padrão.
- **Candidatura para a guilda** com validação de nick, ID, função e disponibilidade.
- **Copiar ID da guilda** e **baixar regras** em `.txt` sem backend.
- **Modo organizador** para criar/remover X3 e treinos, acompanhar inscrições e desafios e limpar os dados operacionais.
- **Acessibilidade**: navegação por teclado nos modais, `aria-*`, foco visível, respeito a `prefers-reduced-motion`.
- **Funciona sem JavaScript** para leitura de conteúdo (formulários e interações exigem JS).

---

## Modo organizador

No hub **X3 · 4v4**, clique em **“Modo organizador”** (ícone de engrenagem).

O painel permite:

- criar X3 internos ou externos e **treinos internos ou externos** (título, categoria, data, horário, mapa, formato, vagas e premiação);
- visualizar e remover eventos criados por você;
- acompanhar inscrições de times e desafios recebidos;
- limpar todos os dados operacionais salvos no navegador, mantendo as personalizações do site.

Tudo é salvo em `localStorage`, com as seguintes chaves:

| Chave | Conteúdo |
| --- | --- |
| `asteryn.regs.v1` | Inscrições de times nos eventos |
| `asteryn.challenges.v1` | Desafios externos recebidos |
| `asteryn.scrims.v1` | X3 e treinos personalizados criados no organizador |
| `asteryn.joins.v1` | Candidaturas para a guilda |
| `asteryn.site.v1` | Dados da guilda salvos pelo editor do site |
| `asteryn.roster.v1` | Elenco salvo pelo editor do site |

> **Importante:** o modo organizador não possui autenticação. Ele é um protótipo local, adequado para demonstração. Para uso real, proteja a criação/edição de eventos com login e um backend (veja abaixo).

---

## Editor do site

Clique no **ícone de lápis** no dossiê da guilda, em **“Editar elenco”** na seção Elenco, no link **“Editar site”** do rodapé ou em **“Editar informações da guilda”** dentro do modo organizador.

O editor tem duas abas:

- **Guilda** — ID, fundação, servidor, fuso, membros e limite, fundador, cargo, idioma, foco, dias/horário/tipos de treino e números do hero (vitórias, win rate e títulos).
- **Elenco** — nome, tag, função, status e três estatísticas de cada jogador. Você pode adicionar, remover e reordenar a line-up adicionando/removendo jogadores.

Ao salvar, o site atualiza na hora:

- dossiê, hero, rodapé e textos ligados aos dados da guilda;
- cards do elenco e filtros por função;
- pódio e tabela do ranking, calculados a partir de K/D, win rate e MVPs;
- cards de treino e agenda.

Use **“Restaurar padrão”** para apagar as personalizações e voltar aos dados de demonstração. Os dados ficam apenas neste navegador — não há login nem sincronização entre dispositivos.

---

## Personalização

### Cores e tipografia

As variáveis ficam no topo de `assets/css/styles.css`:

```css
:root {
  --bg: #04070C;
  --panel: #081320;
  --text: #E9F2FF;
  --muted: #8CA0BA;
  --blue: #2E8BFF;
  --cyan: #7FE3FF;
  --grad: linear-gradient(135deg, #7FE3FF 0%, #2E8BFF 48%, #0B4FD8 100%);
  --font-display: 'Chakra Petch', 'Segoe UI', system-ui, sans-serif;
  --font-body: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
}
```

As fontes são carregadas do Google Fonts em `index.html`. Para funcionar offline, baixe os arquivos e troque o `<link>` por `@font-face` local.

### Textos, elenco e ranking

O caminho mais rápido é usar o **editor do site** (veja acima): ele grava `asteryn.site.v1` e `asteryn.roster.v1` no navegador. Os valores de fábrica ficam em `DEFAULT_SITE` e `DEFAULT_ROSTER`, no começo de `assets/js/app.js`; edite-os para mudar o padrão de fábrica ou o conteúdo exibido quando não há personalização salva.

Textos editoriais que não fazem parte do editor (manifesto, regras, requisitos, contatos) continuam em `index.html`.

### Agenda padrão de X3 e treinos

Os eventos iniciais ficam em `DEFAULT_SCRIMS`, no começo de `assets/js/app.js`. Cada item segue este formato:

```js
{
  id: 's1',
  type: 'internal',          // 'internal' | 'external'
  category: 'x3',            // 'x3' | 'training'
  title: 'Copa Interna · Quartas',
  date: '2026-12-04',        // AAAA-MM-DD
  time: '20:00',
  map: 'Bermuda',
  format: '4v4 · Bo3',
  slots: 8,                  // vagas (times)
  filled: 6,                 // times já confirmados
  status: 'open',            // 'open' | 'confirmed' | 'live' | 'closed'
  prize: '200 diamantes'
}
```

Para eventos externos, inclua também `opponent: 'NOVA'`. Use `category: 'training'` para treinos internos ou externos; eles aparecem no filtro **Treinos** da agenda e recebem o selo correspondente.

### Logo e favicon

Substitua `assets/img/logo.svg` e `assets/img/favicon.svg` mantendo os mesmos nomes e caminhos. O logo é usado no header, no hero e no rodapé.

### Contatos e links

Os dados de contato são **fictícios** e precisam ser trocados antes de publicar. Procure por:

- `discord.gg/asteryn`
- `@asteryn.ff` (Instagram e TikTok)
- `contato@asteryn.gg`
- `#AST2026` (ID da guilda)

Arquivos afetados: `index.html` e o texto de regras em `assets/js/app.js`.

### Regras para download

O conteúdo do arquivo `.txt` gerado pelo botão **“Baixar regras”** está na constante `RULES_TEXT`, em `assets/js/app.js`. Atualize o texto lá para manter o site e o arquivo sincronizados.

---

## Conectando um backend real

Hoje os formulários apenas gravam no navegador. Para uma operação real (vários organizadores, inscrições visíveis para todos), troque a camada de armazenamento por chamadas HTTP.

### 1. Escolha os endpoints

Sugestão de API:

| Método | Rota | Uso |
| --- | --- | --- |
| `GET` | `/api/scrims` | Listar X3 (padrão + criados) |
| `POST` | `/api/scrims` | Criar X3 (protegido) |
| `DELETE` | `/api/scrims/:id` | Remover X3 (protegido) |
| `GET` | `/api/scrims/:id/registrations` | Inscrições de um X3 |
| `POST` | `/api/scrims/:id/registrations` | Inscrever time |
| `POST` | `/api/challenges` | Registrar desafio externo |
| `POST` | `/api/applications` | Candidatura para a guilda |

### 2. Substitua o `store`

Em `assets/js/app.js`, o objeto `store` encapsula o `localStorage`:

```js
const store = {
  get(key, fallback) { /* localStorage */ },
  set(key, value) { /* localStorage */ },
  remove(key) { /* localStorage */ }
};
```

Troque as chamadas por `fetch`. Exemplo para inscrições:

```js
async function createRegistration(payload) {
  const response = await fetch('/api/scrims/' + payload.scrimId + '/registrations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || 'Não foi possível concluir a inscrição.');
  }

  return response.json();
}
```

Depois, nos handlers de submit, aguarde a resposta, atualize a interface com os dados retornados e exiba o toast de sucesso/erro.

### 3. Cuide da segurança

- **Proteja o modo organizador** com autenticação (sessão, token ou provedor como Supabase/Auth0). O painel atual não valida identidade.
- **Valide tudo no servidor**: nick, ID, contato, vagas, duplicidade de time e limites de texto.
- **Impeça inscrições duplicadas** por X3 (por ID de capitão ou time).
- **Adicione rate limiting e anti-spam** nos formulários públicos (desafios e candidaturas).
- **Não confie no cliente** para decidir vagas, status ou resultados.
- Se usar um serviço como Supabase/Firebase, mantenha as chaves públicas apenas com permissões mínimas e regras de acesso bem definidas.

### 4. Atualização em tempo real (opcional)

Para uma experiência ao vivo, use Supabase Realtime, Firestore `onSnapshot` ou SSE/WebSocket no seu backend e re-renderize `renderScrims()` / `renderOrganizer()` quando os dados mudarem.

---

## Deploy

Como é um site estático, qualquer hospedagem serve:

### GitHub Pages

1. Crie um repositório e envie os arquivos.
2. Em **Settings → Pages**, selecione a branch `main` e a pasta `/ (root)`.
3. Acesse `https://<usuario>.github.io/<repositorio>/`.

### Netlify / Vercel / Cloudflare Pages

1. Conecte o repositório ou arraste a pasta do projeto.
2. **Build command:** deixe vazio.
3. **Output directory:** `.` (raiz do projeto).

### Hospedagem tradicional (cPanel, FTP)

Envie `index.html` e a pasta `assets/` para `public_html` (ou equivalente). Nenhuma configuração de servidor é necessária.

---

## Observações e limitações

- **Dados locais:** inscrições, desafios, eventos criados, candidaturas, dados da guilda e elenco ficam no `localStorage` do navegador usado. Não são compartilhados entre dispositivos nem entre visitantes.
- **`file://`:** o site abre direto, mas alguns navegadores tratam cada arquivo como uma origem diferente e podem restringir `localStorage`. Use um servidor local para testes mais confiáveis.
- **Conteúdo fictício:** nomes de times, jogadores, resultados, contatos, ID da guilda e premiações são placeholders. Substitua no **editor do site** e nos textos antes de publicar.
- **Google Fonts:** o carregamento das fontes depende de internet. Para uso offline, sirva as fontes localmente.
- **Modo organizador e editor sem login:** são recursos de demonstração. Em produção, proteja-os com autenticação.
- **Datas da agenda:** os eventos de exemplo usam dezembro de 2026. Ajuste em `DEFAULT_SCRIMS` conforme o calendário real.

---

Feito para a **ΛSTΞRYN** — disciplina, estratégia, booyah. 💙

---

## Novidades desta versão

- **Editar jogadores**: *Editar site → Elenco* (editar, remover, adicionar). Tudo salvo no navegador.
- **Começar do zero**: botão no editor que remove elenco, números, eventos, resultados e chaveamento de exemplo.
- **Aba Contatos** no editor: Discord, Instagram, TikTok e e-mail (atualiza seção Contato, rodapé, agenda e regulamento).
- **Agenda**: treinos internos/externos e X3; os eventos de exemplo agora podem ser removidos no modo organizador.
- **Resultados** editáveis no modo organizador; chaveamento de exemplo pode ser ocultado.
- **Animações**: digitação no hero, contagem regressiva do próximo evento, títulos palavra a palavra, botões magnéticos, confete ao concluir ações, voltar ao topo com progresso, efeito "decodificar" na marca (tudo respeita `prefers-reduced-motion`).

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `asteryn`) e envie todos os arquivos desta pasta para a raiz (o `index.html` deve ficar na raiz).
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/ (root)` e salve.
4. Em ~1 minuto o site fica em `https://SEU-USUARIO.github.io/asteryn/`.

Importante: os dados editados (elenco, contatos etc.) ficam no `localStorage` de **cada navegador**. Para o site público mostrar os dados da sua guilda para todo mundo, edite os valores padrão em `assets/js/app.js` (`DEFAULT_SITE`, `DEFAULT_ROSTER`, `DEFAULT_SCRIMS`) antes de publicar.

## Editar na hora e publicar para todos

1. Abra o site → **Editar site**, faça as alterações e clique em **Salvar alterações**.
2. Na aba **Publicar**, informe o repositório (`usuario/nome`) e o token do GitHub (passo a passo na própria aba).
3. Clique em **Publicar agora**. Os dados são gravados em `data/config.json` no repositório e o site de todos atualiza em ~1 minuto.

Sem token? Use **Baixar config.json** e envie o arquivo para uma pasta `data/` no repositório.

Limitação: inscrições, desafios e candidaturas enviados por visitantes ficam só no navegador de quem enviou (não chegam até você). Para recebê-los é preciso um serviço externo (ex.: formulário com webhook do Discord).

## Contas, times e painel de ADM (opcional)

Veja `SETUP-SUPABASE.md`. Com o Supabase configurado em `assets/js/config.js`, o site ganha login de capitães, membros e ADMs, times com código de convite, inscrições guardadas no banco e aprovação pelo painel. Sem configurar, o site continua no modo local.

## Modos de jogo

A agenda tem filtros por modo (X3, X4, 2v2, Campeonatos, Treinos) e por tipo (internos/externos). Ao criar um evento no modo organizador, escolha o modo e o formato da série (Bo1 a Bo7).
