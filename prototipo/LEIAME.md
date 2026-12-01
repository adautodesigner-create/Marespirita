# Protótipo — Leitura Espírita premium

Versão para **aprovação**. O site oficial (`/index.html`, `sw.js`, `manifest.webmanifest`) **não foi alterado**.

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

## Para implementar oficialmente (depois da aprovação)

1. Criar o projeto Supabase e rodar `supabase/telemetria.sql`; cadastrar o seu usuário em `admins`.
2. Preencher `endpoint` e `chave` (chave pública) em `src/head.html`.
3. Gerar a versão final com `python3 prototipo/build.py --out . --asset ''` ajustando `proto=False`
   (sem faixa de protótipo, com manifest) e trocar `CACHE` em `sw.js` para forçar a atualização.
4. Rodar os testes novamente.

## Testes

`prototipo/testes/test.js` (Playwright + axe-core): 39 verificações — preservação de dados
(comparando com o site original), todas as funções, recursos novos, telemetria, painel,
responsividade em 360/390/768/1280 px nos 4 temas, acessibilidade WCAG AA e casos-limite.
Resultados das 8 rodadas em `prototipo/relatorio/`.

```
cd prototipo/testes && npm i playwright axe-core && node test.js 9
```
