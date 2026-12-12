import React, { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import CodeBlock from "@theme/CodeBlock";
import Tabs from "@theme/Tabs";
import TabItem from "@theme/TabItem";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import useBaseUrl from "@docusaurus/useBaseUrl";
import HeroField from "../components/HeroField";
import agentPrompt from "../agentPrompt";
import exampleData from "../examples.json";
import styles from "./styles.module.css";

const examples = [
  {
    id: "plural",
    label: "Plurals",
    line: 3,
    code: `<fbt desc="Unread messages in the inbox">
  You have
  <fbt:plural count="{{ $count }}" name="count"
              showCount="yes" many="unread messages">
    unread message
  </fbt:plural>.
</fbt>`,
    note: (
      <>
        English and German have two forms. Slovak has three (1, 2–4, 5+), Polish uses the form of 2–4 also for
        22–24, Russian uses the form of 1 also for 21, Turkish keeps the noun singular after a number, and Japanese
        has no plural at all. Translators just fill in the forms of their language.
      </>
    ),
  },
  {
    id: "name",
    label: "Names & gender",
    line: 2,
    code: `<fbt desc="Notification about a shared photo">
  <fbt:name name="name" gender="{{ $user->gender }}">
    {{ $user->name }}
  </fbt:name>
  shared a photo with you.
</fbt>`,
    note: (
      <>
        In Slovak, Polish and Russian, the verb changes with the gender of the person (zdieľal / zdieľala,
        udostępnił / udostępniła, поделился / поделилась). English, German, Turkish and Japanese keep one sentence.
      </>
    ),
  },
  {
    id: "enum",
    label: "Enums",
    line: 3,
    code: `<fbt desc="Status of an order">
  Your order has been
  <fbt:enum enum-range="{{ json_encode([
    'shipped' => 'shipped',
    'delivered' => 'delivered',
    'cancelled' => 'cancelled',
  ]) }}" value="{{ $order->status }}" />.
</fbt>`,
    note: (
      <>
        Every value becomes a whole sentence for translators, so they can change the word order and the grammar,
        not just a single word.
      </>
    ),
  },
  {
    id: "pronoun",
    label: "Pronouns",
    line: 4,
    code: `<fbt desc="Notification about an updated profile">
  <fbt:param name="name">{{ $user->name }}</fbt:param>
  updated
  <fbt:pronoun type="possessive" human="true"
               gender="{{ $user->pronounGender }}" />
  profile.
</fbt>`,
    note: (
      <>
        English and German pick his / her / their. Slovak, Polish and Russian use the same reflexive pronoun for
        everyone (svoj, swój, свой), but the verb changes instead. Turkish and Japanese have no gendered pronouns at
        all.
      </>
    ),
  },
];

const features = [
  {
    title: "Inline translations",
    description: (
      <>
        Write texts right where they're used, in Blade with <code>@fbt</code> or in PHP with <code>fbt()</code>. No
        translation keys, no language files to keep in sync.
      </>
    ),
  },
  {
    title: "Grammar done right",
    description: (
      <>
        Plurals, genders and names are variations translators fill in. Every language gets correct sentences, even
        with three plural forms or gendered verbs.
      </>
    ),
  },
  {
    title: "Proven at Facebook",
    description: (
      <>
        A port of <a href="https://github.com/facebook/fbt">fbt</a>, the framework Facebook built to translate its
        apps. Same source strings, same translation formats.
      </>
    ),
  },
  {
    title: "Easy setup",
    description: (
      <>
        One Composer package, artisan commands to collect and translate texts. Store translations in JSON files or
        in the database.
      </>
    ),
  },
  {
    title: "Translate in context",
    description: (
      <>
        <Link to="/docs/inline_translating">Inline translating</Link> lets translators edit texts right on the
        page, where they see how they're used.
      </>
    ),
  },
  {
    title: "Built for Laravel",
    description: (
      <>
        Blade directives, the locale of the application, the signed-in user as viewer context, and clean state for
        Octane requests and queued jobs.
      </>
    ),
  },
];


const plateLocales = ["en_US", "sk_SK", "pl_PL", "ru_RU"];

function Decode({ text }) {
  const last = useRef({ text, from: text, stamp: 0 });
  if (last.current.text !== text) {
    last.current = { text, from: last.current.text, stamp: last.current.stamp + 1 };
  }
  const { from, stamp } = last.current;
  const oldWords = from.split(" ").map((word) => Array.from(word));

  let order = 0;
  const words = text.split(" ").map((word, w) => {
    const letters = Array.from(word).map((letter, i) => {
      if (from === text || oldWords[w]?.[i] === letter) {
        return letter;
      }
      return (
        <span key={`${w}-${i}-${stamp}`} className={styles.roll} style={{ "--roll": order++ }}>
          {letter}
        </span>
      );
    });
    return (
      <React.Fragment key={w}>
        {w > 0 && " "}
        <span className={styles.word}>{letters}</span>
      </React.Fragment>
    );
  });

  return (
    <>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true">{words}</span>
    </>
  );
}

// Takes the size of its longest variant, so switching never changes the layout's height.
function SteadyDecode({ text, variants }) {
  return (
    <span className={styles.steady}>
      {variants.map((variant) => (
        <span key={variant} className={styles.steadySizer} aria-hidden="true">
          {variant}
        </span>
      ))}
      <span className={styles.steadyLive}>
        <Decode text={text} />
      </span>
    </span>
  );
}

const DEMO_COUNTS = [1, 3, 5, 21, 22];
const DEMO_STEP_MS = 850;

function Plate() {
  const plural = exampleData.examples.pluralRange;
  const [count, setCount] = useState(3);
  const demo = useRef([]);

  const stopDemo = () => {
    demo.current.forEach(clearTimeout);
    demo.current = [];
  };

  // Steps through the counts once on load, under five seconds; any interaction stops it.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    demo.current = DEMO_COUNTS.map((n, i) => setTimeout(() => setCount(n), 700 + i * DEMO_STEP_MS));
    return stopDemo;
  }, []);

  return (
    <figure className={styles.plate} data-field-clear onPointerEnter={stopDemo} onFocus={stopDemo} onTouchStart={stopDemo}>
      <div className={styles.plateHead}>
        <label htmlFor="plate-count">
          <code>$count</code>
        </label>
        <input
          id="plate-count"
          className={styles.countRange}
          type="range"
          min="0"
          max={plural.length - 1}
          value={count}
          aria-valuetext={plural[count].outputs.en_US}
          onChange={(event) => {
            stopDemo();
            setCount(Number(event.target.value));
          }}
        />
        <output htmlFor="plate-count" className={styles.countValue}>
          {count}
        </output>
      </div>
      <ul className={styles.plateList}>
        {plateLocales.map((id) => (
          <li key={id}>
            <span className={styles.plateLang}>
              <code>{id}</code>
              {exampleData.locales[id]}
            </span>
            <span className={styles.plateText} lang={id.replace("_", "-")}>
              <SteadyDecode text={plural[count].outputs[id]} variants={plural.map((example) => example.outputs[id])} />
            </span>
          </li>
        ))}
      </ul>
      <figcaption className={styles.plateCaption}>
        Drag the count. Every sentence is rendered by fbt from the plural example below.
      </figcaption>
    </figure>
  );
}

const installCommand = "composer require richarddobron/laravel-fbt";

function InstallCommand() {
  const [status, setStatus] = useState("idle");

  const copy = () => {
    navigator.clipboard
      .writeText(installCommand)
      .then(() => setStatus("copied"))
      .catch(() => setStatus("failed"))
      .finally(() => setTimeout(() => setStatus("idle"), 1600));
  };

  return (
    <div className={styles.command} data-field-clear>
      <code>
        <span className={styles.commandPrompt} aria-hidden="true">
          ${" "}
        </span>
        {installCommand}
      </code>
      <button
        type="button"
        className={clsx(styles.copyKey, status === "copied" && styles.copyKeyDone)}
        onClick={copy}
      >
        {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy"}
      </button>
      <span className={styles.srOnly} role="status">
        {status === "copied" ? "Command copied" : status === "failed" ? "Copying failed" : ""}
      </span>
    </div>
  );
}

const keyFiles = `// lang/en/inbox.php
'new' => 'You have one new message'
  . '|You have :count new messages',

// lang/sk/inbox.php: ranges written by hand
'new' => '{1} Máte novú správu'
  . '|[2,4] Máte :count nové správy'
  . '|[5,*] Máte :count nových správ',

trans_choice('inbox.new', $count);`;

const fbtCall = `fbt(
  'You have ' .
    fbt::plural('a new message', $count, [
      'showCount' => 'ifMany',
      'many' => 'new messages',
    ]) . '.',
  'Inbox counter in the page header'
);`;

const keyProblems = [
  "Translators see inbox.new, not a sentence.",
  "Plural rules are written by hand for every language.",
  "Keys and the English text drift apart.",
  "A link splits the sentence into fragments.",
];

const pluralForms = [
  { count: 2, language: "English", forms: "1; not 1" },
  { count: 3, language: "Slovak", forms: "1; 2–4; 0 or 5+" },
  { count: 3, language: "Russian", forms: "1, 21; 2–4, 22–24; 5–20" },
  { count: 6, language: "Arabic", forms: "0; 1; 2; 3–10; 11–99; 100+" },
  { count: 1, language: "Japanese", forms: "no plural forms" },
];

const meaningLanguages = {
  sk: { name: "Slovak", own: "Slovenčina" },
  de: { name: "German", own: "Deutsch" },
  pl: { name: "Polish", own: "Polski" },
  ru: { name: "Russian", own: "Русский" },
};

const meanings = [
  {
    word: "Post",
    means: "a post, to publish, mail",
    t: { sk: "príspevok, uverejniť, pošta", de: "Beitrag, veröffentlichen, Post", pl: "wpis, opublikować, poczta", ru: "запись, опубликовать, почта" },
  },
  {
    word: "Save",
    means: "a file, money, a person",
    t: { sk: "uložiť, ušetriť, zachrániť", de: "speichern, sparen, retten", pl: "zapisać, zaoszczędzić, uratować", ru: "сохранить, сэкономить, спасти" },
  },
  {
    word: "Order",
    means: "a purchase, sort order, to buy",
    t: { sk: "objednávka, poradie, objednať", de: "Bestellung, Reihenfolge, bestellen", pl: "zamówienie, kolejność, zamówić", ru: "заказ, порядок, заказать" },
  },
  {
    word: "Free",
    means: "no cost, not occupied",
    t: { sk: "zadarmo, voľný", de: "kostenlos, frei", pl: "darmowy, wolny", ru: "бесплатный, свободный" },
  },
  {
    word: "Close",
    means: "to shut, near",
    t: { sk: "zavrieť, blízko", de: "schließen, nah", pl: "zamknąć, blisko", ru: "закрыть, близко" },
  },
];

const resolvedPosts = [
  {
    call: "fbt('Post', 'Button to publish a comment')",
    meaning: "to publish",
    t: { sk: "Uverejniť", de: "Veröffentlichen", pl: "Opublikuj", ru: "Опубликовать" },
  },
  {
    call: "fbt('Post', 'Title of a blog post')",
    meaning: "a post",
    t: { sk: "Príspevok", de: "Beitrag", pl: "Wpis", ru: "Запись" },
  },
];

const samePhrase = (count) => `<fbt desc="Inbox counter">
  You have
  <fbt:plural count=${count}
    showCount="ifMany"
    many="new messages">
    a new message
  </fbt:plural>.
</fbt>`;

function Keys() {
  return (
    <section className={clsx(styles.section, styles.sectionKeys)}>
      <div className={styles.wrap}>
        <div className={styles.headSplit}>
          <h2>Why not translation keys?</h2>
          <p className={styles.lead}>Key files hide the sentence from the translator.</p>
        </div>
        <div className={styles.pair}>
          <CodeBlock language="php" title="Key files">
            {keyFiles}
          </CodeBlock>
          <CodeBlock language="php" title="fbt">
            {fbtCall}
          </CodeBlock>
        </div>
        <ul className={styles.problems}>
          {keyProblems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PluralForms() {
  return (
    <div className={styles.forms}>
      <h3>Every language counts differently</h3>
      <dl className={styles.figures}>
        {pluralForms.map(({ count, language, forms }) => (
          <div key={language}>
            <dt>{language}</dt>
            <dd className={styles.figure}>{count}</dd>
            <dd>{forms}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.formsNote}>
        fbt asks each language for exactly these forms, using the CLDR plural rules. A key file written in English
        usually assumes two.
      </p>
    </div>
  );
}

function Descriptions() {
  const [language, setLanguage] = useState("sk");
  const { name } = meaningLanguages[language];

  return (
    <section className={clsx(styles.section, styles.sectionMeanings)}>
      <div className={styles.wrap}>
        <div className={styles.headSplit}>
          <h2>Why is a description required?</h2>
          <p className={styles.lead}>
            A translator who gets a single word from a key file has to guess what it means in the UI.
          </p>
        </div>
        <div className={styles.localeSwitch} role="group" aria-label="Translation language">
          {Object.entries(meaningLanguages).map(([id, { own }]) => (
            <button
              key={id}
              type="button"
              lang={id}
              className={clsx(styles.localeButton, language === id && styles.localeButtonActive)}
              aria-pressed={language === id}
              onClick={() => setLanguage(id)}
            >
              {own}
            </button>
          ))}
        </div>
        <table className={styles.meanings}>
          <thead>
            <tr>
              <th scope="col">English</th>
              <th scope="col">It can mean</th>
              <th scope="col">{name}</th>
            </tr>
          </thead>
          <tbody>
            {meanings.map(({ word, means, t }) => (
              <tr key={word}>
                <th scope="row">{word}</th>
                <td>{means}</td>
                <td lang={language}>
                  <SteadyDecode text={t[language]} variants={Object.values(t)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className={styles.resolved}>
          {resolvedPosts.map(({ call, meaning, t }) => (
            <li key={call}>
              <code>{call}</code>
              <span>
                <b lang={language}>
                  <SteadyDecode text={t[language]} variants={Object.values(t)} />
                </b>{" "}
                <small>
                  {name} for “{meaning}”
                </small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RichText() {
  return (
    <section className={clsx(styles.section, styles.sectionRich)}>
      <div className={styles.wrap}>
        <div className={styles.headSplit}>
          <h2>What about links and React?</h2>
          <p className={styles.lead}>
            Links stay inside the sentence, and the same phrase works in a Blade template and a React component.
          </p>
        </div>
        <div className={styles.pair}>
          <CodeBlock language="html" title="Link inside a sentence">
            {`<fbt desc="Continue hint">
  Click <a href="/next">here</a> to continue.
</fbt>`}
          </CodeBlock>
          <div className={styles.outputCard}>
            <div className={styles.outputHeader}>What the translator gets</div>
            <ul className={styles.outputList}>
              <li>
                <code className={styles.outputMeta}>Outer string</code>
                <div className={styles.outputText}>Click {"{=here}"} to continue.</div>
              </li>
              <li>
                <code className={styles.outputMeta}>Inner string</code>
                <div className={styles.outputText}>here</div>
              </li>
              <li>
                <code className={styles.outputMeta}>Slovak</code>
                <div className={styles.outputText} lang="sk">
                  Pokračujte kliknutím {"{=here}"}.
                </div>
              </li>
            </ul>
          </div>
        </div>
        <div className={clsx(styles.pair, styles.pairSpaced)}>
          <CodeBlock language="html" title="Blade template">
            {samePhrase('"{{ $count }}"')}
          </CodeBlock>
          <CodeBlock language="jsx" title="React component">
            {samePhrase("{count}")}
          </CodeBlock>
        </div>
        <p className={styles.pairNote}>
          Only the syntax of the value differs: both produce the same phrase for translators. The Blade template runs
          inside <code>@fbtTransform</code> and <code>@endFbtTransform</code>.
        </p>
      </div>
    </section>
  );
}

function Hero() {
  const { siteConfig } = useDocusaurusContext();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    try {
      setPaused(localStorage.getItem("fbt-field-paused") === "1");
    } catch {}
  }, []);

  const togglePaused = () => {
    setPaused((was) => {
      try {
        localStorage.setItem("fbt-field-paused", was ? "0" : "1");
      } catch {}
      return !was;
    });
  };

  return (
    <header className={styles.hero}>
      <HeroField paused={paused} className={styles.field} />
      <div className={clsx(styles.wrap, styles.heroGrid)}>
        <div className={styles.heroText}>
          <h1 className={styles.heroTitle} data-field-clear>
            {siteConfig.title}
          </h1>
          <p className={styles.lead} data-field-clear>
            Translate whole sentences, with plurals, genders and names, so that your Laravel app reads naturally in
            every language.
          </p>
          <div className={styles.buttons} data-field-clear>
            <Link className={clsx(styles.key, styles.keyPrimary)} to="/docs/getting_started">
              Get started
            </Link>
            <Link className={styles.key} to="https://github.com/richardDobron/laravel-fbt">
              GitHub
            </Link>
          </div>
          <InstallCommand />
        </div>
        <div className={styles.heroSide}>
          <Plate />
          <button type="button" className={styles.fieldToggle} onClick={togglePaused} aria-pressed={paused} data-field-clear>
            {paused ? "Play background" : "Pause background"}
          </button>
        </div>
      </div>
    </header>
  );
}

function MappingLines() {
  const svgRef = useRef(null);
  const [paths, setPaths] = useState([]);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    const host = svg.parentElement;

    const measure = () => {
      const line = host.querySelector(".theme-code-block-highlighted-line");
      const pane = line?.closest(`.${styles.codePane}`);
      const card = host.querySelector(`.${styles.outputCard}`);
      if (!line || !pane || !card || host.offsetWidth === 0) {
        setPaths([]);
        return;
      }
      const h = host.getBoundingClientRect();
      const l = line.getBoundingClientRect();
      const x0 = pane.getBoundingClientRect().right - h.left;
      const y0 = (l.top + l.bottom) / 2 - h.top;
      const mid = (x0 + card.getBoundingClientRect().left - h.left) / 2;
      setPaths(
        [...card.querySelectorAll("li code")].map((label) => {
          const r = label.getBoundingClientRect();
          const x1 = r.left - h.left - 8;
          const y1 = (r.top + r.bottom) / 2 - h.top;
          const dir = Math.sign(y1 - y0);
          const bend = Math.min(6, Math.abs(y1 - y0) / 2);
          const d =
            bend < 1
              ? `M${x0} ${y0}H${x1}`
              : `M${x0} ${y0}H${mid - bend}Q${mid} ${y0} ${mid} ${y0 + dir * bend}V${y1 - dir * bend}Q${mid} ${y1} ${mid + bend} ${y1}H${x1}`;
          return { d, x0, y0, x1, y1 };
        }),
      );
    };

    const resize = new ResizeObserver(measure);
    resize.observe(host);
    [...host.children].forEach((child) => resize.observe(child));
    const appear = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setDrawn(true);
        appear.disconnect();
      }
    });
    appear.observe(host);
    measure();
    document.fonts?.ready.then(measure);

    return () => {
      resize.disconnect();
      appear.disconnect();
    };
  }, []);

  return (
    <svg ref={svgRef} className={clsx(styles.lines, drawn && styles.linesDrawn)} aria-hidden="true">
      {paths.map(({ d, x1, y1 }, i) => (
        <g key={i} style={{ "--i": i }}>
          <path d={d} pathLength="1" />
          <rect x={x1 - 2} y={y1 - 2} width="5" height="5" />
        </g>
      ))}
      {paths[0] && <rect x={paths[0].x0 - 3} y={paths[0].y0 - 3} width="7" height="7" />}
    </svg>
  );
}

function InAction() {
  const [locale, setLocale] = useState("sk_SK");

  return (
    <section className={clsx(styles.section, styles.sectionAction)}>
      <div className={styles.wrap}>
        <div className={styles.headSplit}>
          <h2>What does the output look like?</h2>
          <p className={styles.lead}>
            Write the text once in English. Translators get whole sentences with the variations their language needs,
            and FBT picks the right one at runtime.
          </p>
        </div>
        <PluralForms />
        <div className={styles.localeSwitch} role="group" aria-label="Language">
          {Object.entries(exampleData.locales).map(([id, label]) => (
            <button
              key={id}
              type="button"
              lang={id.replace("_", "-")}
              className={clsx(styles.localeButton, locale === id && styles.localeButtonActive)}
              aria-pressed={locale === id}
              onClick={() => setLocale(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <Tabs className={styles.exampleTabs}>
          {examples.map(({ id, label, line, code, note }) => (
            <TabItem key={id} value={id} label={label}>
              <div className={styles.mapping}>
                <div className={styles.codePane}>
                  <CodeBlock language="html" title="Blade" metastring={`{${line}}`}>
                    {code}
                  </CodeBlock>
                </div>
                <div className={styles.outputPane}>
                  <div className={styles.outputCard}>
                    <div className={styles.outputHeader}>Output in {exampleData.locales[locale]}</div>
                    <ul className={styles.outputList} lang={locale.replace("_", "-")}>
                      {exampleData.examples[id].map((example) => (
                        <li key={example.label}>
                          <code className={styles.outputMeta}>{example.label}</code>
                          <div className={styles.outputText}>
                            <Decode text={example.outputs[locale]} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className={styles.exampleNote}>{note}</p>
                </div>
                <MappingLines />
              </div>
            </TabItem>
          ))}
        </Tabs>
        <p className={styles.exampleFootnote}>
          The same works with <code>&lt;fbt&gt;</code> in HTML templates. The outputs above are rendered by fbt.
        </p>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className={clsx(styles.section, styles.sectionRows)}>
      <div className={clsx(styles.wrap, styles.rowsGrid)}>
        <div className={styles.rowsHead}>
          <h2>Why FBT?</h2>
          <p className={styles.lead}>
            Getting grammatically correct translations in dynamic applications is hard. Let FBT do the hard work.
          </p>
        </div>
        <dl className={styles.rows}>
          {features.map(({ title, description }) => (
            <div key={title} className={styles.row}>
              <dt>{title}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function GetStarted() {
  return (
    <section className={clsx(styles.section, styles.sectionSetup)}>
      <div className={styles.wrap}>
        <div className={styles.headBlock}>
          <h2>How do I set it up?</h2>
          <p className={styles.lead}>Keep translations in JSON files, or in the database.</p>
        </div>
        <div className={styles.setup}>
          <Tabs groupId="driver">
            <TabItem value="json" label="JSON files" default>
              <CodeBlock language="bash">{`composer require richarddobron/laravel-fbt
php artisan vendor:publish --tag=fbt-config

# Wrap texts with @fbt(...), then collect them
php artisan fbt:collect-fbts
php artisan fbt:generate-translations

# Translate storage/fbt/translation_input.json, then
php artisan fbt:translate`}</CodeBlock>
            </TabItem>
            <TabItem value="eloquent" label="Database">
              <CodeBlock language="bash">{`composer require richarddobron/laravel-fbt
php artisan vendor:publish --tag=fbt-config

# Set 'driver' => 'eloquent' in config/fbt.php
php artisan migrate

# Wrap texts with @fbt(...), then collect them
php artisan fbt:collect-fbts

# Add translations to the fbt_translations table, then
php artisan fbt:translate`}</CodeBlock>
            </TabItem>
          </Tabs>
          <p className={styles.guideLink}>
            <Link to="/docs/getting_started">Read the full guide</Link>
          </p>
          <p className={styles.platform}>
            Translating with a team? <a href="https://translations.swiftyper.sk">Swiftyper Translations</a> takes the
            collected phrases, shows translators each description, and deploys approved translations.
          </p>
        </div>
      </div>
    </section>
  );
}

function Agents() {
  const [collapsible, setCollapsible] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setCollapsible(true), []);
  const collapsed = collapsible && !open;

  return (
    <section className={clsx(styles.section, styles.band)}>
      <div className={styles.wrap}>
        <div className={styles.headSplit}>
          <h2>Can my coding agent do it?</h2>
          <p className={styles.lead}>
            Paste this prompt into Claude Code, Cursor or Copilot, it installs laravel-fbt and wraps the texts of your app.
          </p>
        </div>
        <div id="agent-prompt" className={clsx(styles.prompt, collapsed && styles.promptCollapsed)}>
          <CodeBlock language="text" title="Prompt">
            {agentPrompt}
          </CodeBlock>
        </div>
        {collapsible && (
          <button
            type="button"
            className={styles.promptToggle}
            aria-expanded={open}
            aria-controls="agent-prompt"
            onClick={() => setOpen((was) => !was)}
          >
            {open ? "Show less" : "Show the full prompt"}
          </button>
        )}
      </div>
    </section>
  );
}

function BasedOn() {
  return (
    <section className={clsx(styles.section, styles.close)}>
      <div className={clsx(styles.wrap, styles.closeGrid)}>
        <a className={styles.basedOnMark} href="https://github.com/facebook/fbt">
          <img
            className={styles.basedOnLogo}
            src={useBaseUrl("img/flogo_RGB_HEX-72.svg")}
            alt="Facebook"
            width="72"
            height="72"
          />
        </a>
        <div>
          <h2>Based on Facebook's fbt</h2>
          <p className={styles.lead}>
            and its maintained fork <a href="https://github.com/nkzw-tech/fbtee">fbtee</a>
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout title={siteConfig.title} description={siteConfig.tagline}>
      <div className={styles.home}>
        <Hero />
        <main>
          <Keys />
          <InAction />
          <div className={styles.fieldStrip}>
            <HeroField still className={styles.field} />
          </div>
          <Descriptions />
          <RichText />
          <Features />
          <GetStarted />
          <Agents />
          <BasedOn />
        </main>
      </div>
    </Layout>
  );
}
