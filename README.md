# Relay do Soninho

<p align="center">
  <img alt="Versão 1.0.0" src="https://img.shields.io/badge/vers%C3%A3o-1.0.0-blue">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-green">
  <img alt="Desenvolvido com IA" src="https://img.shields.io/badge/desenvolvido%20com-IA-8A2BE2">
</p>

Worker da Cloudflare que junta dois telemóveis com o Soninho (intercomunicador de bebé) quando não conseguem falar diretamente.
Só reencaminha dados já cifrados entre eles: não vê o código de emparelhamento, o som nem a imagem, e não guarda nada.

## Instalar pelo telemóvel

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ToshGate/soninho-relay)

1. Carrega no botão e entra na tua conta Cloudflare.
2. Em `ACCESS_KEY`, inventa uma chave com 12 ou mais caracteres, sem espaços nem acentos. Guarda-a; não a publiques.
3. Instala e copia o endereço `….workers.dev`.
4. Abre esse endereço: deve aparecer «Relay do Soninho a funcionar.»
5. No Soninho do telemóvel dos pais (1.12 ou superior): Definições → Relay. Escreve o endereço e a mesma chave.
6. Liga os dois telemóveis uma vez na mesma rede, para o do bebé receber a configuração.

## Instalar pelo computador

```
npm install
npx wrangler login
npm run deploy
npx wrangler secret put ACCESS_KEY
```

## Limites

Funciona no plano gratuito (Workers e Durable Objects). Ao atingir o limite diário, pode deixar de responder até às 00:00 UTC.
A estimativa é de cerca de 19 horas por dia com um telemóvel dos pais ligado pelo relay, ou metade com dois.

Precisa de Internet nos dois telemóveis. Não substitui a vigilância de um adulto.

## Testar

Cria `.dev.vars` com `ACCESS_KEY=chave-de-teste-123`, corre `npx wrangler dev --port 8799` e, noutra janela, `npm test`.

## Licença

[MIT](LICENSE). Desenvolvido com a ajuda de IA.
