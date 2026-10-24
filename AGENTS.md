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
- Keep the router-derived sitemap inventory explicit on every route; the authenticated subtree and account flows are excluded, and dynamic profile pages stay omitted until public crawlable content is verified. This prevents exposing private surfaces or advertising empty pages.
- Google site verification belongs in the root server-rendered head so ownership remains verifiable after publication.
