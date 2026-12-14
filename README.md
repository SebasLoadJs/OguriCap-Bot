<div align="center">
<a href="https://github.com/nyxora-labs"><img alt="Part of Nyxora Labs" src="https://img.shields.io/badge/Part%20of-Nyxora%20Labs-33255d?style=flat-square&logo=github&logoColor=white"></a>

# 🍙 OguriCap Bot

**Un bot para que tu grupo tenga vida propia.**

Plugins de comandos · moderación · descargas · juegos · panel opcional

[Instalar](#-instalación) · [Vincular WhatsApp](#-vincular-whatsapp) · [Administrar](#-administración) · [Ayuda](#-si-algo-falla)
</div>

> [!NOTE]
> Proyecto independiente que utiliza una conexión de WhatsApp Web. No está afiliado con WhatsApp ni Meta.

## ✨ Qué puedes hacer

| Área | Ejemplos |
| :--- | :--- |
| 🛡️ Grupos | Bienvenidas, moderación, permisos y anti-enlaces. |
| 🎮 Comunidad | Juegos, economía, niveles y contenido anime. |
| 🧰 Utilidades | Búsquedas, traducción, letras y descargas. |
| ⚙️ Administración | Plugins, sub-bots, respaldos y panel web opcional. |

Los comandos se organizan en [`plugins/`](plugins/). Su disponibilidad depende de las funciones y proveedores configurados; el bot no necesita el panel web para funcionar.

## 🚀 Instalación

**Necesitas:** Linux de 64 bits o Android con Termux, al menos 2 GB de RAM y conexión a Internet. El instalador prepara Node.js 20+, PostgreSQL y las dependencias necesarias.

```bash
git clone https://github.com/nyxora-labs/OguriCap-Bot.git
cd OguriCap-Bot
bash oguricap.sh
```

1. Elige **[1] Preparar todo automáticamente**. El instalador crea la configuración y pregunta si quieres activar el panel.
2. Cuando termine, vuelve al menú y elige **[3] Iniciar el bot y el panel**.
3. Guarda la contraseña del panel si decidiste activarlo.

También puedes ejecutar `./oguricap.sh install` y `./oguricap.sh start` sin abrir el menú. Para Termux o Docker, sigue las [instrucciones específicas](docs/GUIA_COMPLETA.md#-instalación-automática).

## 🔗 Vincular WhatsApp

Al iniciar por primera vez, elige uno de estos métodos:

- **QR:** WhatsApp → **Dispositivos vinculados** → **Vincular un dispositivo**; escanea el código de la terminal.
- **Código telefónico:** introduce el número con prefijo de país, sin `+`, espacios ni guiones. En WhatsApp elige **Vincular con número de teléfono** e introduce el código.

La sesión se guarda en `Sessions/Principal`. **No subas esa carpeta, `.env`, claves o contraseñas a GitHub.** [Guía de vinculación](docs/GUIA_COMPLETA.md#-conectar-whatsapp).

## 🧭 Administración

```bash
./oguricap.sh doctor   # Diagnóstico del entorno
./oguricap.sh backup   # Respaldo de configuración y sesiones
./oguricap.sh update   # Actualización conservando datos
./oguricap.sh help     # Todas las acciones
```

El panel web es opcional y permite gestionar usuarios, grupos, plugins y actividad. Para acceso remoto, consulta la [guía del panel](docs/GUIA_COMPLETA.md#-panel-web) antes de exponer puertos.

## 🧯 Si algo falla

| Síntoma | Primer paso |
| :--- | :--- |
| No se inicia | Ejecuta `./oguricap.sh doctor` y revisa las dependencias. |
| No aparece el QR | Inicia en una terminal interactiva; evita `NO_PROMPT=1` en el primer enlace. |
| El panel no abre | Comprueba que se habilitó durante la configuración y revisa sus registros. |
| Falló una actualización | Restaura una copia con `./oguricap.sh restore ARCHIVO`. |

Más respuestas en [problemas frecuentes](docs/GUIA_COMPLETA.md#️-problemas-frecuentes). Para reportar un error, abre un [issue](https://github.com/nyxora-labs/OguriCap-Bot/issues) con los pasos y los registros sin datos privados.

## 🤝 Participar

Explora [`plugins/`](plugins/), lee la [guía completa](docs/GUIA_COMPLETA.md) y comparte un cambio pequeño mediante pull request. [Notas de versión](RELEASE_NOTES_v2.1.0.txt) · [Licencia](LICENSE.txt).
