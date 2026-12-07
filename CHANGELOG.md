# Changelog — Rende.cozinha

## 3.0 — Rende.cozinha

Base: versão 2.7.0 (fonte e build conferidos: o fonte recompilado gerava exatamente o mesmo app publicado).

### Nome e identidade
- O app passa a se chamar **Rende.cozinha** (ecossistema Rende). Logotipo, título da página, nome no Android, convites, lista do WhatsApp, avisos e pedidos à IA foram atualizados.
- Ícone novo do app instalado: o prato de cerâmica do logotipo sobre o barro, com costura tracejada. Já vem pronto para o recorte do Android.
- No celular, o logotipo e o seletor "quem está usando" ficaram um pouco menores para caber o nome mais longo.

### Correções
- **Foco do mês não aparecia.** A tela Início só lia as etiquetas livres e mostrava "defina na aba Casa" mesmo com Objetivos do mês escolhidos. Agora objetivos e etiquetas aparecem juntos:
  - no Início;
  - no cabeçalho "Nossa casa" (que antes não mostrava foco nenhum);
  - na Cozinha, inclusive sem restrições alimentares;
  - nos pedidos à IA.
- **Receitas ignoravam os objetivos.** A ordem da Cozinha só reagia a etiquetas antigas que nem existem mais na tela. Agora "Desperdício zero", "Economia e rendimento", "Praticidade" e "Comida de verdade" também pesam.
- **Ciclo de compras na família.** A frequência escolhida num celular podia ser desfeita pela cópia da família. Agora vence a mudança mais recente.
- **Reenvio sem fim.** A sincronização ganhou uma trava contra ida e volta sem fim: no máximo 3 reenvios seguidos.
- **Boas-vindas.** O perfil criado nas boas-vindas não levava a lista de objetivos do mês.
- **Permissões.**
  - "Registrar item faltante" agora exige a permissão de conferir, a mesma regra da baixa rápida.
  - Trocar a frequência do ciclo pede a permissão de compras; antes pedia a de notas fiscais.
- **Baixa rápida.** Itens em g ou ml desciam 1 g ou 1 ml por toque. Agora descem 50.
- **Cópia de segurança.**
  - O arquivo agora se chama `rende-cozinha-backup-AAAA-MM-DD.json` (antes era sempre `database.json`).
  - O link do arquivo é liberado alguns segundos depois do clique, para não falhar em celulares mais lentos.
  - Restaurar uma cópia não desconecta mais o aparelho da família.
- **Backups antigos ou editados.** Itens vazios ou quebrados são descartados, e números salvos como texto (ex.: "2,5") viram número.
- Aviso antigo "enviado para Mercado & Scanner" corrigido para "Lista & Mercado".
- `index.html`: o bloco de estilos e o Tailwind estavam repetidos 4 vezes no cabeçalho. Agora aparecem uma vez só.
- Ícones importados e não usados foram removidos do fonte.

### Conferido sem mudanças
- As fórmulas abaixo foram testadas com datas fixas e bateram com as contas feitas à mão:
  - ciclo de compras (avanço, troca de frequência e orçamento proporcional);
  - desempenho do ciclo;
  - previsão do que sobra até a próxima ida;
  - média do botijão de gás;
  - normalização de backups antigos.
- As 5 abas renderizam sem erro em 4 situações: dados de exemplo, casa vazia, só objetivos e backup antigo. Nenhum "NaN" ou "undefined" aparece na tela.

### Mantido de propósito
Chave dos dados (`mercadofamilia_v2_db`), `com.rende.app`, link do convite e `X-Rende-Codigo`, para ninguém perder dados nem a família conectada.
