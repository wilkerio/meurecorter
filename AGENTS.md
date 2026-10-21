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
