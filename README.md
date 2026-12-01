<div align="center">

# Recorte

### Gestão completa para barbearias e barbeiros autônomos

Agenda, clientes, financeiro e clube de mensalistas em um só lugar, feito para a rotina de quem corta cabelo no Brasil.

**[Ver o app no ar](https://meurecorter.lovable.app)**

</div>

---

## O problema

Muito barbeiro ainda toca o negócio no caderno e no WhatsApp: horário que vira furo, cliente que some, fiado esquecido, mensalista que não paga e nenhuma visão do dinheiro que entra e sai. O Recorte junta isso em um painel simples.

## O que o Recorte faz

| Área | O que resolve |
|---|---|
| **Agenda** | Horários por barbeiro, sem conflito e sem furo |
| **Clientes** | Histórico completo de cada cliente, sempre à mão |
| **Financeiro** | Receitas, despesas, metas e contas a receber num só painel |
| **Clube** | Mensalistas com limite por serviço e cobrança pronta para o WhatsApp |
| **Serviços e planos** | Cadastro de serviços, preços e planos do clube |
| **Página pública** | Link próprio da barbearia (`/b/<slug>`) para o cliente pedir horário |
| **Portal do membro** | Área onde o mensalista acompanha o próprio plano |
| **Assinatura** | Planos do próprio Recorte para o barbeiro, com controle de limites |
| **Superadmin** | Visão de administração com estatísticas da plataforma |

## Stack

- **Front-end:** React 19, TanStack Start e TanStack Router (rotas por arquivo, renderização no servidor), Vite
- **Interface:** Tailwind CSS 4, shadcn/ui e Radix UI, Lucide, Sonner
- **Dados e login:** Supabase (PostgreSQL, Auth, políticas de acesso por linha) e TanStack Query
- **Banco:** migrações com Drizzle ORM (`drizzle/`)
- **Qualidade:** TypeScript, ESLint, Prettier e Vitest
- **Gerenciador de pacotes:** Bun (também funciona com npm)

## Estrutura

```text
src/
  routes/            páginas e rotas (agenda, clientes, clube, financeiro, portal, login...)
  components/        componentes do Recorte e biblioteca de UI
drizzle/             schema e migrações do banco
supabase/            configuração do Supabase
conteudo/            guias de conteúdo e marca (Instagram, vídeos, hashtags)
roadmap.md           o que já foi feito e o que falta
```

## Como rodar localmente

Você precisa de Node.js 20+ (ou Bun) e de um projeto no Supabase.

```bash
git clone https://github.com/wilkerio/meurecorter.git
cd meurecorter
npm install
npm run dev
```

Crie um arquivo `.env` na raiz com a URL e a chave pública do seu projeto Supabase. **Nunca** versione esse arquivo nem a chave de serviço (`service role`).

Outros comandos:

```bash
npm run build     # gera a versão de produção
npm run lint      # verifica o código
npm run test      # roda os testes
npm run format    # formata com o Prettier
```

## Identidade e decisões de produto

- **Visual:** preto (ink) com dourado, a mesma identidade do app e da landing page.
- **Tom:** direto, de barbeiro para barbeiro, sem jargão corporativo.
- **Honestidade:** sem número, depoimento ou prova social inventados.

## Estado do projeto

Em desenvolvimento ativo. A landing page, o SEO e o sitemap já estão no ar. Cadastro, login e o isolamento de dados entre contas estão sendo ligados ao banco (veja o [roadmap](roadmap.md)).

## Autor

**Wilker Júnio**, desenvolvedor Full Stack em Brasília/DF.
[wilkerdigital.com.br](https://wilkerdigital.com.br) · [GitHub](https://github.com/wilkerio) · [LinkedIn](https://www.linkedin.com/in/wilkerjunio)
