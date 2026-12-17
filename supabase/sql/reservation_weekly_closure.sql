-- Effective from 2026-11-22. Existing bookings are retained.
CREATE OR REPLACE FUNCTION public.enforce_reservation_weekly_closure()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
  -- Status, notes and table updates on existing bookings remain possible.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.reservation_date IS NOT DISTINCT FROM OLD.reservation_date
       AND NEW.reservation_time IS NOT DISTINCT FROM OLD.reservation_time THEN
      RETURN NEW;
    END IF;
  END IF;

  -- One-off bridge-week schedule. Keep the two services separate.
  IF NEW.reservation_date IN (DATE '2026-12-06', DATE '2026-12-07', DATE '2026-12-08', DATE '2026-12-09') THEN
    IF NEW.reservation_date <> DATE '2026-12-09'
       AND ((NEW.reservation_time >= TIME '12:30' AND NEW.reservation_time <= TIME '15:15')
         OR (NEW.reservation_date IN (DATE '2026-12-06', DATE '2026-12-07')
           AND NEW.reservation_time >= TIME '19:30' AND NEW.reservation_time <= TIME '22:30'))
       AND EXTRACT(MINUTE FROM NEW.reservation_time)::integer % 15 = 0
       AND EXTRACT(SECOND FROM NEW.reservation_time) = 0 THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION USING ERRCODE = '23514',
      MESSAGE = 'Horario excepcional del 6 al 9 de diciembre: selecciona un horario disponible. El 8 solo almuerzo y el 9 cerrado.';
  END IF;

  -- Christmas and Reyes exceptions, Atlantic/Canary. Existing bookings are kept.
  IF NEW.reservation_date IN (DATE '2026-12-21', DATE '2026-12-28', DATE '2027-01-04') THEN
    IF ((NEW.reservation_time BETWEEN TIME '12:30' AND TIME '15:15')
        OR (NEW.reservation_time BETWEEN TIME '19:30' AND TIME '22:30'))
       AND EXTRACT(MINUTE FROM NEW.reservation_time)::integer % 15 = 0
       AND EXTRACT(SECOND FROM NEW.reservation_time) = 0 THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Horario festivo: selecciona un horario de almuerzo o cena.';
  END IF;

  IF NEW.reservation_date IN (DATE '2026-12-25', DATE '2027-01-01', DATE '2027-01-07') THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Restaurante cerrado en esta fecha.';
  END IF;

  IF NEW.reservation_date IN (DATE '2026-12-24', DATE '2026-12-31', DATE '2027-01-06') THEN
    IF NEW.reservation_time BETWEEN TIME '13:00' AND TIME '16:45'
       AND EXTRACT(MINUTE FROM NEW.reservation_time)::integer % 15 = 0
       AND EXTRACT(SECOND FROM NEW.reservation_time) = 0 THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Horario festivo: solo almuerzo de 13:00 a 17:00.';
  END IF;

  IF NEW.reservation_date >= DATE '2026-11-22'
     AND (EXTRACT(DOW FROM NEW.reservation_date) = 1
       OR (EXTRACT(DOW FROM NEW.reservation_date) = 0
         AND NEW.reservation_time >= TIME '17:00')) THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      MESSAGE = 'El restaurante cierra los domingos por la noche y los lunes desde el 22/11/2026. Selecciona otro servicio.';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.enforce_reservation_weekly_closure() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS reservations_weekly_closure ON public.reservations;
CREATE TRIGGER reservations_weekly_closure
BEFORE INSERT OR UPDATE OF reservation_date, reservation_time ON public.reservations
FOR EACH ROW EXECUTE FUNCTION public.enforce_reservation_weekly_closure();
