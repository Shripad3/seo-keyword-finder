import React, { useState, useMemo } from "react";

function getTypeLabel(words) {
  if (words === 1) return "single";
  if (words === 2) return "2-gram";
  if (words === 3) return "3-gram";
  return `${words}-gram`;
}

function toCSV(rows) {
  const headers = [
    "phrase",
    "type",
    "count",
    "density",
    "inTitle",
    "inH1",
    "inH2",
  ];

  const escapeCell = (value) => {
    const str = String(value ?? "");
    // escape quotes by doubling them, wrap in quotes if needed
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(","), // header row
    ...rows.map((r) =>
      [
        r.phrase,
        getTypeLabel(r.words),
        r.count,
        r.density.toFixed(2),
        r.inTitle ? "yes" : "no",
        r.inH1 ? "yes" : "no",
        r.inH2 ? "yes" : "no",
      ]
        .map(escapeCell)
        .join(",")
    ),
  ];

  return lines.join("\n");
}

function App() {
  console.log("APP VERSION >>> 9999");

  const [minCount, setMinCount] = useState(2);
  const [maxNgram, setMaxNgram] = useState(2);
  const [status, setStatus] = useState("");
  const [keywords, setKeywords] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState("count"); // phrase | type | count | density | title | h1 | h2
  const [sortDirection, setSortDirection] = useState("desc"); // asc | desc

  const [selectedPhrase, setSelectedPhrase] = useState(null);

  // New accuracy options
  const [ignoreNumbers, setIgnoreNumbers] = useState(true);
  const [brandName, setBrandName] = useState("");
  const [language, setLanguage] = useState("en"); // en, es, de, fr, it, nl

  const [showSingles, setShowSingles] = useState(true);
  const [show2gram, setShow2gram] = useState(true);
  const [show3gram, setShow3gram] = useState(true);

  const analyzePage = async () => {
    try {
      setStatus("Analyzing page...");
      setKeywords([]);
      setSelectedPhrase(null);
      if (maxNgram == 1) {
        setShowSingles(true);
        setShow2gram(false);
        setShow3gram(false);
      } else if (maxNgram == 2) {
        setShowSingles(true);
        setShow2gram(true);
        setShow3gram(false);
      } else {
        setShowSingles(true);
        setShow2gram(true);
        setShow3gram(true);
      }
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: analyzePageKeywords,
        args: [
          {
            minCount,
            maxNgram,
            ignoreNumbers,
            brandName,
            language,
          },
        ],
      });

      setKeywords(result);
      setStatus(`Found ${result.length} keyword phrases`);
    } catch (err) {
      console.error(err);
      setStatus("Error analyzing page. See console.");
    }
  };

  const handleSort = (field) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return prevField;
      } else {
        if (field === "phrase" || field === "type") {
          setSortDirection("asc");
        } else {
          setSortDirection("desc");
        }
        return field;
      }
    });
  };

  const sortIndicator = (field) => {
    if (sortField !== field) return "";
    return sortDirection === "asc" ? " ▲" : " ▼";
  };

  const filteredAndSortedKeywords = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    let list = keywords;
    if (term) {
      list = list.filter((k) => k.phrase.toLowerCase().includes(term));
    }
    list = list.filter((k) => {
      if (k.words === 1 && !showSingles) return false;
      if (k.words === 2 && !show2gram) return false;
      if (k.words === 3 && !show3gram) return false;
      return true;
    });
    const sorted = [...list].sort((a, b) => {
      const dir = sortDirection === "asc" ? 1 : -1;

      switch (sortField) {
        case "phrase":
          return a.phrase.localeCompare(b.phrase) * dir;
        case "type":
          return (a.words - b.words) * dir;
        case "count":
          return (a.count - b.count) * dir;
        case "density":
          return (a.density - b.density) * dir;
        case "title":
          return ((a.inTitle ? 1 : 0) - (b.inTitle ? 1 : 0)) * dir;
        case "h1":
          return ((a.inH1 ? 1 : 0) - (b.inH1 ? 1 : 0)) * dir;
        case "h2":
          return ((a.inH2 ? 1 : 0) - (b.inH2 ? 1 : 0)) * dir;
        default:
          return 0;
      }
    });

    return sorted;
  }, [
    keywords,
    searchTerm,
    sortField,
    sortDirection,
    showSingles,
    show2gram,
    show3gram,
  ]);

  const handleRowClick = async (phrase) => {
    try {
      setSelectedPhrase(phrase);
      setStatus(`Highlighting "${phrase}" on page…`);

      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: highlightKeywordOnPage,
        args: [phrase],
      });

      setStatus(`Highlighted "${phrase}" on page`);
    } catch (err) {
      console.error(err);
      setStatus("Error highlighting on page.");
    }
  };

  const exportCSV = async () => {
    try {
      if (!filteredAndSortedKeywords.length) return;

      const csv = toCSV(filteredAndSortedKeywords);

      // create blob + download
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);

      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      const hostname = (() => {
        try {
          return new URL(tab.url).hostname.replace(/^www\./, "");
        } catch {
          return "page";
        }
      })();

      const filename = `keywords-${hostname}.csv`;

      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      URL.revokeObjectURL(url);

      setStatus(`Exported CSV: ${filename}`);
    } catch (err) {
      console.error(err);
      setStatus("Failed to export CSV.");
    }
  };

  return (
    <div className="app">
      <h1>SEO Keyword Finder V2</h1>

      <div className="btn-row">
        <button className="primary-btn" onClick={analyzePage}>
          Analyze this page
        </button>

        <button
          className="primary-btn"
          onClick={exportCSV}
          disabled={filteredAndSortedKeywords.length === 0}
          title={
            filteredAndSortedKeywords.length === 0
              ? "Analyze a page first"
              : "Export current results"
          }
        >
          Export CSV
        </button>
      </div>

      <div className="status-helper">
        Click on any row to highlight that phrase on the page.
      </div>

      <div className="status">
        {status}
        {selectedPhrase && keywords.length > 0 && (
          <div className="status-sub">
            Clicked phrase: <strong>{selectedPhrase}</strong>
          </div>
        )}
      </div>

      {/* Top controls */}
      <h2 className="section-title">Scan settings</h2>
      <div className="controls">
        <label>
          Min occurrences (filter noise):
          <input
            type="number"
            min={1}
            value={minCount}
            onChange={(e) => setMinCount(Number(e.target.value) || 1)}
          />
        </label>

        <label>
          Max phrase length:
          <select
            value={maxNgram}
            onChange={(e) => setMaxNgram(Number(e.target.value))}
          >
            <option value={1}>1-word</option>
            <option value={2}>2-word</option>
            <option value={3}>3-word</option>
          </select>
        </label>
      </div>

      {/* New accuracy controls row */}
      <h2 className="section-title">Refinement</h2>
      <div className="controls controls-secondary">
        <label>
          Language:
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="de">German</option>
            <option value="fr">French</option>
            <option value="it">Italian</option>
            <option value="nl">Dutch</option>
          </select>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={ignoreNumbers}
            onChange={(e) => setIgnoreNumbers(e.target.checked)}
          />
          Ignore numbers
        </label>
      </div>

      <div className="brand-row">
        <label>
          Exclude brand name:
          <input
            type="text"
            placeholder="e.g. amazon, shopify..."
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
          />
        </label>
      </div>

      {/* 🔎 search filter */}
      <h2 className="section-title">Results</h2>
      <div className="search-row">
        <input
          type="text"
          placeholder="Filter by keyword phrase…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <div className="checkboxes">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={showSingles}
            onChange={(e) => setShowSingles(e.target.checked)}
          />
          Show 1-word phrases
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={show2gram}
            onChange={(e) => setShow2gram(e.target.checked)}
          />
          Show 2-word phrases
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={show3gram}
            onChange={(e) => setShow3gram(e.target.checked)}
          />
          Show 3-word phrases
        </label>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th onClick={() => handleSort("phrase")} className="th-sortable">
                Keyword / Phrase{sortIndicator("phrase")}
              </th>
              <th
                onClick={() => handleSort("type")}
                className="th-sortable type-col"
              >
                Type{sortIndicator("type")}
              </th>
              <th onClick={() => handleSort("count")} className="th-sortable">
                Count{sortIndicator("count")}
              </th>
              <th onClick={() => handleSort("density")} className="th-sortable">
                Density %{sortIndicator("density")}
              </th>
              <th onClick={() => handleSort("title")} className="th-sortable">
                Title{sortIndicator("title")}
              </th>
              <th onClick={() => handleSort("h1")} className="th-sortable">
                H1{sortIndicator("h1")}
              </th>
              <th onClick={() => handleSort("h2")} className="th-sortable">
                H2{sortIndicator("h2")}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedKeywords.length > 0 ? (
              filteredAndSortedKeywords.map((kw) => {
                let rowClass = "row-clickable";
                if (kw.density > 3) {
                  rowClass += " row-bad-high";
                } else if (kw.count === 1 && kw.inTitle) {
                  rowClass += " row-bad-low";
                }
                if (selectedPhrase === kw.phrase) {
                  rowClass += " row-selected";
                }

                return (
                  <tr
                    key={kw.phrase}
                    className={rowClass}
                    onClick={() => handleRowClick(kw.phrase)}
                  >
                    <td>{kw.phrase}</td>
                    <td>{getTypeLabel(kw.words)}</td>
                    <td>{kw.count}</td>
                    <td>{kw.density.toFixed(2)}</td>
                    <td>{kw.inTitle ? "✅" : ""}</td>
                    <td>{kw.inH1 ? "✅" : ""}</td>
                    <td>{kw.inH2 ? "✅" : ""}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  style={{ textAlign: "center", fontStyle: "italic" }}
                >
                  No data{searchTerm ? " after filtering" : ""}. Click "Analyze
                  this page".
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Runs in the page context (injected via chrome.scripting.executeScript).
 * Uses DOM walking to skip nav/header/footer/aside & ad/boilerplate sections.
 */
function analyzePageKeywords(options) {
  const {
    minCount = 2,
    maxNgram = 2,
    ignoreNumbers = true,
    brandName = "",
    language = "en",
  } = options || {};

  // --- Stopwords by language (simple lists, can be expanded later) ---
  const STOPWORDS_BY_LANG = {
    en: [
      "the",
      "and",
      "a",
      "an",
      "of",
      "to",
      "in",
      "for",
      "on",
      "at",
      "by",
      "with",
      "is",
      "it",
      "that",
      "this",
      "as",
      "are",
      "be",
      "or",
      "from",
      "was",
      "were",
      "but",
      "if",
      "not",
      "can",
      "will",
      "your",
      "you",
      "i",
      "we",
      "they",
      "our",
      "he",
      "she",
      "his",
      "her",
      "their",
      "them",
      "us",
      "do",
      "does",
      "did",
      "have",
      "has",
      "had",
      "so",
      "than",
      "then",
      "there",
      "here",
      "what",
      "when",
      "where",
      "who",
      "why",
      "how",
      "which",
    ],
    es: [
      "el",
      "la",
      "los",
      "las",
      "y",
      "o",
      "de",
      "del",
      "a",
      "un",
      "una",
      "es",
      "en",
      "para",
      "por",
      "con",
      "que",
      "se",
      "su",
      "sus",
      "como",
      "más",
      "menos",
      "muy",
      "este",
      "esta",
      "estos",
      "estas",
      "eso",
      "esa",
      "eso",
      "pero",
      "si",
      "no",
    ],
    de: [
      "der",
      "die",
      "das",
      "und",
      "oder",
      "zu",
      "von",
      "mit",
      "auf",
      "im",
      "in",
      "ist",
      "es",
      "ein",
      "eine",
      "als",
      "auch",
      "nicht",
      "für",
      "an",
      "am",
      "den",
      "dem",
      "des",
    ],
    fr: [
      "le",
      "la",
      "les",
      "un",
      "une",
      "et",
      "ou",
      "de",
      "du",
      "des",
      "en",
      "pour",
      "avec",
      "est",
      "ce",
      "cet",
      "cette",
      "ces",
      "qui",
      "que",
      "dans",
      "sur",
      "au",
      "aux",
      "ne",
      "pas",
    ],
    it: [
      "il",
      "lo",
      "la",
      "i",
      "gli",
      "le",
      "un",
      "una",
      "e",
      "o",
      "di",
      "da",
      "in",
      "con",
      "per",
      "su",
      "che",
      "non",
      "è",
      "sono",
      "al",
      "allo",
      "alla",
      "ai",
      "agli",
      "alle",
    ],
    nl: [
      "de",
      "het",
      "een",
      "en",
      "of",
      "in",
      "op",
      "aan",
      "met",
      "voor",
      "naar",
      "is",
      "zijn",
      "was",
      "waren",
      "dat",
      "dit",
      "die",
      "hier",
      "daar",
      "niet",
      "wel",
    ],
  };

  const baseStopwords = STOPWORDS_BY_LANG[language] || STOPWORDS_BY_LANG.en;
  const stopwords = new Set(baseStopwords);

  const brandTokens = brandName
    ? brandName
        .toLowerCase()
        .split(/[^a-z0-9]+/g)
        .filter(Boolean)
    : [];
  const brandSet = new Set(brandTokens);

  function isBoilerplateElement(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName;

    if (["NAV", "HEADER", "FOOTER", "ASIDE", "SCRIPT", "STYLE"].includes(tag)) {
      return true;
    }

    const role = el.getAttribute && el.getAttribute("role");
    if (
      role &&
      ["navigation", "banner", "contentinfo", "complementary"].includes(role)
    ) {
      return true;
    }

    const cls = (el.className || "").toString().toLowerCase();
    const id = (el.id || "").toString().toLowerCase();
    const combo = cls + " " + id;

    if (
      /nav|menu|sidebar|footer|header|cookie|banner|signup|login|subscribe|newsletter|modal|dialog|popup|promo|advert|ads|ad-|sponsored|tracking/i.test(
        combo
      )
    ) {
      return true;
    }

    return false;
  }

  function collectMainText() {
    if (!document.body) return "";

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const value = node.nodeValue;
          if (!value || !value.trim()) {
            return NodeFilter.FILTER_REJECT;
          }
          let el = node.parentElement;
          if (!el) return NodeFilter.FILTER_REJECT;

          // Skip script/style & boilerplate ancestors
          while (el) {
            if (isBoilerplateElement(el)) {
              return NodeFilter.FILTER_REJECT;
            }
            el = el.parentElement;
          }

          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let text = "";
    let n;
    while ((n = walker.nextNode())) {
      text += " " + n.nodeValue;
    }
    return text;
  }

  function tokenizeAll(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter((w) => {
        if (!w) return false;
        if (ignoreNumbers && /^[0-9]+$/.test(w)) return false;
        return true;
      });
  }

  function tokenizeNoStop(text) {
    return tokenizeAll(text).filter((w) => !stopwords.has(w));
  }

  const title = document.title || "";
  const h1Text = Array.from(document.querySelectorAll("h1"))
    .map((el) => el.innerText || "")
    .join(" ");
  const h2Text = Array.from(document.querySelectorAll("h2"))
    .map((el) => el.innerText || "")
    .join(" ");

  const bodyText = collectMainText();

  const bodyTokensAll = tokenizeAll(bodyText);
  const totalWords = bodyTokensAll.length || 1;

  const titleTokens = tokenizeNoStop(title);
  const h1Tokens = tokenizeNoStop(h1Text);
  const h2Tokens = tokenizeNoStop(h2Text);

  const titleSet = new Set(titleTokens);
  const h1Set = new Set(h1Tokens);
  const h2Set = new Set(h2Tokens);

  const counts = {};

  function countNgrams(tokens, n) {
    for (let i = 0; i <= tokens.length - n; i++) {
      const phraseTokens = tokens.slice(i, i + n);

      // Skip phrases that are ONLY stopwords
      const allStop = phraseTokens.every((t) => stopwords.has(t));
      if (allStop) continue;

      // Skip phrases that are only brand tokens (or a single brand token)
      const allBrand = phraseTokens.every((t) => brandSet.has(t));
      if (
        brandSet.size &&
        (allBrand ||
          (phraseTokens.length === 1 && brandSet.has(phraseTokens[0])))
      ) {
        continue;
      }

      const phrase = phraseTokens.join(" ");
      if (!counts[phrase]) {
        counts[phrase] = { count: 0, words: n };
      }
      counts[phrase].count += 1;
    }
  }

  for (let n = 1; n <= maxNgram; n++) {
    countNgrams(bodyTokensAll, n);
  }

  const results = [];

  for (const [phrase, data] of Object.entries(counts)) {
    if (data.count < minCount) continue;

    const phraseTokens = phrase.split(" ");
    const phraseWordCount = data.words;
    const density = (phraseWordCount * data.count * 100) / totalWords;

    const inTitle = phraseTokens.every((t) => titleSet.has(t));
    const inH1 = phraseTokens.every((t) => h1Set.has(t));
    const inH2 = phraseTokens.every((t) => h2Set.has(t));

    results.push({
      phrase,
      count: data.count,
      words: phraseWordCount,
      density,
      inTitle,
      inH1,
      inH2,
    });
  }

  results.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.density - a.density;
  });

  return results.slice(0, 100);
}

/**
 * Runs in the page context to highlight all occurrences of a given phrase.
 */
function highlightKeywordOnPage(phrase) {
  if (!phrase) return;

  const MARK_ATTR = "data-seo-kf";
  const phraseLower = phrase.toLowerCase();

  // Remove previous highlights we added
  document.querySelectorAll(`mark[${MARK_ATTR}="1"]`).forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(mark.textContent), mark);
    parent.normalize();
  });

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (["SCRIPT", "STYLE", "NOSCRIPT"].includes(tag)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );

  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    textNodes.push(node);
  }

  textNodes.forEach((textNode) => {
    const text = textNode.nodeValue;
    const lower = text.toLowerCase();

    let idx = lower.indexOf(phraseLower);
    if (idx === -1) return;

    const parent = textNode.parentNode;
    const frag = document.createDocumentFragment();
    let lastIndex = 0;

    while (idx !== -1) {
      if (idx > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, idx)));
      }

      const mark = document.createElement("mark");
      mark.setAttribute(MARK_ATTR, "1");
      mark.textContent = text.slice(idx, idx + phrase.length);
      frag.appendChild(mark);

      lastIndex = idx + phrase.length;
      idx = lower.indexOf(phraseLower, lastIndex);
    }

    if (lastIndex < text.length) {
      frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    parent.replaceChild(frag, textNode);
  });
}

export default App;
