"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/store.ts
var store_exports = {};
__export(store_exports, {
  Store: () => Store
});
module.exports = __toCommonJS(store_exports);

// <define:import.meta>
var define_import_meta_default = {};

// server/store.ts
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);

// src/shared/trust.ts
var DAY = 864e5;
var SAFETY = ["water_contaminated", "hazard"];
function computeTrust(res, verifs, reports, now, cfg) {
  const warnings = [];
  const confirms = verifs.filter((v) => v.type === "confirm" && v.verifierId !== res.contributorId);
  const confirmers = new Set(confirms.map((v) => v.verifierId));
  const lastVerifiedAt = confirms.length ? Math.max(...confirms.map((v) => v.createdAt)) : null;
  const distinct = (types) => new Set(reports.filter((r) => types.includes(r.type)).map((r) => r.reporterId));
  const safetyReporters = distinct(SAFETY);
  const goneReports = reports.filter((r) => r.type === "nonexistent");
  const goneReporters = new Set(goneReports.map((r) => r.reporterId));
  const lastGone = goneReports.length ? Math.max(...goneReports.map((r) => r.createdAt)) : null;
  const confirmedSinceGone = lastGone !== null && confirms.some((v) => v.createdAt > lastGone);
  let trustStatus;
  const ref = lastVerifiedAt ?? res.createdAt;
  const expiryDays = res.category === "water" ? cfg.waterExpiryDays : cfg.expiryDays;
  if (safetyReporters.size >= cfg.dangerReportsAt) {
    trustStatus = "REPORTED_DANGEROUS";
  } else if (goneReporters.size >= cfg.goneReportsAt && !confirmedSinceGone) {
    trustStatus = "EXPIRED";
    warnings.push("Plusieurs explorateurs signalent que cette ressource n'existe plus.");
  } else if (goneReporters.size > 0 || safetyReporters.size > 0) {
    trustStatus = "DISPUTED";
    if (safetyReporters.size) warnings.push("Un probl\xE8me de s\xE9curit\xE9 a \xE9t\xE9 signal\xE9 \u2014 en attente d'autres t\xE9moignages.");
    if (goneReporters.size) warnings.push("Des signalements contradictoires existent sur l'existence de cette ressource.");
  } else if (now - ref > expiryDays * DAY) {
    trustStatus = "EXPIRED";
    warnings.push(`Aucune confirmation depuis plus de ${expiryDays} jours.`);
  } else if (confirmers.size >= cfg.verifiedAt) {
    trustStatus = "VERIFIED";
  } else if (confirmers.size >= cfg.communityConfirmedAt) {
    trustStatus = "COMMUNITY_CONFIRMED";
  } else {
    trustStatus = "UNVERIFIED";
  }
  const events = [
    ...verifs.filter((v) => v.availability).map((v) => ({ at: v.createdAt, a: v.availability })),
    ...reports.filter((r) => r.type === "water_unavailable" || r.type === "shelter_inaccessible").map((r) => ({ at: r.createdAt, a: "unavailable" }))
  ].sort((x, y) => y.at - x.at);
  const availability = events[0]?.a ?? res.availability ?? "unknown";
  const potability = res.category !== "water" ? "not_applicable" : reports.some((r) => r.type === "water_contaminated") ? "contamination_reported" : "unverified";
  return { trustStatus, confirmations: confirmers.size, lastVerifiedAt, availability, potability, warnings };
}
function canConfirm(res, verifs, userId) {
  if (res.contributorId === userId) return { ok: false, reason: "Vous ne pouvez pas confirmer votre propre contribution." };
  if (verifs.some((v) => v.type === "confirm" && v.verifierId === userId)) return { ok: false, reason: "Vous avez d\xE9j\xE0 confirm\xE9 cette ressource." };
  return { ok: true };
}
function canReport(reports, userId, type) {
  if (reports.some((r) => r.reporterId === userId && r.type === type)) return { ok: false, reason: "Vous avez d\xE9j\xE0 fait ce signalement." };
  return { ok: true };
}
function deriveResource(res, verifs, reports, now, cfg) {
  const t = computeTrust(res, verifs, reports, now, cfg);
  const lastCond = verifs.filter((v) => v.condition).sort((a, b) => b.createdAt - a.createdAt)[0];
  return {
    trustStatus: t.trustStatus,
    confirmations: t.confirmations,
    lastVerifiedAt: t.lastVerifiedAt,
    availability: t.availability,
    potability: t.potability,
    condition: lastCond?.condition ?? res.condition
  };
}

// src/shared/config.ts
var env = define_import_meta_default.env ?? {};
var config = {
  /** Hébergement public : les expéditions et leurs points GPS ne quittent jamais l'appareil (VITE_TRACKS=local). */
  localTracks: env.VITE_TRACKS === "local",
  /** Base URL of the sync API. Point this at the game backend later (see docs/API.md). */
  apiBase: env.VITE_API_BASE || "/api",
  /** OSM-compatible tile template. OSM's own servers forbid bulk/offline download: use a provider that allows it. */
  tileUrl: env.VITE_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution: env.VITE_TILE_ATTRIBUTION || "\xA9 OpenStreetMap",
  tilePrefetchMax: 400,
  /** Local gateway relaying the ESP32 backpack GPS (see docs/ESP32_GATEWAY.md). */
  gatewayUrl: env.VITE_GATEWAY_URL || "ws://192.168.4.1:81/gps",
  recorder: {
    minDistanceM: 5,
    // ignore moves smaller than this (or accuracy/2 if larger)
    maxIntervalMs: 6e4,
    // but keep at least one point per minute while recording
    rejectAccuracyM: 100,
    // fixes worse than this are not recorded
    flagAccuracyM: 30
    // fixes worse than this are recorded but flagged
  },
  trailBack: { arrivalRadiusM: 15 },
  gps: { lostAfterMs: 3e4 },
  trust: {
    communityConfirmedAt: 1,
    // independent confirmations → COMMUNITY_CONFIRMED
    verifiedAt: 3,
    // independent confirmations → VERIFIED
    dangerReportsAt: 2,
    // independent safety reports → REPORTED_DANGEROUS
    goneReportsAt: 3,
    // independent "n'existe pas" reports, none confirmed since → EXPIRED
    expiryDays: 180,
    // no confirmation for this long → EXPIRED
    waterExpiryDays: 90
  },
  sync: { intervalMs: 3e4, batchSize: 200, healthEveryMs: 15e3 }
};

// server/store.ts
var CELL = 0.1;
var cellKey = (lat, lon) => `${Math.floor(lat / CELL)}:${Math.floor(lon / CELL)}`;
var isNum = (v) => typeof v === "number" && Number.isFinite(v);
var isStr = (v, max = 2e3) => typeof v === "string" && v.length <= max;
var validLatLon = (r) => isNum(r?.lat) && isNum(r?.lon) && Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180;
var isId = (v) => isStr(v, 64) && /^[\w-]{6,64}$/.test(v);
var CATS = ["water", "shelter", "medical", "supplies", "danger"];
var REPORTS = ["nonexistent", "water_unavailable", "water_contaminated", "shelter_inaccessible", "hazard"];
var VERIFS = ["confirm", "condition_update", "observation"];
var Store = class {
  constructor(dir) {
    this.grid = /* @__PURE__ */ new Map();
    import_node_fs.default.mkdirSync(dir, { recursive: true });
    this.file = import_node_path.default.join(dir, "db.json");
    this.data = import_node_fs.default.existsSync(this.file) ? JSON.parse(import_node_fs.default.readFileSync(this.file, "utf8")) : { expeditions: {}, routePoints: {}, resources: {}, verifications: {}, reports: {}, ops: {} };
    for (const r of Object.values(this.data.resources)) this.index(r);
  }
  /** Atomic write (temp file + rename) — done before any response acknowledges data. */
  save() {
    const tmp = this.file + ".tmp";
    import_node_fs.default.writeFileSync(tmp, JSON.stringify(this.data));
    import_node_fs.default.renameSync(tmp, this.file);
  }
  index(r) {
    for (const set of this.grid.values()) set.delete(r.id);
    const k = cellKey(r.lat, r.lon);
    if (!this.grid.has(k)) this.grid.set(k, /* @__PURE__ */ new Set());
    this.grid.get(k).add(r.id);
  }
  related(id) {
    return {
      v: Object.values(this.data.verifications).filter((v) => v.resourceId === id),
      r: Object.values(this.data.reports).filter((r) => r.resourceId === id)
    };
  }
  refresh(id) {
    const res = this.data.resources[id];
    if (!res) return;
    const { v, r } = this.related(id);
    Object.assign(res, deriveResource(res, v, r, Date.now(), config.trust), { updatedAt: Date.now() });
  }
  /** Re-evaluate time-based statuses (expiry) when resources are read. */
  touchExpiry(res) {
    const { v, r } = this.related(res.id);
    const t = computeTrust(res, v, r, Date.now(), config.trust);
    if (t.trustStatus !== res.trustStatus) this.refresh(res.id);
  }
  applyOps(ops) {
    const out = [];
    for (const op of ops) {
      if (!isId(op?.opId)) continue;
      const prior = this.data.ops[op.opId];
      if (prior) {
        out.push({ ...prior, status: prior.status === "applied" ? "duplicate" : prior.status });
        continue;
      }
      const res = this.apply(op);
      if (!res) continue;
      if (res.status !== "conflict") this.data.ops[op.opId] = { opId: op.opId, status: res.status, error: res.error };
      out.push(res);
    }
    this.save();
    return out;
  }
  apply({ opId, entity, record: r, baseVersion }) {
    const reject = (error) => ({ opId, status: "rejected", error });
    if (!r || !isId(r.id)) return reject("Identifiant invalide.");
    const d = this.data;
    switch (entity) {
      case "expedition": {
        if (!isId(r.userId) || !isStr(r.name, 120) || !isNum(r.startedAt)) return reject("Exp\xE9dition invalide.");
        const cur = d.expeditions[r.id];
        if (cur && cur.userId !== r.userId) return reject("Cette exp\xE9dition appartient \xE0 un autre explorateur.");
        if (cur && cur.updatedAt > r.updatedAt) return { opId, status: "duplicate", record: cur };
        d.expeditions[r.id] = { ...r, syncStatus: "synced", isDemo: false };
        return { opId, status: "applied", record: d.expeditions[r.id] };
      }
      case "routePoint": {
        if (!validLatLon(r) || !isId(r.expeditionId) || !isNum(r.seq)) return reject("Point GPS invalide.");
        if (d.routePoints[r.id]) return { opId, status: "duplicate" };
        d.routePoints[r.id] = { ...r, syncStatus: "synced", isDemo: false };
        return { opId, status: "applied" };
      }
      case "resource": {
        if (!validLatLon(r) || !isStr(r.name, 80) || !r.name.trim() || !CATS.includes(r.category) || !isId(r.contributorId)) return reject("Ressource invalide.");
        if (r.photo && !(isStr(r.photo, 9e5) && r.photo.startsWith("data:image/"))) return reject("Photo invalide ou trop volumineuse.");
        const cur = d.resources[r.id];
        const editable = { name: r.name.trim(), category: r.category, subtype: String(r.subtype ?? ""), description: String(r.description ?? "").slice(0, 600), observations: String(r.observations ?? "").slice(0, 600), lat: r.lat, lon: r.lon, gpsAccuracy: isNum(r.gpsAccuracy) ? r.gpsAccuracy : null, condition: r.condition ?? "unknown", availability: r.availability ?? "unknown", observedAt: isNum(r.observedAt) ? r.observedAt : Date.now(), photo: r.photo ?? null };
        if (!cur) {
          d.resources[r.id] = { ...editable, id: r.id, contributorId: r.contributorId, contributorName: String(r.contributorName ?? "").slice(0, 40), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), updatedAt: Date.now(), trustStatus: "UNVERIFIED", potability: "not_applicable", confirmations: 0, lastVerifiedAt: null, version: 1, syncStatus: "synced", isDemo: false };
        } else {
          if (cur.contributorId !== r.contributorId) return reject("Seul l'auteur peut modifier la fiche.");
          if (baseVersion === null) return { opId, status: "duplicate", record: cur };
          if (baseVersion !== cur.version) return { opId, status: "conflict", serverRecord: cur, error: "La fiche a \xE9t\xE9 modifi\xE9e depuis votre version." };
          Object.assign(cur, editable, { version: cur.version + 1 });
        }
        this.refresh(r.id);
        this.index(d.resources[r.id]);
        return { opId, status: "applied", record: d.resources[r.id] };
      }
      case "verification": {
        if (!VERIFS.includes(r.type) || !isId(r.verifierId) || !isId(r.resourceId)) return reject("V\xE9rification invalide.");
        if (d.verifications[r.id]) return { opId, status: "duplicate" };
        const res = d.resources[r.resourceId];
        if (!res) return null;
        if (r.type === "confirm") {
          const c = canConfirm(res, this.related(res.id).v, r.verifierId);
          if (!c.ok) return reject(c.reason);
        }
        d.verifications[r.id] = { ...r, observation: String(r.observation ?? "").slice(0, 600), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), syncStatus: "synced", isDemo: false };
        this.refresh(res.id);
        return { opId, status: "applied", record: d.verifications[r.id] };
      }
      case "report": {
        if (!REPORTS.includes(r.type) || !isId(r.reporterId) || !isId(r.resourceId)) return reject("Signalement invalide.");
        if (d.reports[r.id]) return { opId, status: "duplicate" };
        const res = d.resources[r.resourceId];
        if (!res) return null;
        const c = canReport(this.related(res.id).r, r.reporterId, r.type);
        if (!c.ok) return reject(c.reason);
        d.reports[r.id] = { ...r, description: String(r.description ?? "").slice(0, 600), createdAt: isNum(r.createdAt) ? r.createdAt : Date.now(), syncStatus: "synced", isDemo: false };
        this.refresh(res.id);
        return { opId, status: "applied", record: d.reports[r.id] };
      }
      default:
        return reject("Entit\xE9 inconnue.");
    }
  }
  resources(since, bbox) {
    let list;
    if (bbox) {
      const [minLon, minLat, maxLon, maxLat] = bbox, ids2 = /* @__PURE__ */ new Set();
      for (let la = Math.floor(minLat / CELL); la <= Math.floor(maxLat / CELL); la++)
        for (let lo = Math.floor(minLon / CELL); lo <= Math.floor(maxLon / CELL); lo++)
          this.grid.get(`${la}:${lo}`)?.forEach((id) => ids2.add(id));
      list = [...ids2].map((id) => this.data.resources[id]).filter((r) => r.lat >= minLat && r.lat <= maxLat && r.lon >= minLon && r.lon <= maxLon);
    } else list = Object.values(this.data.resources);
    list.forEach((r) => this.touchExpiry(r));
    list = list.filter((r) => r.updatedAt > since);
    const ids = new Set(list.map((r) => r.id));
    return {
      resources: list,
      verifications: Object.values(this.data.verifications).filter((v) => ids.has(v.resourceId)),
      reports: Object.values(this.data.reports).filter((r) => ids.has(r.resourceId))
    };
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Store
});
