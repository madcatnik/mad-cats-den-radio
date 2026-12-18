import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

// === WEEKLY RESET CONFIG (Edit these 3 things every Sunday/Monday & push) ===
const POLL_CONFIG = {
  pollId: 'ape-tape-06',
  cutoffIso: '2026-12-27T18:00:00+02:00', // Sunday 27/12 18:00 Athens (EET)
  cutoffLabel: 'CUTOFF: SUN 27/12 18:00 EET',
  options: [
    { id: 'last-call',      label: 'Last Call at the Den' },
    { id: 'chrome-asphalt', label: 'Chrome & Asphalt' },
    { id: 'tears-blues',    label: 'Tears, Blues & Blades' },
    { id: 'leather-slap',   label: 'Leather & Slap Bass' },
  ],
};

const STORE_NAME = 'mcd-boppers-choice';
const ADMIN_KEY = process.env.POLL_ADMIN_KEY || 'madcats26';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function computePercentages(counts) {
  const raw = POLL_CONFIG.options.map((o) => Number(counts[o.id] || 0));
  const total = raw.reduce((a, b) => a + b, 0);
  if (total === 0) {
    return { total: 0, pcts: POLL_CONFIG.options.map(() => 0), winnerIds: [] };
  }
  // Largest-remainder rounding so percentages always sum cleanly to 100%
  const exact = raw.map((c) => (c / total) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let rem = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rem; k++) {
    floors[order[k].i] += 1;
  }
  const maxCount = Math.max(...raw);
  const winnerIds = POLL_CONFIG.options
    .filter((_, i) => raw[i] === maxCount && maxCount > 0)
    .map((o) => o.id);
  return { total, pcts: floors, winnerIds };
}

function buildPayload(data, extra = {}) {
  const closed = Date.now() >= Date.parse(POLL_CONFIG.cutoffIso);
  const { total, pcts, winnerIds } = computePercentages(data.counts || {});
  return {
    pollId: POLL_CONFIG.pollId,
    cutoffIso: POLL_CONFIG.cutoffIso,
    cutoffLabel: POLL_CONFIG.cutoffLabel,
    closed,
    hasVotes: total > 0,
    winnerIds: closed ? winnerIds : [],
    options: POLL_CONFIG.options.map((o, i) => ({
      id: o.id,
      label: o.label,
      pct: pcts[i],
    })),
    ...extra,
  };
}

function hashVoter(req) {
  const ip =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  return createHash('sha256')
    .update(`${POLL_CONFIG.pollId}::${ip}`)
    .digest('hex')
    .slice(0, 16);
}

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: JSON_HEADERS });
  }

  const store = getStore(STORE_NAME);
  let data = (await store.get(POLL_CONFIG.pollId, { type: 'json' })) || {
    counts: {},
    voters: [],
  };

  if (req.method === 'GET') {
    const reqUrl = new URL(req.url);
    const key = reqUrl.searchParams.get('key');
    if (key && key === ADMIN_KEY) {
      const counts = data.counts || {};
      const { total, pcts, winnerIds } = computePercentages(counts);
      const closed = Date.now() >= Date.parse(POLL_CONFIG.cutoffIso);
      const adminPayload = {
        admin: true,
        pollId: POLL_CONFIG.pollId,
        cutoffLabel: POLL_CONFIG.cutoffLabel,
        closed,
        totalVotes: total,
        uniqueVoters: Array.isArray(data.voters) ? data.voters.length : 0,
        winnerIds: closed ? winnerIds : [],
        breakdown: POLL_CONFIG.options.map((o, i) => ({
          id: o.id,
          label: o.label,
          votes: Number(counts[o.id] || 0),
          pct: pcts[i],
        })),
      };
      return new Response(JSON.stringify(adminPayload, null, 2), {
        status: 200,
        headers: JSON_HEADERS,
      });
    }
    return new Response(JSON.stringify(buildPayload(data)), {
      status: 200,
      headers: JSON_HEADERS,
    });
  }

  if (req.method === 'POST') {
    const closed = Date.now() >= Date.parse(POLL_CONFIG.cutoffIso);
    if (closed) {
      return new Response(
        JSON.stringify(buildPayload(data, { error: 'Voting is closed for this week.' })),
        { status: 403, headers: JSON_HEADERS }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }

    const optionId = String(body.optionId || '');
    const valid = POLL_CONFIG.options.some((o) => o.id === optionId);
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Invalid option' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }

    const voterHash = hashVoter(req);
    const voters = Array.isArray(data.voters) ? data.voters : [];
    if (voterHash !== 'unknown' && voters.includes(voterHash)) {
      return new Response(
        JSON.stringify(buildPayload(data, { alreadyVoted: true })),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    data.counts = data.counts || {};
    data.counts[optionId] = Number(data.counts[optionId] || 0) + 1;
    if (voterHash !== 'unknown') {
      voters.push(voterHash);
      data.voters = voters;
    }

    await store.setJSON(POLL_CONFIG.pollId, data);

    return new Response(
      JSON.stringify(buildPayload(data, { votedOption: optionId })),
      { status: 200, headers: JSON_HEADERS }
    );
  }

  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: JSON_HEADERS,
  });
};