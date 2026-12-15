const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const TARGET_WORDS_COUNT = 5;
const BATCH_SIZE = 15;
const REQUEST_TIMEOUT_MS = 8000;

const FALLBACK_DICTIONARY = Object.freeze([
  { word: 'curious', description: 'curioso; com vontade de saber ou aprender algo', useCase: 'She is curious about how languages work.' },
  { word: 'resilient', description: 'resiliente; capaz de se recuperar rapidamente de dificuldades', useCase: 'Children are often more resilient than adults expect.' },
  { word: 'serendipity', description: 'serendipidade; descoberta feliz feita por acaso', useCase: 'Meeting my mentor at that café was pure serendipity.' },
  { word: 'ephemeral', description: 'efêmero; que dura por um período muito curto', useCase: 'Fame on social media can be surprisingly ephemeral.' },
  { word: 'eloquent', description: 'eloquente; fluente e persuasivo ao falar ou escrever', useCase: 'She gave an eloquent speech about climate action.' },
  { word: 'pragmatic', description: 'pragmático; focado em resultados práticos em vez de teorias', useCase: 'We need a pragmatic approach to solve this deadline issue.' },
  { word: 'lucid', description: 'lúcido; expresso com clareza e fácil de entender', useCase: 'He wrote a lucid explanation of the new tax rules.' },
  { word: 'vivid', description: 'vívido; que produz imagens claras e intensas na mente', useCase: 'I still have vivid memories of my first trip abroad.' },
  { word: 'candid', description: 'franco; sincero e direto ao expressar opiniões', useCase: 'Thank you for your candid feedback on my presentation.' },
  { word: 'ambitious', description: 'ambicioso; que tem grande desejo de alcançar sucesso', useCase: 'They set an ambitious goal to launch before summer.' },
  { word: 'diligent', description: 'diligente; dedicado e cuidadoso no trabalho', useCase: 'Her diligent research uncovered the root cause of the bug.' },
  { word: 'empathy', description: 'empatia; capacidade de compreender os sentimentos dos outros', useCase: 'Good leaders listen with genuine empathy.' },
  { word: 'gratitude', description: 'gratidão; sentimento de reconhecimento e apreço', useCase: 'She expressed deep gratitude for their support.' },
  { word: 'harmony', description: 'harmonia; estado de acordo, equilíbrio ou paz', useCase: 'The team worked in harmony throughout the project.' },
  { word: 'tenacious', description: 'tenaz; persistente e determinado diante de obstáculos', useCase: 'A tenacious reporter never stops asking tough questions.' },
  { word: 'adaptable', description: 'adaptável; capaz de se ajustar a novas condições', useCase: 'Being adaptable helps you thrive in fast-changing startups.' },
  { word: 'benevolent', description: 'benevolente; bondoso e bem-intencionado', useCase: 'The benevolent donor funded scholarships for local students.' },
  { word: 'clarity', description: 'clareza; qualidade do que é claro e fácil de compreender', useCase: 'Short sentences bring more clarity to technical writing.' },
  { word: 'courage', description: 'coragem; capacidade de enfrentar o medo ou a dificuldade', useCase: 'It takes courage to admit when you are wrong.' },
  { word: 'decisive', description: 'decisivo; capaz de tomar decisões rápidas e firmes', useCase: 'Her decisive action prevented the outage from spreading.' },
  { word: 'discipline', description: 'disciplina; prática constante de manter foco e rotina', useCase: 'Learning a new language requires daily discipline.' },
  { word: 'endeavor', description: 'esforço; tentativa séria de alcançar um objetivo', useCase: 'Building a sustainable business is a challenging endeavor.' },
  { word: 'flourish', description: 'florescer; crescer ou se desenvolver com sucesso', useCase: 'Small shops began to flourish after the street was renovated.' },
  { word: 'foresight', description: 'previsão; capacidade de antecipar necessidades futuras', useCase: 'She had the foresight to back up the database first.' },
  { word: 'genuine', description: 'genuíno; autêntico e verdadeiro', useCase: 'His genuine smile put everyone at ease.' },
  { word: 'humble', description: 'humilde; modesto, sem arrogância sobre suas conquistas', useCase: 'Despite winning the award, he remained humble.' },
  { word: 'insight', description: 'discernimento; compreensão profunda de uma situação', useCase: 'The survey offered valuable insight into customer habits.' },
  { word: 'integrity', description: 'integridade; qualidade de agir com honestidade e princípios', useCase: 'We value integrity above short-term profits.' },
  { word: 'keen', description: 'perspicaz; muito interessado ou atento aos detalhes', useCase: 'She has a keen eye for design details.' },
  { word: 'meticulous', description: 'meticuloso; extremamente cuidadoso com cada detalhe', useCase: 'The watchmaker was meticulous when assembling the gears.' },
  { word: 'momentum', description: 'impulso; força adquirida que mantém algo em movimento', useCase: 'Our campaign gained momentum after the first week.' },
  { word: 'nurture', description: 'nutrir; cuidar e incentivar o crescimento de algo ou alguém', useCase: 'Great managers nurture talent within their teams.' },
  { word: 'optimism', description: 'otimismo; tendência a esperar resultados positivos', useCase: 'Her optimism kept morale high during the crunch.' },
  { word: 'patience', description: 'paciência; capacidade de esperar com calma sem frustração', useCase: 'Teaching beginners takes a lot of patience.' },
  { word: 'perceive', description: 'perceber; notar ou compreender algo pelos sentidos ou mente', useCase: 'How users perceive speed matters as much as metrics.' },
  { word: 'persist', description: 'persistir; continuar firme apesar das dificuldades', useCase: 'If you persist with daily practice, fluency will follow.' },
  { word: 'plausible', description: 'plausível; que parece razoável ou provável', useCase: 'That sounds like a plausible explanation for the delay.' },
  { word: 'profound', description: 'profundo; de grande alcance, intensidade ou significado', useCase: 'Reading that book had a profound impact on my career.' },
  { word: 'prudent', description: 'prudente; cauteloso e sensato ao tomar decisões', useCase: 'It is prudent to review the contract before signing.' },
  { word: 'reliable', description: 'confiável; que cumpre o que promete de forma consistente', useCase: 'We need a reliable internet connection for remote work.' },
  { word: 'resourceful', description: 'engenhoso; hábil em encontrar soluções rápidas e criativas', useCase: 'A resourceful engineer can debug with minimal tools.' },
  { word: 'sincere', description: 'sincero; honesto nos sentimentos e intenções', useCase: 'She offered a sincere apology for missing the meeting.' },
  { word: 'subtle', description: 'sutil; delicado e difícil de notar à primeira vista', useCase: 'There is a subtle difference between those two words.' },
  { word: 'tactful', description: 'diplomático; cuidadoso para não ofender ao falar', useCase: 'He found a tactful way to decline the invitation.' },
  { word: 'thrive', description: 'prosperar; crescer e ter sucesso em um ambiente', useCase: 'Some plants thrive even in low sunlight.' },
  { word: 'tranquil', description: 'tranquilo; calmo e livre de agitação', useCase: 'We spent a tranquil weekend by the lake.' },
  { word: 'versatile', description: 'versátil; capaz de se adaptar a muitas funções diferentes', useCase: 'JavaScript is a versatile language for web development.' },
  { word: 'vigilant', description: 'vigilante; atento para detectar possíveis problemas', useCase: 'Stay vigilant when opening links from unknown senders.' },
  { word: 'wisdom', description: 'sabedoria; capacidade de usar conhecimento e experiência com bom senso', useCase: 'Experience often brings wisdom over time.' },
  { word: 'zeal', description: 'zelo; grande entusiasmo e dedicação por uma causa', useCase: 'She approached the community project with remarkable zeal.' }
]);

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
    console.warn('Random word API failed, falling back to internal dictionary:', error.message);
  }
  return [];
}

function fillWithFallback(currentWords = []) {
  if (currentWords.length >= TARGET_WORDS_COUNT) {
    return currentWords.slice(0, TARGET_WORDS_COUNT);
  }

  const usedWords = new Set(currentWords.map((item) => item.word.toLowerCase()));
  const availableFallback = shuffle(FALLBACK_DICTIONARY).filter(
    (item) => !usedWords.has(item.word.toLowerCase())
  );
  const needed = TARGET_WORDS_COUNT - currentWords.length;

  return [...currentWords, ...availableFallback.slice(0, needed)];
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
  let translatedWords = [];

  try {
    const candidateWords = await getRandomWords();
    if (candidateWords.length > 0) {
      const dictionaryResults = await Promise.all(candidateWords.map(getDictionaryEntry));
      const validEntries = dictionaryResults.filter(Boolean).slice(0, TARGET_WORDS_COUNT);

      const translationResults = await Promise.allSettled(
        validEntries.map(async ({ word, definition, useCase }) => ({
          word,
          description: await translateToPortuguese(definition),
          useCase
        }))
      );

      translatedWords = translationResults
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value);
    }
  } catch (error) {
    console.error('Error in GET /words, injecting fallback words:', error.message);
  }

  return res.json(fillWithFallback(translatedWords));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
