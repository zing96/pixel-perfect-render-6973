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

- Private server functions use requireRecordAuth and its fresh publishable-key client; RLS membership limits records without a service credential.
- Resolve server database credentials at call time, preferring SUPABASE_* then runtime VITE_* then build-time VITE_*; Netlify may only supply publishable keys.
- Keep protected content under the pathless _authenticated layout while preserving existing URLs; never fetch patient data from public loaders.
- Use patient_access as a read-only household membership/invitation table; clients cannot grant themselves record access.
- Load the Netlify adapter only when NETLIFY=true, so the editor runtime keeps its supported adapter.
