<div align="center">

# 🧠 Kalkulator Neuronowy Pisma Odręcznego — Sieć CNN w Przeglądarce

**Interaktywny kalkulator pisma odręcznego oparty na konwolucyjnej sieci neuronowej (CNN) w TensorFlow.js, trenowanej na żywo w przeglądarce z automatycznym generatorem zbioru danych i bezpiecznym parserem wyrażeń.**

[![Metody Sztucznej Inteligencji](https://img.shields.io/badge/Projekt-Metody%20Sztucznej%20Inteligencji-8b5cf6?style=for-the-badge&logo=probot&logoColor=white)](#-architektura-sieci-neuronowej)
[![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-CNN%204.22-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)](#-architektura-sieci-neuronowej)
[![Chart.js](https://img.shields.io/badge/Chart.js-Live%20Metrics-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](#-features--funkcjonalności)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-CDN-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](#%EF%B8%8F-stack-technologiczny-i-specyfikacja)
[![GitHub Stars](https://img.shields.io/github/stars/Jacekarino/neuron-calculator-ai?style=for-the-badge&logo=github&color=EAB308)](https://github.com/Jacekarino/neuron-calculator-ai/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/Jacekarino/neuron-calculator-ai?style=for-the-badge&logo=github&color=6366F1)](https://github.com/Jacekarino/neuron-calculator-ai/network/members)
[![GitHub Issues](https://img.shields.io/github/issues/Jacekarino/neuron-calculator-ai?style=for-the-badge&logo=github&color=EC4899)](https://github.com/Jacekarino/neuron-calculator-ai/issues)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-22C55E?style=for-the-badge&logo=github)](https://github.com/Jacekarino/neuron-calculator-ai/pulls)

<br />

</div>

---

## 🌟 Overview / Przegląd

**Kalkulator Neuronowy Pisma Odręcznego** to aplikacja webowa typu **Single Page Application (SPA)** stworzona w ramach zajęć akademickich z przedmiotu **Metody Sztucznej Inteligencji** w Collegium Witelona Uczelnia Państwowa w Legnicy.

Głównym celem projektu jest rozpoznawanie odręcznie rysowanych symboli matematycznych przy użyciu głębokiego uczenia nadzorowanego (*Supervised Learning*, *Backpropagation*) bezpośrednio po stronie przeglądarki. Aplikacja sama generuje w pamięci syntetyczny zbiór treningowy z augmentacją danych, trenuje konwolucyjną sieć neuronową (**CNN**) w **TensorFlow.js**, a następnie w czasie rzeczywistym klasyfikuje równania rysowane przez użytkownika na wspólnym 10-znakowym płótnie i oblicza ich wynik.

Aplikacja działa całkowicie po stronie klienta (**Client-Side SPA**) z wykorzystaniem bibliotek ładowanych przez CDN — bez serwera backendowego, gotowa do bezpośredniego otwarcia lokalnie lub wdrożenia na **Cloudflare Pages**.

---

## 🧠 Architektura Sieci Neuronowej

System realizuje kompletny potok przetwarzania obrazu, uczenia nadzorowanego i wnioskowania w przeglądarce.

### 1. Przetwarzanie Wstępne Obrazu (`preprocessing.js`)
- Każda z 10 kolumn wspólnego płótna (`110×140` px) przed podaniem na sieć przechodzi standaryzację w stylu zbioru **MNIST**:
  - **Detekcja ramki ograniczającej (*Bounding Box*)**: wyznaczenie skrajnych współrzędnych tuszu (`minX`, `maxX`, `minY`, `maxY`).
  - **Skalowanie z zachowaniem proporcji (*Aspect Ratio*)**: wycięcie znaku i dopasowanie dłuższego boku do obszaru `20×20` px (z dwustopniowym antyaliasingiem).
  - **Centrowanie i normalizacja**: umieszczenie znaku centralnie na siatce `28×28` px z ~4-pikselowym marginesem i normalizacja kontrastu do przedziału `[0, 1]`.

### 2. Generator Zbioru i Augmentacja Danych (`dataset.js`)
- Aplikacja nie wymaga zewnętrznych zbiorów obrazów — generuje w pamięci **1680 próbek treningowych** (**14 klas × 120 wariantów**):
  - **14 klas symboli**: cyfry `0–9` oraz operatory `+`, `-`, `*`, `/`.
  - **Warianty alternatywne operatorów**: mnożenie (`*`) obejmuje także `x`, `×` oraz wyśrodkowaną kropkę `·` / `•`; dzielenie (`/`) obejmuje `/`, dwukropek `:` oraz znak `÷`.
  - **Różnorodność i augmentacja**: 50% wariantów typograficznych (różne kroje pisma) i 50% proceduralnych pociągnięć odręcznych z losową rotacją (`±18°`), skalowaniem, przesunięciem oraz pogrubieniem linii, potasowanych algorytmem Fishera–Yatesa.

### 3. Model Konwolucyjny CNN (`model.js`)
- Sekwencyjny model w **TensorFlow.js** kompilowany z optymalizatorem **Adam**, funkcją straty **categoricalCrossentropy** oraz metryką **accuracy**:

```text
Input (28×28×1)
  └─▶ Conv2D (16 filtrów, 3×3, ReLU) ─▶ MaxPooling2D (2×2)
        └─▶ Conv2D (32 filtry, 3×3, ReLU) ─▶ MaxPooling2D (2×2)
              └─▶ Flatten ─▶ Dropout (0.25)
                    └─▶ Dense (64, ReLU) ─▶ Dense (14, Softmax)
```

### 4. Bezpieczny Ewaluator Wyrażeń (`evaluator.js`)
- Zamiast funkcji `eval()`, aplikacja wykorzystuje własny tokenizer oraz parser rekurencyjny (*Recursive Descent Parser*), który łączy sąsiednie cyfry w liczby wielocyfrowe, przestrzega kolejności wykonywania działań (`*`, `/` przed `+`, `-`), obsługuje jednoargumentowy minus i zgłasza czytelne błędy (np. dzielenie przez zero lub brakujący argument).

---

## ✨ Features / Funkcjonalności

- 🧠 **Trening Sieci CNN na Żywo** — Suwak wyboru liczby epok (`5–50`), pasek postępu oraz akceleracja WebGL/CPU w TensorFlow.js.
- 📈 **Wykres Procesu Uczenia (Chart.js)** — Dwuosiowy wykres aktualizowany po każdej epoce, pokazujący spadek funkcji straty (*Loss*) i wzrost dokładności (*Accuracy %*).
- ✍️ **Wspólne 10-Znakowe Płótno** — Jedno białe pole rysowania (`1100×140` px) z delikatną siatką pomocniczą i pionowymi liniami podziału w warstwie CSS (obsługa myszy i dotyku).
- 🔍 **Transparentność Predykcji** — Pod każdą kolumną widoczny jest znormalizowany podgląd wejścia `28×28` px, rozpoznany symbol z pewnością (%) oraz rozkład prawdopodobieństw **Top-3 Softmax**.
- ➗ **Obsługa Alternatywnych Operatorów** — Naturalne rozpoznawanie `x` / `·` jako mnożenia oraz `:` / `÷` jako dzielenia.
- 🧮 **Ewaluacja Wyrażeń w Czasie Rzeczywistym** — Natychmiastowe składanie równania (w tym liczb wielocyfrowych) i obliczanie wyniku wraz z walidacją błędów składniowych.
- 🎨 **Nowoczesny Dark Mode (Material You)** — Ciemny motyw inspirowany Android Material Design 3 z czytelną typografią (`Plus Jakarta Sans` + `JetBrains Mono`).
- ⚡ **Zero Build / Cloudflare Pages Ready** — Czysta aplikacja SPA bez procesu budowania, gotowa do natychmiastowego hostowania statycznego.

---

## 📋 Obsługiwane Symbole (14 Klas)

| Kategoria | Klasa wyjściowa | Rozpoznawane zapisy | Uwagi |
| :--- | :--- | :--- | :--- |
| **Cyfry** | `0` – `9` | `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9` | Sąsiednie cyfry łączone są w liczby wielocyfrowe (np. `1` i `2` → `12`) |
| **Dodawanie** | `+` | `+` | Operator binarny oraz jednoargumentowy |
| **Odejmowanie** | `-` | `-` | Operator binarny oraz liczba ujemna (np. `-5 + 3`) |
| **Mnożenie** | `*` | `*`, `x`, `×`, `·`, `•` | Wyższy priorytet niż `+` i `-` |
| **Dzielenie** | `/` | `/`, `:`, `÷` | Wyższy priorytet niż `+` i `-`, z ochroną przed dzieleniem przez `0` |

---

## 🛠️ Stack Technologiczny i Specyfikacja

| Warstwa | Technologie | Rola w systemie |
| :--- | :--- | :--- |
| **Preprocessing Obrazu** | JavaScript (`preprocessing.js`) | Detekcja bounding box, skalowanie z zachowaniem proporcji i centrowanie `28×28` px |
| **Generator Zbioru** | JavaScript (`dataset.js`) | Syntetyczny zbiór `1680` próbek (14 klas × 120 wariantów) z augmentacją geometryczną |
| **Sieć Neuronowa (CNN)** | TensorFlow.js `4.22.0` (`model.js`) | Budowa, kompilacja, trening (`model.fit`) i predykcja Softmax (`predict28x28`) |
| **Wizualizacja Treningu** | Chart.js `4.4.7` (`chart.js`) | Wykres liniowy `Loss` i `Accuracy %` aktualizowany po każdej epoce |
| **Parser Matematyczny** | JavaScript (`evaluator.js`) | Bezpieczny tokenizer i parser rekurencyjny (*Recursive Descent*) bez `eval()` |
| **Kontroler & UI State** | JavaScript (`app.js`) | Obsługa 10-kolumnowego płótna (*Pointer Events*), suwaka epok i ekranu wyniku |
| **Interfejs & Stylistyka** | HTML5 + Tailwind CSS + `styles.css` | Ciemny motyw **Material You**, responsywne karty oraz CSS-owa nakładka kolumn |

---

## 💻 Getting Started / Uruchomienie Lokalne

Aplikacja jest w pełni statyczna i nie wymaga instalowania Node.js, npm, Pythona ani żadnych narzędzi budujących.

### 1. Pobierz repozytorium
```bash
git clone https://github.com/Jacekarino/neuron-calculator-ai.git
```

### 2. Otwórz w przeglądarce
Wystarczy dwukrotnie kliknąć plik `index.html` lub uruchomić go z poziomu terminala:

```powershell
# Na Windows (PowerShell)
Start-Process index.html

# Na macOS
open index.html

# Na Linux
xdg-open index.html
```

#### Alternatywnie: uruchomienie z lokalnym serwerem HTTP
```bash
# Używając Pythona
python -m http.server 8000

# Używając Node / npx
npx serve .
```

### 3. Wdrożenie na Cloudflare Pages
1. Połącz repozytorium GitHub z **Cloudflare Pages**.
2. Pozostaw pole **Build command** puste.
3. Ustaw **Build output directory** na `/`.

---

## 📂 Struktura Projektu

```text
neuron-calculator-ai/
├── css/
│   └── styles.css          # STYLISTYKA: Motyw Material You (Dark Mode), siatka i podziały kolumn
├── js/
│   ├── preprocessing.js    # PREPROCESSING: Bounding box, aspect ratio i standaryzacja 28×28 px
│   ├── dataset.js          # GENERATOR DANYCH: 14 klas × 120 wariantów z augmentacją
│   ├── model.js            # SIEĆ CNN: Definicja warstw TensorFlow.js, trening i predykcja
│   ├── evaluator.js        # PARSER: Tokenizer i parser rekurencyjny wyrażeń matematycznych
│   ├── chart.js            # WYKRES: Konfiguracja i aktualizacja wykresu Loss / Accuracy
│   └── app.js              # KONTROLER: Obsługa 10-kolumnowego płótna, suwaka epok i DOM
├── index.html              # Główny szkielet aplikacji SPA (panele treningu, kalkulatora i wyniku)
└── README.md               # Dokumentacja techniczna projektu
```

---

## 🤝 Contributing / Wkład w projekt

Wszelkie sugestie, usprawnienia augmentacji danych oraz rozwój parsera są mile widziane!

1. Sforkuj projekt (**Fork**)
2. Utwórz nową gałąź funkcjonalną (`feature/NowaFunkcja`)
3. Zatwierdź swoje zmiany
4. Wypchnij gałąź do swojego forka
5. Otwórz **Pull Request**

---

## 📬 Kontakt

**Jacek Kowalczyk** (Album: 44921)  
*Wydział Nauk Technicznych i Ekonomicznych — Collegium Witelona Uczelnia Państwowa w Legnicy*

- 📧 Email studencki: [jacek.kowalczyk.inf@studenci.collegiumwitelona.pl](mailto:jacek.kowalczyk.inf@studenci.collegiumwitelona.pl)
- 📧 Email kontaktowy: [jacekarino@duck.com](mailto:jacekarino@duck.com)
- 🐙 Profil GitHub: [@Jacekarino](https://github.com/Jacekarino)

---

<div align="center">

Made with ♡ by [**Jacekarino**](https://github.com/Jacekarino)

</div>
