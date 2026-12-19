# Screenshots for the AI persona test

`eval/screens/{ko,ja}/*.png` are what the simulated testers look at when they rate the screens
(`scripts/persona-test.ts`). Regenerate them after UI changes:

```bash
node scripts/screens/mock-ai.mjs 4010 &                      # fake OpenAI, no key needed
rm -f data/gachi.db*
OPENAI_API_KEY=x OPENAI_BASE_URL=http://localhost:4010/v1 ADMIN_PASSWORD=x npx next dev -p 3100 &
node scripts/screens/capture.mjs http://localhost:3100       # needs Playwright + Chromium
```

Stop the dev server before deleting `data/gachi.db` again (a running server keeps the old file open).

The mock also stands in for Gemini and Anthropic, for a dry run of the persona test:

```bash
OPENAI_API_KEY=x OPENAI_BASE_URL=http://localhost:4010/v1 \
GEMINI_API_KEY=x PERSONA_GEMINI_URL=http://localhost:4010 \
ANTHROPIC_API_KEY=x PERSONA_CLAUDE_URL=http://localhost:4010 \
npx tsx scripts/persona-test.ts --personas p1 --questions 1
```
