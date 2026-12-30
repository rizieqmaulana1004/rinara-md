process.env.NODE_TLS_REJECT_UNAUTHORIZED = "1";
import "./config.js";
import path, { join } from "path";
import { platform } from "process";
import { fileURLToPath, pathToFileURL } from "url";
import { createRequire } from "module";
import moment from "moment-timezone";
global.__filename = function filename(
  v1 = import.meta.url,
  v2 = platform !== "win32",
) {
  if (v2) {
    if (/file:\/\/\//.test(v1)) {
      return fileURLToPath(v1);
    } else {
      return v1;
    }
  } else {
    return pathToFileURL(v1).toString();
  }
};
global.__dirname = function dirname(v3) {
  return path.dirname(global.__filename(v3, true));
};
global.__require = function require(v4 = import.meta.url) {
  return createRequire(v4);
};
import {
  readdirSync,
  statSync,
  unlinkSync,
  existsSync,
  readFileSync,
  watch,
} from "fs";
import yargs from "yargs/yargs";
import { hideBin } from "yargs/helpers";
const argv = yargs(hideBin(process.argv)).argv;
import { spawn } from "child_process";
import lodash from "lodash";
import syntaxError from "syntax-error";
import chalk from "chalk";
import { tmpdir } from "os";
import readline from "readline";
import { format } from "util";
import pino from "pino";
import WebSocket from "ws";
import {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
} from "baileys";
import { Low, JSONFile } from "lowdb";
import { makeWASocket, protoType, serialize } from "./lib/core/simple.js";
import { restoreSubBots } from "./lib/core/jadibot.js";
import CloudDBAdapter from "./lib/core/cloudDBAdapter.js";
import { mongoDB, mongoDBV2 } from "./lib/core/mongoDB.js";
const { CONNECTING } = WebSocket;
const { chain } = lodash;
protoType();
serialize();
function trackSentMessages(v5) {
  v5.sentMessageIds = new Set();
  const v6 = v5.sendMessage.bind(v5);
  v5.sendMessage = async (...v7) => {
    const v8 = await v6(...v7);
    if (v8?.key?.id) {
      v5.sentMessageIds.add(v8.key.id);
      setTimeout(() => v5.sentMessageIds?.delete(v8.key.id), 15000);
    }
    return v8;
  };
  return v5;
}
global.API = (v9, v10 = "/", v11 = {}, v12) =>
  (v9 in global.APIs ? global.APIs[v9] : v9) +
  v10 +
  (v11 || v12
    ? "?" +
      new URLSearchParams(
        Object.entries({
          ...v11,
          ...(v12
            ? {
                [v12]: global.APIKeys[v9 in global.APIs ? global.APIs[v9] : v9],
              }
            : {}),
        }),
      )
    : "");
global.timestamp = {
  start: new Date(),
};
const __dirname = global.__dirname(import.meta.url);
try {
  const mb = await import(
    pathToFileURL(join(__dirname, "./lib/core/MessageBuilder.js"))
  );
  global.Button = mb.Button;
  global.ButtonV2 = mb.ButtonV2;
  global.Carousel = mb.Carousel;
  global.AIRich = mb.AIRich;
  global.Toolkit = mb.Toolkit;
  global.MBToolkit = mb.Toolkit;
  global.MediaExtra = mb.MediaExtra;
} catch (v13) {}
global.opts = new Object(
  yargs(process.argv.slice(2)).exitProcess(false).parse(),
);
global.autoFollowChannels = []; // Rinara-MD: tidak auto-follow channel pembuat repo
const _escapeRe = (str) =>
  String(str).replace(/[|\\{}()[\]^$+*?.\-\^]/g, "\\$&");
const _cfgPrefix = [
  global.prefix,
  global.config?.prefix,
  global.setting?.prefix,
  global.settings?.prefix,
].find(
  (v) =>
    (typeof v === "string" && v.length) ||
    (Array.isArray(v) && v.length) ||
    v instanceof RegExp,
);
const _defaultPrefixChars = "‎xzXZ/i!#$%+£¢€¥^°=¶∆×÷π√✓©®:;?&.\\-";
const _cfgPrefixRaw = [
  global.prefix,
  global.config?.prefix,
  global.setting?.prefix,
  global.settings?.prefix,
].find((v) => v !== undefined && v !== null);
const _noPrefix =
  _cfgPrefixRaw === "" ||
  _cfgPrefixRaw === false ||
  (Array.isArray(_cfgPrefixRaw) && _cfgPrefixRaw.length === 0);
global.noPrefix = false;
if (opts.prefix) {
  global.prefix = new RegExp("^[" + _escapeRe(opts.prefix) + "]");
} else if (_noPrefix) {
  global.noPrefix = true;
  global.prefix = /^/;
} else if (_cfgPrefix instanceof RegExp) {
  global.prefix = _cfgPrefix;
} else if (Array.isArray(_cfgPrefix)) {
  global.prefix = new RegExp(
    "^(?:" + _cfgPrefix.map(_escapeRe).join("|") + ")",
  );
} else if (typeof _cfgPrefix === "string") {
  global.prefix = new RegExp("^[" + _escapeRe(_cfgPrefix) + "]");
} else {
  global.prefix = new RegExp("^[" + _escapeRe(_defaultPrefixChars) + "]");
}
global.db = new Low(
  /https?:\/\//.test(opts.db || "")
    ? new CloudDBAdapter(opts.db)
    : /mongodb(\+srv)?:\/\//i.test(opts.db)
      ? opts.mongodbv2
        ? new mongoDBV2(opts.db)
        : new mongoDB(opts.db)
      : new JSONFile(`${opts._[0] ? opts._[0] + "_" : ""}database.json`),
);
global.DATABASE = global.db;
global.loadDatabase = async function loadDatabase() {
  if (db.READ) {
    return new Promise((v14) =>
      setInterval(async function () {
        if (!db.READ) {
          clearInterval(this);
          v14(db.data == null ? global.loadDatabase() : db.data);
        }
      }, 1000),
    );
  }
  if (db.data !== null) {
    return;
  }
  db.READ = true;
  await db.read().catch(console.error);
  db.READ = null;
  db.data = {
    users: {},
    chats: {},
    stats: {},
    msgs: {},
    sticker: {},
    settings: {},
    ...(db.data || {}),
  };
  global.db.chain = chain(db.data);
};
loadDatabase().then(() => checkAutoResetLimit());
function question(v15) {
  return new Promise(function (v16) {
    rl.question(v15, v16);
  });
}
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
const { version, isLatest } = await fetchLatestBaileysVersion();
const { state, saveCreds } = await useMultiFileAuthState("./sessions");
const store = {
  messages: {},
  loadMessage: async (v17, v18) => store.messages?.[v17]?.[v18] || null,
  bind: (v19) => {
    v19.on("messages.upsert", ({ messages: v20 }) => {
      for (const v21 of v20) {
        const v22 = v21.key.remoteJid;
        if (!store.messages[v22]) {
          store.messages[v22] = {};
        }
        store.messages[v22][v21.key.id] = v21;
      }
    });
  },
};
const msgRetryCounterCache = (() => {
  const v23 = new Map();
  const v24 = 300000;
  return {
    get: (v25) => {
      const v26 = v23.get(v25);
      if (!v26) {
        return undefined;
      }
      if (v26.exp < Date.now()) {
        v23.delete(v25);
        return undefined;
      }
      return v26.value;
    },
    set: (v27, v28) => {
      v23.set(v27, {
        value: v28,
        exp: Date.now() + v24,
      });
    },
    del: (v29) => {
      v23.delete(v29);
    },
    flushAll: () => {
      v23.clear();
    },
  };
})();
const connectionOptions = {
  version: version,
  logger: pino({
    level: "silent",
  }),
  printQRInTerminal: false,
  browser: ["Ubuntu", "Edge", "20.0.0"],
  auth: {
    creds: state.creds,
    keys: makeCacheableSignalKeyStore(
      state.keys,
      pino().child({
        level: "silent",
        stream: "store",
      }),
    ),
  },
  getMessage: async (v30) => {
    const v31 = await store.loadMessage(v30.remoteJid, v30.id);
    return v31?.message || undefined;
  },
  generateHighQualityLinkPreview: true,
  patchMessageBeforeSending: (v32) => {
    const v33 =
      !!v32.buttonsMessage || !!v32.templateMessage || !!v32.listMessage;
    if (v33) {
      v32 = {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadataVersion: 2,
              deviceListMetadata: {},
            },
            ...v32,
          },
        },
      };
    }
    return v32;
  },
  msgRetryCounterCache: msgRetryCounterCache,
  maxMsgRetryCount: 5,
  connectTimeoutMs: 60000,
  defaultQueryTimeoutMs: 60000,
  syncFullHistory: false,
  markOnlineOnConnect: true,
  keepAliveIntervalMs: 10000,
  useCachedGroupMetadata: true,
  cachedGroupMetadata: async (v34) => global.groupCache?.[v34],
  shouldIgnoreJid: (v35) => false,
  transactionOpts: {
    maxCommitRetries: 3,
    delayBetweenTriesMs: 100,
  },
  appStateMacVerification: {
    patch: true,
    snapshot: true,
  },
};
global.conn = trackSentMessages(makeWASocket(connectionOptions));
store.bind(global.conn.ev);
conn.isInit = false;
const usePairing =
  typeof global.pairing === "boolean"
    ? global.pairing
    : global.usePairingCode !== false;
const pairingNumber = String(
  global.pairingNumber ||
    (typeof global.pairing === "boolean" ? "" : global.pairing) ||
    "",
).replace(/[^0-9]/g, "");
let pairingRequested = false;
let customPairingCode = String(global.pairingCode || "")
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, "");
if (global.pairingCode && customPairingCode.length !== 8) {
  console.log(
    chalk.yellow(
      " [ WARN ] global.pairingCode harus tepat 8 karakter huruf/angka, pakai kode acak.",
    ),
  );
  customPairingCode = "";
}
if (!conn.authState.creds.registered) {
  if (!usePairing) {
    console.log(
      chalk.bgCyan(
        chalk.black(
          " [ INFO ] Mode login: QR Code (global.usePairingCode = false) ",
        ),
      ),
    );
  } else if (!pairingNumber) {
    console.log(
      chalk.red.bold(
        ' [ ERROR ] Variabel "global.pairingNumber" tidak ditemukan di config.js!',
      ),
    );
    console.log(
      chalk.yellow(
        ' Tambahkan: global.pairingNumber = "628xxxxxxxx" di config.js',
      ),
    );
  } else {
    console.log(
      chalk.bgCyan(
        chalk.black(
          ` [ INFO ] Pairing Code akan dibuat untuk: ${pairingNumber} `,
        ),
      ),
    );
  }
}
async function checkAutoResetLimit() {
  try {
    if (!global.db?.data?.users) {
      return;
    }
    const v36 = moment.tz("Asia/Jakarta").format("YYYY-MM-DD");
    if (global.db.data.lastResetLimit === v36) {
      return;
    }
    let v37 = 100;
    let v38 = 0;
    for (const [v39, v40] of Object.entries(global.db.data.users)) {
      if (!v40) {
        continue;
      }
      if (v40.premium) {
        continue;
      }
      if (typeof v40.limit !== "number" || v40.limit < v37) {
        v40.limit = v37;
        v38++;
      }
    }
    global.db.data.lastResetLimit = v36;
    await global.db.write().catch(() => null);
    console.log(
      chalk.green(
        `[AUTO RESET LIMIT] Berhasil reset limit ${v37} untuk ${v38} user (Tanggal: ${v36} WIB)`,
      ),
    );
  } catch (v41) {
    console.error("[AUTO RESET LIMIT] Error:", v41);
  }
}
if (!opts.test) {
  setInterval(async () => {
    if (global.db.data) {
      await global.db.write().catch(console.error);
    }
    clearTmp();
    await checkAutoResetLimit();
  }, 60000);
}
function clearTmp() {
  const v42 = [tmpdir(), join(__dirname, "./tmp")];
  const v43 = [];
  v42.forEach((v44) =>
    readdirSync(v44).forEach((v45) => v43.push(join(v44, v45))),
  );
  return v43.map((v46) => {
    const v47 = statSync(v46);
    if (v47.isFile() && Date.now() - v47.mtimeMs >= 180000) {
      return unlinkSync(v46);
    }
    return false;
  });
}
async function clearSessions(v48 = "./sessions") {
  try {
    const v49 = readdirSync(v48);
    const v50 = await Promise.all(
      v49.map(async (v51) => {
        try {
          const v52 = path.join(v48, v51);
          const v53 = statSync(v52);
          if (v53.isFile() && v51 !== "creds.json") {
            unlinkSync(v52);
            console.log("Deleted session:", v52);
            return v52;
          }
        } catch (v54) {
          console.error(`Error processing ${v51}: ${v54.message}`);
        }
      }),
    );
    return v50.filter((v55) => v55 !== null);
  } catch (v56) {
    console.error(`Error in Clear Sessions: ${v56.message}`);
    return [];
  } finally {
    setTimeout(() => clearSessions(v48), 3600000);
  }
}
global.groupCache = {};
let groupCacheInterval = null;
async function refreshGroupCache() {
  try {
    global.groupCache =
      (await conn.groupFetchAllParticipating().catch(() => ({}))) || {};
  } catch (v57) {
    console.error("Gagal refresh group cache:", v57);
  }
}
async function connectionUpdate(v58) {
  const {
    qr: v59,
    receivedPendingNotifications: v60,
    connection: v61,
    lastDisconnect: v62,
    isOnline: v63,
    isNewLogin: v64,
  } = v58;
  if (v64) {
    conn.isInit = true;
  }
  if (v59 && !usePairing && !conn.authState.creds.registered) {
    try {
      const v65 = (await import("qrcode-terminal")).default;
      console.log(
        chalk.bgCyan(
          chalk.black(
            " [ INFO ] Scan QR di bawah: WhatsApp > Perangkat tertaut > Tautkan perangkat ",
          ),
        ),
      );
      v65.generate(v59, {
        small: true,
      });
    } catch {
      console.log(
        chalk.yellow(
          " [ WARN ] Paket qrcode-terminal belum terpasang. Jalankan: npm i qrcode-terminal",
        ),
      );
      console.log(v59);
    }
  }
  if (
    v59 &&
    usePairing &&
    pairingNumber &&
    !conn.authState.creds.registered &&
    !pairingRequested
  ) {
    pairingRequested = true;
    try {
      let v66 = await conn.requestPairingCode(
        pairingNumber,
        customPairingCode || undefined,
      );
      v66 = v66?.match(/.{1,4}/g)?.join("-") || v66;
      console.log(
        chalk.black(chalk.bgGreen(" Your Pairing Code : ")),
        chalk.white.bold(v66),
      );
    } catch (v67) {
      pairingRequested = false;
      console.error(chalk.red("Gagal meminta Pairing Code!"), v67);
    }
  }
  if (v61 == "connecting") {
    console.log(
      chalk.redBright("⚡ Mengaktifkan Bot, Mohon tunggu sebentar..."),
    );
  } else if (v61 == "open") {
    console.log(chalk.green("✅ Tersambung"));
    conn.isInit = false;
    const v68 = global.db.data?.settings?.[conn.user.jid];
    if (v68) {
      if ("self" in v68) {
        global.opts.self = v68.self;
      }
      if ("pconly" in v68) {
        global.opts.pconly = v68.pconly;
      }
      if ("gconly" in v68) {
        global.opts.gconly = v68.gconly;
      }
      if ("autoread" in v68) {
        global.opts.autoread = v68.autoread;
      }
      if ("menuStyle" in v68) {
        global.menuStyle = v68.menuStyle;
      }
      if ("autocorrect" in v68) {
        global.autocorrect = v68.autocorrect;
      }
    }
    const v69 = global.db.data?.restartInfo;
    if (v69) {
      delete global.db.data.restartInfo;
      const v70 = ((Date.now() - v69.time) / 1000).toFixed(1);
      conn
        .sendMessage(v69.chat, {
          text: `✅ Bot berhasil restart (${v70} detik).`,
        })
        .catch(() => {});
    }
    for (const v71 of global.autoFollowChannels || []) {
      try {
        await conn.newsletterFollow(v71);
      } catch {}
    }
    await refreshGroupCache();
    if (!groupCacheInterval) {
      groupCacheInterval = setInterval(refreshGroupCache, 600000);
    }
    if (!global.jadibotRestored) {
      global.jadibotRestored = true;
      restoreSubBots(global.conn).catch((v72) =>
        console.error("Gagal restore jadibot:", v72),
      );
    }
  }
  if (v63 == true) {
    console.log(chalk.green("Status Aktif"));
  } else if (v63 == false) {
    console.log(chalk.red("Status Mati"));
  }
  if (v60) {
    console.log(chalk.yellow("Menunggu Pesan Baru"));
  }
  if (v61 == "close") {
    const v73 = v62?.error?.output?.statusCode;
    console.log(
      chalk.red(
        `⏱️ Koneksi terputus (status=${v73} msg=${v62?.error?.message}) & mencoba menyambung ulang...`,
      ),
    );
    if (!conn.authState.creds.registered) {
      pairingRequested = false;
    }
    if (v73 !== DisconnectReason.loggedOut) {
      console.log(await global.reloadHandler(true));
    }
  }
  global.timestamp.connect = new Date();
  if (global.db.data == null) {
    await global.loadDatabase().then(() => checkAutoResetLimit());
  }
}
process.on("uncaughtException", console.error);
let isInit = true;
let handler = await import("./handler.js");
global.reloadHandler = async function (v74) {
  try {
    const v75 = await import(`./handler.js?update=${Date.now()}`).catch(
      console.error,
    );
    if (Object.keys(v75 || {}).length) {
      handler = v75;
    }
  } catch (v76) {
    console.error(v76);
  }
  if (v74) {
    const v77 = global.conn.chats;
    try {
      Promise.resolve(global.conn.calls?.destroy()).catch(() => {});
    } catch {}
    try {
      global.conn.ws.close();
    } catch {}
    conn.ev.removeAllListeners();
    global.conn = trackSentMessages(makeWASocket(connectionOptions));
    store.bind(global.conn.ev);
    isInit = true;
  }
  if (!isInit) {
    conn.ev.off("messages.upsert", conn.handler);
    conn.ev.off("group-participants.update", conn.participantsUpdate);
    conn.ev.off("groups.update", conn.groupsUpdate);
    conn.ev.off("message.delete", conn.onDelete);
    conn.ev.off("connection.update", conn.connectionUpdate);
    conn.ev.off("creds.update", conn.credsUpdate);
    conn.ev.off("call", conn.callHandler);
    conn.ev.off("groups.update", conn.groupCacheUpdate);
    conn.ev.off("group-participants.update", conn.participantsCacheUpdate);
  }
  conn.handler = handler.handler.bind(global.conn);
  conn.participantsUpdate = handler.participantsUpdate.bind(global.conn);
  conn.groupsUpdate = handler.groupsUpdate.bind(global.conn);
  conn.onDelete = handler.deleteUpdate.bind(global.conn);
  conn.connectionUpdate = connectionUpdate.bind(global.conn);
  conn.credsUpdate = saveCreds.bind(global.conn);
  conn.callHandler = async (v78) => {
    for (const v79 of v78) {
      if (conn.calls?.get?.(v79.id)) {
        continue;
      }
      if (v79.status !== "offer" && (conn.calls || v79.status !== "ringing")) {
        continue;
      }
      const v80 = global.db.data.settings?.[conn.user.jid];
      if (!v80?.anticall) {
        continue;
      }
      await conn.rejectCall(v79.id, v79.from).catch(() => {});
    }
  };
  conn.groupCacheUpdate = (v81) => {
    for (const v82 of v81) {
      if (!v82.id) {
        continue;
      }
      if (!global.groupCache[v82.id]) {
        continue;
      }
      Object.assign(global.groupCache[v82.id], v82);
    }
  };
  conn.participantsCacheUpdate = async ({ id: v83 }) => {
    try {
      global.groupCache[v83] = await conn
        .groupMetadata(v83)
        .catch(() => global.groupCache[v83]);
    } catch {}
  };
  conn.ev.on("messages.upsert", conn.handler);
  conn.ev.on("group-participants.update", conn.participantsUpdate);
  conn.ev.on("groups.update", conn.groupsUpdate);
  conn.ev.on("message.delete", conn.onDelete);
  conn.ev.on("connection.update", conn.connectionUpdate);
  conn.ev.on("creds.update", conn.credsUpdate);
  conn.ev.on("call", conn.callHandler);
  conn.ev.on("groups.update", conn.groupCacheUpdate);
  conn.ev.on("group-participants.update", conn.participantsCacheUpdate);
  isInit = false;
  return true;
};
const pluginFolder = global.__dirname(join(__dirname, "./plugins/index"));
const pluginFilter = (v84) => /\.js$/.test(v84);
function getPluginFiles(v85, v86 = v85) {
  let v87 = [];
  for (let v88 of readdirSync(v85, {
    withFileTypes: true,
  })) {
    let v89 = join(v85, v88.name);
    if (v88.isDirectory()) {
      v87 = v87.concat(getPluginFiles(v89, v86));
    } else if (pluginFilter(v88.name)) {
      v87.push(path.relative(v86, v89).split(path.sep).join("/"));
    }
  }
  return v87;
}
global.plugins = {};
async function filesInit() {
  for (let v90 of getPluginFiles(pluginFolder)) {
    try {
      let v91 = global.__filename(join(pluginFolder, v90));
      const v92 = await import(v91);
      global.plugins[v90] = v92.default || v92;
    } catch (v93) {
      conn.logger.error(v93);
      delete global.plugins[v90];
    }
  }
}
filesInit()
  .then((v94) =>
    console.log(
      chalk.green(`✅ Loaded ${Object.keys(global.plugins).length} plugins`),
    ),
  )
  .catch(console.error);
global.reload = async (v95, v96) => {
  if (pluginFilter(v96)) {
    let v97 = global.__filename(join(pluginFolder, v96), true);
    if (v96 in global.plugins) {
      if (existsSync(v97)) {
        conn.logger.info(`re - require plugin '${v96}'`);
      } else {
        conn.logger.warn(`deleted plugin '${v96}'`);
        return delete global.plugins[v96];
      }
    } else {
      conn.logger.info(`requiring new plugin '${v96}'`);
    }
    let v98 = syntaxError(readFileSync(v97), v96, {
      sourceType: "module",
      allowAwaitOutsideFunction: true,
    });
    if (v98) {
      conn.logger.error(`syntax error while loading '${v96}'
${format(v98)}`);
    } else {
      try {
        const v99 = await import(
          `${global.__filename(v97)}?update=${Date.now()}`
        );
        global.plugins[v96] = v99.default || v99;
      } catch (v100) {
        conn.logger.error(`error require plugin '${v96}
${format(v100)}'`);
      } finally {
        global.plugins = Object.fromEntries(
          Object.entries(global.plugins).sort(([v101], [v102]) =>
            v101.localeCompare(v102),
          ),
        );
      }
    }
  }
};
Object.freeze(global.reload);
watch(
  pluginFolder,
  {
    recursive: true,
  },
  global.reload,
);
await global.reloadHandler();
async function _quickTest() {
  let v103 = await Promise.all(
    [
      spawn("ffmpeg"),
      spawn("ffprobe"),
      spawn("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-filter_complex",
        "color",
        "-frames:v",
        "1",
        "-f",
        "webp",
        "-",
      ]),
      spawn("convert"),
      spawn("magick"),
      spawn("gm"),
      spawn("find", ["--version"]),
    ].map((v112) => {
      return Promise.race([
        new Promise((v113) => {
          v112.on("close", (v114) => {
            v113(v114 !== 127);
          });
        }),
        new Promise((v115) => {
          v112.on("error", (v116) => v115(false));
        }),
      ]);
    }),
  );
  let [v104, v105, v106, v107, v108, v109, v110] = v103;
  console.log(v103);
  let v111 = (global.support = {
    ffmpeg: v104,
    ffprobe: v105,
    ffmpegWebp: v106,
    convert: v107,
    magick: v108,
    gm: v109,
    find: v110,
  });
  Object.freeze(global.support);
  if (!v111.ffmpeg) {
    conn.logger.warn(
      "Silahkan install ffmpeg terlebih dahulu agar bisa mengirim video",
    );
  }
  if (v111.ffmpeg && !v111.ffmpegWebp) {
    conn.logger.warn(
      "Sticker Mungkin Tidak Beranimasi tanpa libwebp di ffmpeg (--enable-libwebp while compiling ffmpeg)",
    );
  }
  if (!v111.convert && !v111.magick && !v111.gm) {
    conn.logger.warn(
      "Fitur Stiker Mungkin Tidak Bekerja Tanpa imagemagick dan libwebp di ffmpeg belum terinstall (pkg install imagemagick)",
    );
  }
}
_quickTest()
  .then(() =>
    conn.logger.info("☑️ Quick Test Done , nama file session ~> creds.json"),
  )
  .catch(console.error);
