# Wraeclast Race Monitor

Monitor independente de Path of Exile 2 para a corrida ao nível 100 em Conquerors of Wraeclast. A interface está em português e funciona em GitHub Pages.

## Recursos

- XP dos dez primeiros, gráfico interativo, busca, ordenação, ritmo, previsão e exportação CSV.
- Filtro por nível 100 ou abaixo de 100 em cada liga. A previsão usa o intervalo real entre amostras e sinaliza ausência de ganho ou histórico.
- Seletores independentes de HC SSF e Softcore nas áreas de corrida e builds.
- Links e status ao vivo/offline da Twitch em HC SSF e Softcore, quando a conta da ladder possui um canal vinculado. Contas sem vínculo exibem uma busca manual.
- Interface em português e inglês com preferência salva no navegador.
- Builds com posição, conta, personagem, classe, habilidade, DPS observado e link para o poe.ninja.
- Histórico de DPS com registros manuais locais, importação JSON e exportação CSV.
- Coleta das ladders a cada dez minutos pelo GitHub Actions, com até sete dias de histórico.

Os horários do GitHub Actions são de melhor esforço e podem sofrer atrasos. O botão de atualização da página lê os dados publicados mais recentes. As previsões pressupõem ritmo constante.

## Status da Twitch

O workflow verifica canais visíveis pela [DecAPI](https://docs.decapi.me/) quando não há credenciais Twitch configuradas. Se os segredos de Actions `TWITCH_CLIENT_ID` e `TWITCH_CLIENT_SECRET` estiverem disponíveis, o workflow usa a [API oficial da Twitch](https://dev.twitch.tv/docs/api/reference/#get-streams). Os segredos ficam no servidor do GitHub Actions.

Quando os dados publicados têm mais de 15 minutos, o navegador consulta a DecAPI para os canais exibidos, sem enviar credenciais. Falhas e dados antigos aparecem como status indisponível ou desatualizado. A DecAPI pode usar cache. Canais não vinculados à conta na ladder permanecem sem identificação confirmada.

## DPS

O poe.ninja não disponibiliza sua API de builds para uso de terceiros. A aplicação não consulta esses endpoints. Consulte a [política da API](https://poe.ninja/docs/api). Os links abrem as páginas públicas para conferência do DPS.

Os registros manuais e importados na interface ficam no armazenamento local do navegador. Para compartilhar registros, edite `site/data/builds.json`. Para coleta automática de uma fonte autorizada, configure o segredo de Actions `DPS_FEED_URL` com uma URL HTTPS. O workflow verifica a fonte aproximadamente a cada hora e guarda até 5.000 observações por liga. Não inclua credenciais no JSON publicado. O segredo não é enviado ao navegador.

O formato da fonte pode ser um objeto com listas `hcssf` e `softcore`, ou um objeto com `league` e `builds`. Cada registro contém `character`, `account`, `skill`, `dps`, `observedAt` em ISO 8601 e, opcionalmente, `url` do poe.ninja. Use os nomes completos das ligas descritos em `scripts/collect-dps.mjs` ou os identificadores `hcssf` e `softcore`.

## Desenvolvimento

Requer Node.js 24 ou posterior. Execute `node scripts/collect.mjs` para coletar as ladders. Sirva a pasta `site` com um servidor HTTP local. Por exemplo, `python -m http.server 8000 --directory site`.

O workflow `.github/workflows/publish.yml` publica a pasta `site` no GitHub Pages. Em Settings → Pages, selecione GitHub Actions como origem. O workflow precisa de permissão para gravar conteúdo no repositório.

## Créditos

Design inspirado em [rakas7/poe2-race](https://rakas7.github.io/poe2-race/). Dados de XP provenientes da [ladder oficial](https://pathofexile2.com/ladder/HC%20SSF%20Conquerors%20of%20Wraeclast). Fontes Cinzel e Inter distribuídas com suas licenças em `site/fonts`. Path of Exile é propriedade da Grinding Gear Games. Este projeto é independente.
