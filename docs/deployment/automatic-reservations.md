# Current release: automatic confirmation without email

User approved publishing without email on December 5. The popup shows the booking summary and Close only. Public form, assistant and knowledge text no longer offer an email copy. The email action returns 503 deliberately, even if a secret is configured later. Gmail integration must be explicitly re-enabled and tested before restoring the button.

Deploy reservation-booking and reservation-telegram-notify, then merge PR #53. Existing reservations remain unchanged. The service-only create RPC and private receipts are already deployed. No email credential is required for this release.

The following documents the staged future email implementation; its email-release checklist does not block this no-email release.

# Automatic website reservations

Form and assistant now call `reservation-booking`, which validates the shared calendar and uses a service-only atomic RPC. New records have status and reservation_status `confirmed`, service_status `not_arrived`, and confirmed_at set. Existing bookings and legacy insert permissions are unchanged. No service-wide cover ceiling is used; the existing 1–20 guests per individual booking range remains. Manual slot blocks and dated closures are enforced.

The success dialog offers Close or Send details. Email is optional and separate from creating the booking. It sends a plain-text copy from nonnaangelatenerife@gmail.com to the address entered in the dialog. Only the opaque 256-bit capability for that booking can request a copy; only its hash is stored. The capability expires for email after 24 hours, one recipient is allowed, and at most three delivery attempts with a two-minute cooldown are allowed. No public receipt reads or email RPC execution are granted. A failed email does not cancel the booking.

Telegram uses the existing function, token, chat, message fields and Manager button. Only the status line changes to automatically confirmed for new confirmed records. Its server-side claim prevents duplicate notifications on create retries. Like the previous implementation, notification failure does not invalidate a saved booking; delivery errors are logged. A Telegram timeout can require manual investigation. Gmail SMTP delivery is not exactly-once if delivery succeeds but persisting the sent marker fails; the email claim limits retry frequency and attempts.

## Release checklist
1. Apply `20261205111705_automatic_reservation_receipts.sql` (already applied in production on December 5).
2. Deploy reservation-booking with all files in its directory, deno.json, and JWT verification enabled (already deployed; no frontend traffic until release).
3. In the Google account nonnaangelatenerife@gmail.com, enable two-step verification and create an app password named Nonna Angela Reservations. Store the generated value only in Supabase Edge Function Secrets as `RESERVATION_GMAIL_APP_PASSWORD`. Do not commit it or put it in chat.
4. Test sending with the account owner's chosen test recipient, then verify actual delivery.
5. Deploy reservation-telegram-notify (status-text change only), merge the PR and verify the production form and assistant.
6. Check one newly created confirmed reservation and its Telegram notification. Cancel only explicitly identified test bookings through the normal staff interface.

The site remains on the existing flow until release. Do not publish a non-working Send details option.

## Validation
262 automated tests passed (6 existing TODOs). New tests cover calendar parity, special closures, validation, private permissions, atomic/idempotent create, >50 covers allowed, manual block rejection, email claim concurrency/recipient binding, and localized receipt text. Production RPC creation and idempotency were checked in a rolled-back transaction. SMTP credentials and end-to-end Gmail delivery are still required.

## Calendar maintenance
Keep `supabase/functions/reservation-booking/schedule.js` byte-for-byte identical to `src/lib/scheduleExceptions.js`; the parity test prevents drift. Deploy the Edge Function whenever changing calendar rules.

## Rollback
Revert the frontend PR to restore pending inserts. New confirmed bookings must retain their current status; do not bulk reset them. The added receipt table and service-only RPCs can remain unused. No existing records are migrated.
