<div align="center">
<a href="https://github.com/nyxora-labs"><img src="https://img.shields.io/badge/Part%20of-Nyxora%20Labs-33255d?style=flat-square&logo=github&logoColor=white" alt="Part of Nyxora Labs"></a>

# 🍙 OguriCap Bot

**Tu comunidad tiene su ritmo. OguriCap ayuda a cuidarlo.**

Un bot de WhatsApp con plugins para grupos, utilidades y administración.

[Explorar funciones](#-dentro-de-oguricap)　·　[Instalar](#-ponlo-en-marcha)　·　[Guía completa](docs/GUIA_COMPLETA.md)
</div>

---

## ✦ Dentro de OguriCap

| Para tu grupo | Para quien lo administra |
| :--- | :--- |
| Bienvenidas, juegos, descargas y utilidades. | Moderación, configuración y panel web opcional. |

Los comandos viven en **plugins**. Puedes elegir las funciones que necesita tu comunidad sin perder una estructura reconocible para quienes contribuyen al proyecto. La persistencia utiliza PostgreSQL y el repositorio incluye soporte para sub-bots.

> **Estado del proyecto** · OguriCap sigue evolucionando. Si algo no funciona como esperas, [abre un issue](https://github.com/nyxora-labs/OguriCap-Bot/issues) con los pasos para reproducirlo.

## 🚀 Ponlo en marcha

Linux de 64 bits o Android con Termux · 2 GB de RAM · conexión a Internet. El instalador prepara Node.js 20+, PostgreSQL y las dependencias.

```bash
git clone https://github.com/nyxora-labs/OguriCap-Bot.git
cd OguriCap-Bot
chmod +x oguricap.sh
./oguricap.sh
```

En el menú, elige **1** para preparar el entorno y **3** para iniciar el bot. La vinculación de WhatsApp se realiza mediante QR o código telefónico. El panel web se puede activar durante la configuración.

<details>
<summary><strong>¿Termux, Docker, panel o respaldos?</strong></summary>

La [guía completa](docs/GUIA_COMPLETA.md) reúne los pasos detallados de instalación, configuración, administración y solución de problemas.
</details>

## ↗ Sigue explorando

[Guía completa](docs/GUIA_COMPLETA.md) · [Notas de versión](RELEASE_NOTES_v2.1.0.txt) · [Issues](https://github.com/nyxora-labs/OguriCap-Bot/issues) · [Licencia](LICENSE.txt)

<sub>Proyecto independiente, sin afiliación con WhatsApp ni Meta. No publiques sesiones, tokens ni datos personales.</sub>
