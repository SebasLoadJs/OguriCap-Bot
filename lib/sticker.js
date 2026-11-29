import { dirname } from "path";
import { fileURLToPath } from "url";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import fluent_ffmpeg from "fluent-ffmpeg";
import { fileTypeFromBuffer } from "file-type";
import webp from "node-webpmux";
import fetch from "node-fetch";
import { isWebpBuffer } from "./sticker-validation.js";
const __dirname = dirname(fileURLToPath(import.meta.url));

async function sticker6(img, url) {
    if (url) {
        const res = await fetch(url, { signal: AbortSignal.timeout(15000), size: 25 * 1024 * 1024 });
        if (!res.ok) throw new Error("Sticker source returned HTTP " + res.status);
        img = Buffer.from(await res.arrayBuffer());
    }
    if (!Buffer.isBuffer(img) || !img.length || img.length > 25 * 1024 * 1024)
        throw new Error("Invalid sticker source");
    const type = await fileTypeFromBuffer(img);
    if (!type || !/^(image|video)\//i.test(type.mime)) throw new Error("Unsupported sticker source");
    const root = path.join(__dirname, "../tmp");
    await fs.promises.mkdir(root, { recursive: true });
    const dir = await fs.promises.mkdtemp(path.join(root, "sticker-"));
    const input = path.join(dir, "input." + type.ext);
    const output = path.join(dir, "output.webp");
    try {
        await fs.promises.writeFile(input, img);
        for (const size of [320, 224]) {
            await new Promise((resolve, reject) => {
                fluent_ffmpeg(input, { timeout: 30 })
                    .on("error", reject)
                    .on("end", resolve)
                    .outputOptions([
                        "-vcodec libwebp", "-an", "-t 15", "-y",
                        `-vf scale=${size}:${size}:force_original_aspect_ratio=decrease,fps=15,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=white@0.0`
                    ])
                    .toFormat("webp")
                    .save(output);
            });
            const result = await fs.promises.readFile(output);
            if (isWebpBuffer(result) && result.length <= 1000000) return result;
        }
        throw new Error("Sticker exceeds output limit");
    } finally {
        await fs.promises.rm(dir, { recursive: true, force: true });
    }
}

async function sticker5(
    img,
    url,
    packname,
    author,
    categories = [""],
    extra = {},
  ) {
    const { Sticker } = await import("wa-sticker-formatter");

    const buffer = await new Sticker(img ? img : url)
      .setPack(packname)
      .setAuthor(author)
      .setQuality(10)
      .toBuffer();
    return buffer;
  }

async function addExif(
    webpSticker,
    packname,
    author,
    categories = [""],
    extra = {}
) {
    const img = new webp.Image();
    const stickerPackId = crypto.randomBytes(32).toString("hex");
    const json = {
        "sticker-pack-id": stickerPackId,
        "sticker-pack-name": packname,
        "sticker-pack-publisher": author,
        emojis: categories,
        ...extra,
    };
    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
        0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ]);
    const jsonBuffer = Buffer.from(JSON.stringify(json), "utf8");
    const exif = Buffer.concat([exifAttr, jsonBuffer]);
    exif.writeUIntLE(jsonBuffer.length, 14, 4);
    await img.load(webpSticker);
    img.exif = exif;
    return await img.save(null);
}

async function sticker(img, url, ...args) {
    let lastError;
    let stiker;
    for (const func of [
        global.support?.ffmpeg && sticker6, sticker5
    ].filter((f) => f)) {
        try {
            console.log(`En sticker.js metodo en ejecucion: ${func.name}`);
            stiker = await func(img, url, ...args);
            if (isWebpBuffer(stiker)) {
                try {
                    return await addExif(stiker, ...args);
                } catch (e) {
                    console.error(e);
                    return stiker;
                }
            }
            throw new Error("Invalid WebP output");
        } catch (err) {
            lastError = err;
            continue;
        }
    }
    throw lastError instanceof Error ? lastError : new Error("Sticker conversion failed");
}

const support = {
    ffmpeg: true,
    ffprobe: true,
    ffmpegWebp: true,
    convert: true,
    magick: false,
    gm: false,
    find: false,
};

export { sticker, sticker6, addExif, support };