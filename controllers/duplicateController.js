import Item from '../models/Item.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'have', 'has', 'was', 'were',
  'found', 'lost', 'item', 'near', 'into', 'left', 'some', 'any', 'please', 'my'
]);

function tokens(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
  );
}

function overlap(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const word of a) {
    if (b.has(word)) shared++;
  }
  return shared / new Set([...a, ...b]).size;
}

function locationScore(first, second) {
  const a = String(first || '').trim().toLowerCase();
  const b = String(second || '').trim().toLowerCase();
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.7;
  return overlap(tokens(a), tokens(b)) > 0 ? 0.4 : 0;
}

function dateScore(value) {
  if (!value) return 0;
  const days = Math.abs(Date.now() - new Date(value).getTime()) / 86400000;
  if (days <= 2) return 1;
  if (days <= 7) return 0.5;
  return 0;
}

export async function checkDuplicates(req, res, next) {
  try {
    const { title = '', description = '', location = '', category, date, exclude } = req.query;

    if (!category) {
      return res.status(200).json({ success: true, data: { matches: [] } });
    }

    const filter = { category };
    if (exclude) filter._id = { $ne: exclude };

    const candidates = await Item.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .select('title description location date type status imageUrl');

    const inputWords = tokens(`${title} ${description}`);
    const inputDateScore = dateScore(date);

    const matches = candidates
      .map((item) => {
        const keywordScore = overlap(inputWords, tokens(`${item.title} ${item.description}`));
        const nearLocation = locationScore(location, item.location);
        const nearDate = inputDateScore;
        const reasons = [];

        if (keywordScore >= 0.15) reasons.push('similar title or description');
        if (nearLocation > 0) reasons.push('same or similar location');
        if (nearDate > 0) reasons.push('nearby date');

        return {
          item,
          score: 0.45 * keywordScore + 0.35 * nearLocation + 0.2 * nearDate,
          reasons
        };
      })
      .filter((match) => match.score >= 0.3 && match.reasons.length >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((match) => ({
        item: match.item,
        score: Math.round(match.score * 100) / 100,
        reasons: match.reasons
      }));

    res.status(200).json({ success: true, data: { matches } });
  } catch (error) {
    next(error);
  }
}
