<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- User data (profile, plan, logs, measurements) is read and written from the browser Supabase client under RLS, through query options in `src/lib/data.ts`. Why: every table is owner-scoped, so no server hop is needed.
- The AI coach runs only on the server with the Lovable AI Gateway SDK: `/api/chat` streams to the web chat and the `sendCoachMessage` operation answers the phone (`src/lib/coach-reply.server.ts`); both share the context, instructions and plan tools in `src/lib/coach.server.ts` and act with the caller's own token. Why: keeps the key server-side and RLS in force, and one coach for both apps.
- The exercise library is a fixed list in `src/lib/exercises.ts`; plan rows store its `slug`. Why: alternatives and coach tools resolve exercises by slug.
- The starting plan comes from the pure function `generatePlan` in `src/lib/workout-generator.ts`, covered by `src/test/workout-generator.test.ts`.
- UI copy is Brazilian Portuguese; the app has one dark theme defined in `src/styles.css`.
- The phone app lives in `expo/` (Expo Router, NativeWind) and shares accounts and data with the web app. It reads and writes only through the zod operations under `src/routes/api/public/` (schemas in `src/lib/api-schemas/`), called via the generated `expo/lib/api.gen.ts`. Why: installed builds keep calling the contract they shipped with.
- The phone app is dark in both appearances and gates every screen behind `AccountGate` (signed in and onboarded). Why: one brand theme, and no screen works without the account's data.
