<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Recorte account data is persisted in an owner-scoped Cloud workspace with revision checks; browser state is only a transient cache to preserve the existing UI without silent cross-device overwrites.
- Use Cloud Auth for credentials; never store passwords in application state or browser storage.
- Keep the router-derived sitemap inventory explicit on every route; home, login and signup are included, while the authenticated subtree, recovery flows and member portal are excluded; dynamic profiles stay omitted until public server-rendered content is verified. This prevents advertising private or empty pages.
- Use src/lib/seo.ts for the public origin and leaf-only canonical/og:url identities; never add canonicals or share images on parent layouts, because head links concatenate across matches.
- Google site verification belongs in the root server-rendered head so ownership remains verifiable after publication.
- Published builds take public backend config from vite.config.ts defines because .env is not versioned.
