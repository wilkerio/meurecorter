# Sistema de conteúdo — Recorte

Pipeline ponta a ponta: ideia → roteiro → produção → publicação → medição. Objetivo não é postar por postar, é **atrair + fazer desejar** o Recorte antes de pedir pra agir (ver funil em [CLAUDE.md](CLAUDE.md)).

## As peças e quem faz o quê

| Etapa | Ferramenta | Papel |
|---|---|---|
| Pesquisa de dor/tópico | Esta sessão (Claude) | Minerar dor real do barbeiro, formato que converte (`viral-reverse-engineering`, pesquisa web) |
| Roteiro/hook/copy | Esta sessão + `copy-conversao-ptbr` | Texto do vídeo, legenda, CTA |
| Efeito sonoro pontual | ElevenLabs (`sound-effects`, chave já no `.env`) | Whoosh, ding, impacto — não narração nem trilha |
| Produção visual (motion/vídeo renderizado) | **Manus** | Gera o vídeo final a partir do roteiro + direção de arte (identidade ink+dourado) |
| Áudio em trend (música) | Manual (celular, aba Reels/TikTok) | Escolher som em alta no momento — sem API confiável pra isso |
| Hashtag/keyword | `hashtags.md` | Keyword real na legenda/tela/áudio + 3-5 tags rotativas |
| Publicação | Você (ou integração futura) | Publicar no momento certo, acompanhar comentários |
| Medição | Você (Insights nativo do Instagram) | Visualizações, retenção por slide/segundo, salvamentos, comentários — ajusta o próximo roteiro |

## Fluxo de trabalho (repetível, 1 vídeo por vez)

1. **Escolher a dor** — 1 tópico por vídeo, direto do funil de dor real (caderno, fiado, cliente que some, Clube sem controle). Nunca misturar 2 dores num vídeo.
2. **Escrever o roteiro** — seguir estrutura de `videos.md` (hook 0-3s → agitação → solução → CTA). Eu escrevo isso nessa sessão.
3. **Gerar efeito sonoro** (se o roteiro pedir) — eu chamo a skill ElevenLabs sound-effects com a chave do `.env`.
4. **Mandar pro Manus** — roteiro completo + direção de arte (preto/ink + dourado, mesma identidade da landing) + efeito sonoro gerado, pra Manus renderizar o vídeo final.
5. **Escolher áudio em trend** — manual, feito na hora de publicar (áudio trend muda rápido, não dá pra prever com antecedência).
6. **Legenda + hashtag** — aplicar `hashtags.md`: keyword nas primeiras 80 char, 3-5 tags rotacionadas, CTA repetido.
7. **Publicar e medir** — depois de 48h, olhar retenção e salvamentos. Isso vira input pro próximo roteiro (o que prendeu, o que não prendeu).

## Cadência sugerida
- **1-2 vídeos por semana** de qualidade > vídeo diário genérico. Cada vídeo ataca 1 dor específica.
- Reciclagem: se um vídeo performar bem, gerar variação (mesma estrutura, dor diferente) em vez de inventar formato novo toda vez.

## Regras inegociáveis (de todo o conjunto `conteudo/`)
- Nunca número/estatística/depoimento inventado.
- Produto real aparece em algum momento (não só motion abstrato).
- CTA único por peça, nomeia o resultado.
- Identidade visual preto+dourado consistente com o app.

## Pendências pra fechar o sistema
- [ ] Confirmar com você: Manus recebe roteiro + brief de arte e devolve vídeo renderizado pronto, ou só gera clipes/imagens que precisam de edição depois (CapCut)?
- [ ] Definir dia/horário fixo de publicação (consistência pesa pro algoritmo)
- [ ] Depois do 3º-4º vídeo, revisar métricas reais e ajustar este documento (não é estático)
