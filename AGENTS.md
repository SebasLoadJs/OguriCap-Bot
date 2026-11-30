# OguriCap-Bot — Instrucciones de agente

Antes de realizar cambios en este repositorio:

1. Lee [OGURICAP_MASTER_PLAN.md](./OGURICAP_MASTER_PLAN.md), la bitácora [docs/stability-repair-log.md](./docs/stability-repair-log.md) y la matriz de skills en [docs/agent-skills.md](./docs/agent-skills.md).
2. Comprueba el estado real de Git (`git status --short`, `git branch --show-current`, `git log -10 --oneline`) y trabaja sobre `dev` (o ramas de reparación basadas en `dev`).
3. **Reglas no negociables:**
   - Nunca hacer merge a `main`, publicar release, desplegar en producción ni usar `force-push` sin autorización explícita del propietario.
   - Nunca exponer, copiar ni registrar tokens, QR reales, códigos de pairing, claves JWT, `.env`, credenciales de sesión ni datos personales.
   - Conservar sesiones y datos existentes; usar fixtures sintéticos y entornos aislados para pruebas.
   - Conservar el pairing personalizado de ocho caracteres y la alternativa QR.
   - Verificar cada cambio con pruebas reales y reproducibles (`npm test`, checks de sintaxis y build del panel) antes de declarar un resultado como `VALIDADO`.
4. **Skills del proyecto:** Las skills multiplataforma están instaladas en `.agents/skills/` y fijadas por SHA en `skills-lock.json`. Si tu CLI no las carga automáticamente, lee explícitamente los `SKILL.md` asignados a la fase actual antes de editar código.
