# Agent Skills multiplataforma — OguriCap-Bot

Registro de preparación y portabilidad de skills (Fase -1 de [OGURICAP_MASTER_PLAN.md](../OGURICAP_MASTER_PLAN.md)).

## Entorno verificado

- **CLI activo probado:** Antigravity CLI (`agy` `1.5.20`)
- **Otros CLIs detectados en host:** `codex` (`codex-cli 0.172.0`), `claude`, `opencode` (`gemini` CLI no instalado en este host)
- **Sistema operativo:** Linux `6.8.0-147-generic` (`x86_64`)
- **Tooling Node/npm en host:** Node `v24.22.3`, npm `11.19.1` (el runtime de CI del bot usa Node `20` en `.github/workflows/ci.yml`; no se modificó `package.json` ni la versión objetivo del bot)
- **Instalador utilizado:** `npx skills` (`1.9.1`), alcance de proyecto (`.agents/skills/` + `skills-lock.json`), sin `-g` y sin `--all`

## Orígenes, revisiones fijadas y licencias

| Origen | Revisión (SHA) | Licencia declarada | Skills instaladas |
|---|---|---|---|
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | MIT | `using-superpowers`, `systematic-debugging`, `verification-before-completion`, `test-driven-development`, `writing-plans`, `executing-plans`, `requesting-code-review` |
| `wshobson/agents` | `c96b5f6552dba32e4492307493ee613581430715` | MIT | `nodejs-backend-patterns`, `modern-javascript-patterns`, `dependency-upgrade`, `auth-implementation-patterns`, `e2e-testing-patterns` |
| `affaan-m/ECC` | `4adeee6732a12d1540f49a4d50a38ce8c97f9a53` | MIT | `security-review`, `search-first` |
| `supabase/agent-skills` | `c9be0e931b7930f7d02126d04774d904c381e7d7` | MIT | `supabase-postgres-best-practices` |
| `vercel-labs/agent-skills` | `5a37a6329fbad3666c3207392a6a7c0110e92efb` | `MIT` en frontmatter de `vercel-react-best-practices` (sin SPDX raíz detectado por GitHub API) | `vercel-react-best-practices`, `web-design-guidelines` |

## Inventario instalado en `.agents/skills/`

Todas las skills se copiaron a `./.agents/skills/<nombre>/SKILL.md` (ruta universal compartida por Antigravity CLI, Gemini CLI, Codex y OpenCode) y quedaron registradas en [skills-lock.json](../skills-lock.json).

| Nombre declarado (`name` en frontmatter) | Ruta | Origen |
|---|---|---|
| `using-superpowers` | `.agents/skills/using-superpowers/SKILL.md` | `obra/superpowers` |
| `systematic-debugging` | `.agents/skills/systematic-debugging/SKILL.md` | `obra/superpowers` |
| `verification-before-completion` | `.agents/skills/verification-before-completion/SKILL.md` | `obra/superpowers` |
| `test-driven-development` | `.agents/skills/test-driven-development/SKILL.md` | `obra/superpowers` |
| `writing-plans` | `.agents/skills/writing-plans/SKILL.md` | `obra/superpowers` |
| `executing-plans` | `.agents/skills/executing-plans/SKILL.md` | `obra/superpowers` |
| `requesting-code-review` | `.agents/skills/requesting-code-review/SKILL.md` | `obra/superpowers` |
| `nodejs-backend-patterns` | `.agents/skills/nodejs-backend-patterns/SKILL.md` | `wshobson/agents` |
| `modern-javascript-patterns` | `.agents/skills/modern-javascript-patterns/SKILL.md` | `wshobson/agents` |
| `dependency-upgrade` | `.agents/skills/dependency-upgrade/SKILL.md` | `wshobson/agents` |
| `auth-implementation-patterns` | `.agents/skills/auth-implementation-patterns/SKILL.md` | `wshobson/agents` |
| `e2e-testing-patterns` | `.agents/skills/e2e-testing-patterns/SKILL.md` | `wshobson/agents` |
| `security-review` | `.agents/skills/security-review/SKILL.md` | `affaan-m/ECC` |
| `search-first` | `.agents/skills/search-first/SKILL.md` | `affaan-m/ECC` |
| `supabase-postgres-best-practices` | `.agents/skills/supabase-postgres-best-practices/SKILL.md` | `supabase/agent-skills` |
| `vercel-react-best-practices` | `.agents/skills/vercel-react-best-practices/SKILL.md` | `vercel-labs/agent-skills` |
| `web-design-guidelines` | `.agents/skills/web-design-guidelines/SKILL.md` | `vercel-labs/agent-skills` |

## Comandos de instalación reproducibles (referencia)

```bash
npx --yes skills add obra/superpowers@22f0b463e7a5e579904dd6211a520321035526f7 --skill using-superpowers --skill systematic-debugging --skill verification-before-completion --skill test-driven-development --skill writing-plans --skill executing-plans --skill requesting-code-review -a antigravity -a gemini-cli -a codex -y
npx --yes skills add wshobson/agents@c96b5f6552dba32e4492307493ee613581430715 --skill nodejs-backend-patterns --skill modern-javascript-patterns --skill dependency-upgrade --skill auth-implementation-patterns --skill e2e-testing-patterns -a antigravity -a gemini-cli -a codex -y
npx --yes skills add affaan-m/ECC@4adeee6732a12d1540f49a4d50a38ce8c97f9a53 --skill security-review --skill search-first -a antigravity -a gemini-cli -a codex -y
npx --yes skills add supabase/agent-skills@c9be0e931b7930f7d02126d04774d904c381e7d7 --skill supabase-postgres-best-practices -a antigravity -a gemini-cli -a codex -y
npx --yes skills add vercel-labs/agent-skills@5a37a6329fbad3666c3207392a6a7c0110e92efb --skill vercel-react-best-practices --skill web-design-guidelines -a antigravity -a gemini-cli -a codex -y
```

## Matriz de skills por fase

| Fase | Skills obligatorias |
|---|---|
| -1 Preparación | `using-superpowers`, `search-first`, `verification-before-completion` |
| 0 Baseline/CI | `systematic-debugging`, `search-first`, `verification-before-completion` |
| 1 Reparaciones heredadas | `systematic-debugging`, `test-driven-development`, `nodejs-backend-patterns`, `requesting-code-review` |
| 2 Ciclo de vida y shutdown | `nodejs-backend-patterns`, `modern-javascript-patterns`, `test-driven-development`, `systematic-debugging` |
| 3 Seguridad y persistencia | `security-review`, `auth-implementation-patterns`, `supabase-postgres-best-practices`, `dependency-upgrade` |
| 4 Comandos y funcionalidades | `search-first`, `systematic-debugging`, `modern-javascript-patterns`, `test-driven-development` |
| 5 Rendimiento | `nodejs-backend-patterns`, `supabase-postgres-best-practices`, `systematic-debugging` |
| 6 Baileys | `search-first`, `dependency-upgrade`, `security-review`, `test-driven-development` |
| 7 Panel web | `vercel-react-best-practices`, `web-design-guidelines`, `e2e-testing-patterns`, `auth-implementation-patterns` |
| 8 Release | `verification-before-completion`, `requesting-code-review`, `security-review`, `e2e-testing-patterns` |

## Limitaciones y notas de portabilidad

- `gemini` CLI no está instalado en este host, por lo que no se ejecutó `gemini skills list` ni se probó la recarga nativa de Gemini CLI.
- No todos los CLI comparten hooks o subagentes nativos; en entornos sin carga nativa de `.agents/skills/`, el agente debe leer explícitamente los `SKILL.md` requeridos (en Antigravity CLI, `using-superpowers/references/antigravity-tools.md` mapea subagentes a `invoke_subagent`).
- Los ejemplos de las skills (Jest, TypeScript en backend o Supabase gestionado) deben adaptarse al stack real del repositorio: `node:test`, Node.js ESM, PostgreSQL directo (`pg`) y Next.js 14 en `frontend-next/`.
