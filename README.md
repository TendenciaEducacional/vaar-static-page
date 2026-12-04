# Simulador VAAR 2027 — Tendência Consultoria Educacional

Site estático (HTML, CSS e JS puro, sem build) para o GitHub Pages.

## O que tem
- **Minha rede**: busca por município, estado ou código IBGE. Mostra a situação, as 5 condicionalidades, o valor estimado, o histórico de 2025 e 2026 e uma comparação de R$ por matrícula com a UF e o Brasil.
- **Diagnóstico**: o que trava os recursos, com o valor de cada ponto, e o "dinheiro na mesa" (a distância até o teto da rede).
- **Simulador**: cenários prontos e ajustes livres (condicionalidades, evolução nos indicadores, pesos, matrículas, total nacional e horizonte em anos).
- **Proposta**: ações da Tendência ligadas ao diagnóstico, com o ganho estimado de cada uma. O botão "Gerar proposta (PDF)" imprime o diagnóstico.
- **Radar de oportunidades**: ranking das redes de uma UF pelo valor que deixam de receber, com exportação em CSV. Para desligar, use `mostrarRadar: false` no `config.js`.
- Link direto para uma rede: `.../#rede=2304236`.

## Atualizar os dados
1. Baixe o `vaar2027_completo.json` atualizado.
2. Rode `python3 scripts/preparar_dados.py caminho/para/vaar2027_completo.json`.
3. Faça commit da pasta `data/` e o push.

## Personalizar
Edite `assets/config.js`. Lá ficam as cores da marca, o contato (WhatsApp, e-mail, site), os textos das ações da proposta e a aba Radar.

## Publicar no GitHub Pages
Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Testar localmente
`python3 -m http.server` na pasta do projeto e abra http://localhost:8000. O site não funciona abrindo o `index.html` direto (file://), porque ele carrega os JSON com fetch.

## Regra de cálculo
Cada parcela = matrículas × peso (de 1 a 2) × valor por matrícula de peso 1 (`meta.por_mat_peso1`). A faixa é de ±10%. O valor só existe se a rede cumprir as 5 condicionalidades e tiver evoluído no indicador da parcela. As estimativas não são valores oficiais.
