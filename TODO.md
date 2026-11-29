# TODO: needs owner input

- [x] **Real products.** "ABC, 123 & Shapes Fun Book" (90 pages) and "Find It! Seek & Find Fun Book" (79 pages), both ages 3–6. Page previews in `public/books/<slug>/` are rendered from your PDFs. To add another book, add an entry to `content/products.json` and its images to `content/images.json`.
- [x] **Prices.** PDF $9.99 each, Club $14.99/month (every PDF now and future, the game and future games).
- [ ] **Print policy.** The copy says "print as many copies as your own family needs" (page 3 of the book says "print extra copies of favorite pages"). Confirm the licence terms.
- [x] **Free sample pack.** `public/samples/tinilearners-free-sample-pack.pdf` holds 5 pages from the book (warm-up lines, A, 1, circle, Draw a Cat). The site offers it straight after sign-up, and n8n emails the link. The link only works once the site is deployed.
- [ ] **Hosting env vars.** Set every value in `.env.example` on the host. The `N8N_WEBHOOK_TOKEN` value is in either n8n workflow's webhook node ("Only run if" option). Without these the form and checkout show email fallbacks.
- [ ] **Stripe.** Add the keys, then create a webhook endpoint at `https://<domain>/api/stripe/webhook` for the 4 events listed in `.env.example`, and copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
- [x] **Book PDFs uploaded** to Supabase `tl-pdfs`. For a new book, upload its PDF there and add a row to `tl_products` (`slug`, `title`, `pdf_path`).
- [x] **Printed books.** Not sold for now; the print option and shipping were removed. The checkout and n8n code can be brought back from git history.
- [x] **Game.** ABC 123 & Shapes is built in at `/play` (first game in each world free) and `/games/abc-123-shapes`. Club members unlock everything with an emailed login link. Its 4 env vars are already set on Netlify.
- [ ] **ElevenLabs licence.** The game's owl voice clips come from ElevenLabs. Selling the game needs a paid ElevenLabs plan that allows commercial use; check your plan.
- [ ] **Cancelling the Club.** There's no self-serve cancel yet; the copy says to email you. Turn on the Stripe customer portal later if you want parents to cancel themselves.
- [ ] **Club new releases.** Members get every PDF that exists when they join. Emailing each new release to active members (`tl_members` where status = 'active') isn't automated yet.
- [ ] **About page.** There's no founder story, because I won't invent one. Send your story or a photo if you want them added.
- [ ] **Logo.** The current one is a generated wordmark (star + "TiniLearners"). Replace it if a real logo is made.
- [ ] **Domain.** The site runs at https://tinilearners.netlify.app (`site.config.json` → `url`). If you add a custom domain in Netlify, update that value too.
- [ ] **Phone, address, hours and social links.** None, by request.
- [ ] **Reviews and testimonials.** None yet. No social proof is shown until real reviews exist.
- [ ] **Images.** The 9 photos live in the public Supabase bucket `tl-site-images`. next/image serves them as WebP/AVIF. Check that the lettering on the book cover reads correctly.
