# December 6–9, 2026 schedule exceptions

Sunday December 6 and Monday December 7: lunch 12:30–15:30, dinner 19:30–22:45.
Tuesday December 8: lunch only. Wednesday December 9: closed.
Online last arrivals remain 15:15 / 22:30. No continuous afternoon service.
Normal weekly schedule resumes December 10; Christmas/New Year exceptions unchanged.

Dated service overrides are shared by the public form, assistant, manager slot groups and current-service windows. A four-language notice in Home and booking form, plus the assistant's hours response, disappears after December 9 (Atlantic/Canary date). Restaurant knowledge also records dated services separately from the weekly schedule.

Supabase migration reservation_december_bridge_week_exceptions applied December 4. Updated canonical SQL: supabase/sql/reservation_weekly_closure.sql. The existing trigger allows December 6/7 opening, blocks December 8 evening and all December 9, and retains weekly closures for other dates. Existing reservation rows and contact details are not modified; no messages sent.

Validation: booking-calendar tests and service-window/group checks passed in JS. SQL trigger tests use a temporary table and rollback, covering open services, afternoon gap, cutoff times, normal week restoration, existing status updates and rescheduling.

Initial active-booking check found no rows for December 8 evening or December 9. Repeat at release if necessary.

Rollback: restore the previous SQL function definition and revert this commit. No customer data cleanup is required.
