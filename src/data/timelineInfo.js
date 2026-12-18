// What the Timeline shows for a comic: whether it's a key read, and which
// books it sets up. Edits made in the comic's edit form (KEY_READ / LEADS_TO
// saved on the comic) win; otherwise the built-in picks in keyReads.js and
// eventSynopses.js apply.

import { getKeyRead } from "./keyReads";
import { getEventSynopsis } from "./eventSynopses";

// -> { saga, who, blurb, title, aliases, leadsTo } or null
export const getKeyInfo = (comic) => {
  if (!comic || comic.EVENT) return null;
  const custom = comic.KEY_READ;
  if (custom && typeof custom === "object") {
    if (!custom.on) return null;
    return {
      saga: !!custom.saga,
      who: custom.who || undefined,
      blurb: custom.blurb || "",
      title: comic.TITLE,
      custom: true,
    };
  }
  return getKeyRead(comic.TITLE);
};

// -> { ids: [...] } when set in the edit form, else { titles: [...] }
export const getLeadsTo = (comic) => {
  if (!comic) return { titles: [] };
  if (Array.isArray(comic.LEADS_TO)) return { ids: comic.LEADS_TO };
  const builtIn = comic.EVENT
    ? getEventSynopsis(comic.TITLE)?.leadsTo
    : getKeyRead(comic.TITLE)?.leadsTo;
  return { titles: builtIn || [] };
};
