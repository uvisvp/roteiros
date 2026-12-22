#!/usr/bin/env bash
# Remonta o index.html na ordem em que os scripts de empacotamento dependem uns dos outros.
# Idempotente: rodar duas vezes deve dar o mesmo md5. Não rodar durante a suíte de ponta a ponta.
# Uso: bash scripts/repack-cadeia.sh
set -e
cd "$(dirname "$0")/.."
export PACOTE_ABERTO=1 # os passos trabalham com os blocos abertos; o último (repack-pacote) comprime tudo junto
node scripts/repack-drogaria-recursos.cjs >/dev/null
node scripts/repack-padrao-rolagem.cjs >/dev/null
for s in academia vacina eac medicamentos estetica campo medicamentos-auditoria transporte imagem alimentos-cnpj central pontos redacao sem-alertas ifa-irregulares produtos-citacoes produtos-relatorio atacadista-citacoes atacadista-relatorio projeto-fisico padronizacao legis-resolvedor atacadista-modelos assistenciais-revisao assistenciais-repeticao assistenciais-vigente respostas-simnao alimentos-setores produtos-sugestoes odontologia-perfil odontologia-legal assistenciais-perfil legislacao-conferencia citacoes-ordem produtos-trilhas odontologia-emissao alimentos-emissao cobertura odontologia-saidas ficha-alimentos campo-uso alimentos-frontal rotulagem rotulo-ocr offline infracoes-saida data-local inspecoes-salvas retorno roteiro-corrido base-gz pacote; do
  node scripts/repack-$s.cjs >/dev/null
done
md5sum index.html
