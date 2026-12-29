/* Sauvegarde dans l’appareil : projets, images de fond, réglages. */
let base = null;
const ouvrir = () => base || (base = new Promise((ok, ko) => { try { const r = indexedDB.open("mon-architecte", 1); r.onupgradeneeded = () => { r.result.createObjectStore("projets", { keyPath: "id" }); r.result.createObjectStore("images"); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }));
const op = async (t, mode, f) => { const b = await ouvrir(); return new Promise((ok, ko) => { const x = b.transaction(t, mode), r = f(x.objectStore(t)); x.oncomplete = () => ok(r && r.result); x.onerror = () => ko(x.error); x.onabort = () => ko(x.error); }); };
const LS = "archi_projet_";
export async function garder(p) { try { await op("projets", "readwrite", (s) => s.put(JSON.parse(JSON.stringify(p)))); } catch (e) { localStorage.setItem(LS + p.id, JSON.stringify(p)); } }
export async function lister() { let L = []; try { L = (await op("projets", "readonly", (s) => s.getAll())) || []; } catch (e) { /* secours dessous */ } for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(LS)) try { const p = JSON.parse(localStorage.getItem(k)); if (!L.some((q) => q.id === p.id && q.maj >= p.maj)) L = L.filter((q) => q.id !== p.id).concat(p); } catch (e) { /* illisible */ } } return L; }
export async function effacer(id) { try { await op("projets", "readwrite", (s) => s.delete(id)); } catch (e) { /* rien */ } localStorage.removeItem(LS + id); }
export const garderImage = (id, blob) => op("images", "readwrite", (s) => s.put(blob, id));
export const effacerImage = (id) => op("images", "readwrite", (s) => s.delete(id)).catch(() => {});
export const lireImage = (id) => op("images", "readonly", (s) => s.get(id)).catch(() => null);
const R0 = { nomRobot: "Tasseau", bulles: true, vus: {}, produits: [], prixKwh: 0.2, rue: true, theme: "atelier", grille: 5, voix: true, nomVoix: "", aigu: 1, vitesse: 1, cotes: true, meubles: true, noms: true, exterieur: true, tri: "date", aide: true, mail: "", idees: [], prix: {} };
export const REG = (() => { try { return Object.assign({}, R0, JSON.parse(localStorage.getItem("archi_reglages")) || {}); } catch (e) { return Object.assign({}, R0); } })();
export const garderReg = () => { try { localStorage.setItem("archi_reglages", JSON.stringify(REG)); } catch (e) { /* plein */ } };
