# Leitura Espírita — versão premium

O código-fonte fica em `prototipo/src/`. O `build.py` gera:
- `prototipo/index.html` — protótipo (faixa “PROTÓTIPO”, modo de demonstração);
- `index.html` e `painel.html` na raiz — **versão oficial** (`python3 prototipo/build.py --oficial`).

Nesta versão também entraram: **animação ao escolher um livro** (a lombada sai da estante e a capa se
abre) e **marcações de estudo** (destacar trechos em 4 cores, nota, temas, aba *Estudo* com busca e
filtros, exportar o caderno em texto). Marcações ficam na chave nova `leituraEspirita.marcacoes`,
vão junto no “Exportar progresso” e são somadas (sem duplicar) no “Importar”.

## Como ver

- `prototipo/index.html` — o site novo. A faixa “PROTÓTIPO” no topo tem:
  - **Ver com leitor de exemplo**: simula um leitor com histórico, só em memória (nada é gravado no navegador).
  - **Painel de uso**: abre `prototipo/painel.html`.
- `prototipo/painel.html` — painel administrativo de acessos e problemas.

## Histórico dos leitores (prioridade nº 1)

- As chaves e os formatos atuais do `localStorage` continuam os mesmos
  (`leituraEspirita.prefs`, `.progresso.<livro>`, `.recentes`, `.dados`, `.migrado`, e as antigas
  `evangelhoPassagensProgress_v2` / `evangelhoLeituraPrefs_v1`). Nada é renomeado nem apagado.
- Na primeira abertura, uma **cópia literal** de todas essas chaves é guardada em
  `leituraEspirita.copiaSeguranca` (nunca sobrescrita). Em Progresso → “Restaurar esta cópia”.
- Dados novos ficam em chaves novas: `diario` (minutos e marcações por dia), `telemetria`, `visitante`.
- O site antigo continua lendo o que o novo grava (testado nos dois sentidos, inclusive exportar/importar).
- Textos dos livros: blocos `z-*` copiados byte a byte (`build.py` confere).

## O que mudou

1. **Visual premium**: papel marfim com textura sutil, EB Garamond nos títulos e Literata no texto,
   filetes dourados, lombadas com douração, capitular na abertura de capítulo, 4 temas revistos.
2. **Progressão do leitor** (aba Progresso): anel geral, sequência de dias e recorde, calendário de
   leitura, minutos nos últimos 7 dias, “próximo passo” (capítulo mais perto de terminar), mapa de
   todas as passagens por livro (toque para abrir), previsão de término no ritmo atual e marcos.
   Início mostra saudação, anel e dias seguidos. Leitor mostra tempo estimado de leitura.
3. **Estatísticas anônimas** (`src/telemetria.js`): telas, origem de cada passagem aberta, leitura
   ativa, buscas (com e sem resultado), e detectores de problemas — erro de JavaScript, texto que não
   abriu, navegador antigo, falha ao salvar, cliques repetidos (frustração), toques em algo que parece
   botão, carregamento lento, tela instável, importação recusada, abandono em menos de 12 s.
   Respeita “Não rastrear” e tem botão para desativar. Sem servidor configurado, fica só no aparelho.
4. **Painel** (`painel.html`): visitantes, sessões, áreas mais usadas, como chegam às passagens,
   caminho do leitor (funil), livros, horários, aparelhos, desempenho, problemas agrupados por
   gravidade, alertas automáticos, buscas sem resultado e exportação CSV.
5. **Correção**: o aviso “não foi possível salvar” era apagado na hora pela mensagem “Marcada como lida”.

## Estatísticas no servidor (ligado)

- Projeto Supabase **leitura-espirita** (São Paulo), estrutura em `supabase/telemetria.sql`.
- O site usa só a chave pública: grava eventos e nada mais (não lê, não altera, não apaga).
- Só usuários listados em `public.admins` leem os dados, pelo `painel.html` (e-mail e senha).
- Para cadastrar um administrador: Supabase → Authentication → Users → *Add user*; depois, no SQL Editor:
  `insert into public.admins (user_id) select id from auth.users where email = 'SEU-EMAIL';`
- A cada nova versão publicada, troque `CACHE` em `sw.js`.

## Testes

`prototipo/testes/test.js` (Playwright + axe-core): 46 verificações — preservação de dados
(comparando com o site original), todas as funções, recursos novos, telemetria, painel,
responsividade em 360/390/768/1280 px nos 4 temas, acessibilidade WCAG AA e casos-limite.
Inclui animação, marcações e a versão oficial, comparando com o site anterior (tirado do histórico do git). Resultados das 20 rodadas em `prototipo/relatorio/`.

```
cd prototipo/testes && npm i playwright axe-core && node test.js 9
```
