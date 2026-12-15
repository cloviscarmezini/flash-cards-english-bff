const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const TARGET_WORDS_COUNT = 5;
const BATCH_SIZE = 15;
const REQUEST_TIMEOUT_MS = 8000;

const FALLBACK_WORDS = [
  'curious', 'resilient', 'serendipity', 'ephemeral', 'eloquent',
  'pragmatic', 'lucid', 'vivid', 'candid', 'ambitious',
  'diligent', 'empathy', 'gratitude', 'harmony', 'tenacious'
];

app.use(cors());

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return response.json();
}

async function getRandomWords() {
  try {
    const words = await fetchJson(`https://random-word-api.herokuapp.com/word?number=${BATCH_SIZE}`);
    if (Array.isArray(words) && words.length > 0) {
      return words;
    }
  } catch (error) {
    console.warn('Random word API failed, using fallback words:', error.message);
  }
  return shuffle(FALLBACK_WORDS);
}

function extractDefinitionAndExample(entries) {
  if (!Array.isArray(entries)) return null;

  let firstDefinition = null;
  let firstExample = null;

  for (const entry of entries) {
    for (const meaning of entry.meanings || []) {
      for (const def of meaning.definitions || []) {
        if (!firstDefinition && def.definition) {
          firstDefinition = def.definition;
        }
        if (!firstExample && def.example) {
          firstExample = def.example;
        }
        if (firstDefinition && firstExample) {
          return { definition: firstDefinition, useCase: firstExample };
        }
      }
    }
  }

  return null;
}

async function getDictionaryEntry(word) {
  try {
    const entries = await fetchJson(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
    );
    const extracted = extractDefinitionAndExample(entries);
    return extracted ? { word, ...extracted } : null;
  } catch {
    return null;
  }
}

async function translateToPortuguese(text) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|pt-br`;
  const data = await fetchJson(url);
  const translated = data?.responseData?.translatedText;

  if (!translated || data?.responseStatus >= 400) {
    throw new Error('Failed to translate definition');
  }

  return translated;
}

app.get('/words', async (_req, res) => {
  try {
    const candidateWords = await getRandomWords();
    const dictionaryResults = await Promise.all(candidateWords.map(getDictionaryEntry));
    let validEntries = dictionaryResults.filter(Boolean).slice(0, TARGET_WORDS_COUNT);

    if (validEntries.length < TARGET_WORDS_COUNT) {
      const remainingNeeded = TARGET_WORDS_COUNT - validEntries.length;
      const usedWords = new Set(validEntries.map((item) => item.word));
      const extraCandidates = shuffle(FALLBACK_WORDS).filter((w) => !usedWords.has(w));
      const extraResults = await Promise.all(extraCandidates.map(getDictionaryEntry));
      validEntries = validEntries.concat(extraResults.filter(Boolean).slice(0, remainingNeeded));
    }

    if (validEntries.length === 0) {
      return res.status(500).json({ error: 'Unable to fetch valid words from dictionary API.' });
    }

    const translatedWords = await Promise.all(
      validEntries.map(async ({ word, definition, useCase }) => ({
        word,
        description: await translateToPortuguese(definition),
        useCase
      }))
    );

    return res.json(translatedWords);
  } catch (error) {
    console.error('Error in GET /words:', error);
    return res.status(500).json({ error: error.message || 'Failed to fetch words.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
