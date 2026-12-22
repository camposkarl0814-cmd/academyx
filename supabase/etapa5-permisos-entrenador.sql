-- AcademyX · Etapa 5 · Bloque E · Revisión de permisos de servidor para entrenador
-- 1) Métodos de pago y conceptos de pago (montos/precios): solo el administrador los lee.
--    El entrenador nunca ve datos de dinero. Ninguna pantalla del entrenador usa estas tablas.
-- 2) Auditoría: un no administrador solo registra filas a su propio nombre y no marca filas como sensibles.
--    El administrador sigue registrando cualquier fila.
-- 3) Las tablas de dinero (pagos, becas, recordatorios, gastos, otros ingresos, presupuestos,
--    cierres_mensuales) ya tenían RLS solo para administradores; no se tocan.
-- 4) El perfil propio del entrenador ya está protegido por el trigger proteger_perfil
--    (no puede cambiar su rol, estado, categorías, usuario ni correo); no se toca.

-- 1) Quitar la lectura de métodos y conceptos de pago al entrenador
drop policy if exists "metodos_pago_ver" on public.metodos_pago;
drop policy if exists "conceptos_pago_ver" on public.conceptos_pago;

-- 2) Limitar el registro de auditoría de quien no es administrador
drop policy if exists "auditoria_insertar" on public.auditoria;
create policy "auditoria_insertar" on public.auditoria for insert to authenticated
  with check (
    public.es_admin()
    or (
      public.esta_activo()
      and usuario_id = auth.uid()
      and coalesce(sensible, false) = false
    )
  );
