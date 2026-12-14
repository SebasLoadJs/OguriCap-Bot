<div align="center">

<a href="https://github.com/nyxora-labs"><img src="https://img.shields.io/badge/PART%20OF-NYXORA%20LABS-34285c?style=for-the-badge&logo=github&logoColor=c7b9ff" alt="Part of Nyxora Labs"></a>

# 🌟 OguriCap Bot

### Un bot modular de WhatsApp para comunidades, con plugins y panel web.

[Instalar](#-instalación-rápida) · [Guía completa](docs/GUIA_COMPLETA.md) · [Reportar un problema](https://github.com/nyxora-labs/OguriCap-Bot/issues)

</div>

---

OguriCap reúne herramientas para grupos de WhatsApp en un bot configurable: moderación, utilidades, descargas, juegos y administración. Puedes instalarlo en Linux o Termux y activar el panel web durante la configuración.

## ✦ Lo que encontrarás

- **Plugins** para organizar comandos y funciones.
- **Administración de grupos** con herramientas de moderación y bienvenida.
- **Panel web opcional** para gestionar actividad, usuarios y plugins.
- **Persistencia con PostgreSQL** y sub-bots.
- **Instalación guiada** para Linux y Termux.

> OguriCap es un proyecto independiente y no está afiliado con WhatsApp ni Meta. Protege los datos de las personas y no publiques tus sesiones ni secretos.

## 🚀 Instalación rápida

**Requisitos:** Linux de 64 bits o Android con Termux, 2 GB de RAM y conexión a Internet. El instalador prepara Node.js 20+, PostgreSQL y las dependencias.

```bash
git clone https://github.com/nyxora-labs/OguriCap-Bot.git
cd OguriCap-Bot
chmod +x oguricap.sh
./oguricap.sh
```

En el menú, elige **1 — Preparar todo automáticamente**. Luego elige **3 — Iniciar el bot y el panel**. Durante la configuración puedes habilitar o dejar apagado el panel web.

Para vincular WhatsApp, elige QR o código telefónico desde el menú. La guía completa incluye los pasos detallados, Termux, Docker, administración, respaldos y solución de problemas.

## 📖 Guía y colaboración

- [Guía completa de instalación y uso](docs/GUIA_COMPLETA.md)
- [Colaborar o reportar un error](https://github.com/nyxora-labs/OguriCap-Bot/issues)
- [Cambios del proyecto](RELEASE_NOTES_v2.1.0.txt)

## Licencia

Consulta [LICENSE.txt](LICENSE.txt) antes de modificar o redistribuir el proyecto.
