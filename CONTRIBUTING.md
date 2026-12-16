# Contributing to DOTIFY STUDIO

[Try the editor](https://dotify-studio.vercel.app/studio) or run it locally with Node.js 24. No credentials are required.

```sh
git clone https://github.com/ismail-code-ai/dotify-studio.git
cd dotify-studio
npm ci
npm run dev
```

Open http://localhost:3000/studio. If you plan to submit a change, use a branch in your fork.

## Report a reproducible bug

[Open an issue](https://github.com/ismail-code-ai/dotify-studio/issues/new) with the browser, OS, viewport, steps, expected result and actual result. Use a bundled sample when possible. Remove personal data from screenshots and examples. For sensitive reports, follow [SECURITY.md](SECURITY.md).

## Submit a change

1. Read [the architecture notes](ARCHITECTURE.md). Keep imports and rendering local. Preserve keyboard navigation, reduced motion, Arabic text shaping and right-to-left layout.
2. Add a focused regression test. For visual changes include before and after captures and identify the browser and viewport.
3. Run the checks below. Report any skips or failures in the pull request. Distinguish WebKit emulation from testing on a physical iPhone.
4. Open a pull request against main with a short summary, test results and any remaining limitations. Include source and license details for new assets.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium webkit
npm run test:e2e
```

Submit only code you are authorized to share under the [project license](LICENSE). Preserve [third-party notices](THIRD_PARTY_NOTICES.md).
