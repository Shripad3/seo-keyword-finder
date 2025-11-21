# 📘 SEO Keyword Finder — Chrome Extension (React + Vite)

A fast, lightweight Chrome extension that analyzes any webpage and extracts SEO-friendly keyword phrases in real time.
Built with **React**, **Vite**, and **Chrome Extensions Manifest V3**.

---

## 🚀 Features

### 🔍 Keyword Extraction

* Extract **1-gram**, **2-gram**, and **3-gram** keyword phrases
* Accurate frequency counting
* Keyword density calculation
* Detects presence in **Title**, **H1**, and **H2**

### ✨ Smart Text Processing

* Skips boilerplate text (nav, header, footer, ads, popups, scripts, etc.)
* Multi-language stopword support (EN, ES, DE, FR, IT, NL)
* Option to **ignore numbers**
* Option to **exclude brand names**
* Removes fake matches and improves phrase accuracy

### 🎛 Filtering & Controls

* Sortable columns (phrase, type, frequency, density, title, H1, H2)
* Search filter
* Toggle visibility of 1-gram / 2-gram / 3-gram phrases
* Max N-gram limit
* Minimum occurrence filter to remove noise

### 🔦 Page Highlighting

Click any row to instantly highlight every instance of the phrase directly on the webpage.

### ⚡ Performance

* Powered by Vite (fast builds & loads)
* Efficient DOM-text extraction
* Minimal bundle size
* Smooth UI with React hooks

---

## 🛠 Tech Stack

| Area               | Technology                         |
| ------------------ | ---------------------------------- |
| UI / Logic         | **React (Hooks)**                  |
| Build              | **Vite**                           |
| Extension Platform | **Chrome Extensions MV3**          |
| APIs Used          | `chrome.scripting`, DOM TreeWalker |
| Language           | JavaScript / JSX                   |

---

## 📦 Installation (Developer Mode)

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/seo-keyword-finder.git
   cd seo-keyword-finder
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Build the extension**

   ```bash
   npm run build
   ```

4. **Load in Chrome**

   * Go to `chrome://extensions`
   * Enable **Developer Mode**
   * Click **Load Unpacked**
   * Select the **dist/** folder

---

## 📁 Project Structure

```
seo-keyword-finder/
│
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   └── ...React components
│
├── public/
│   └── manifest.json
│
├── dist/              # Generated after build — loaded into Chrome
├── package.json
├── vite.config.js
└── README.md
```

---

## 🎯 Future Improvements (Roadmap)

* CSV / JSON Export
* Saved User Presets
* Multi-keyword highlighting
* Keyword clusters / topic grouping
* NLP enhancements using stemming/lemmatization
* Support for Spanish / German accents and Unicode tokenization
* Dark mode UI
* Chrome Web Store release

---

## 🧑‍💻 Author

Built by **Shripad** (browser extensions + web development).
If you improve the project, feel free to submit PRs or open issues!

---

## ⭐ Like this project?

Give it a **star** on GitHub — it helps a ton.

---
