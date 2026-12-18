<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Case converter</title>
<style>@layer luz, site;</style>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/tokens@0.6.1/dist/luz-tokens.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/core@0.6.1/dist/luz.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/theme-time.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/navbar.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/sidebar.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/timeline.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/site-header.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/hero.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/main.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/section.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/stat.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/site-footer.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/glow.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/social.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/tool.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/choice.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/pager.min.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/components/page-transition.min.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@luz-ds/core@0.6.1/dist/luz.min.js"></script>
<script type="module" src="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.6.1/dist/catalog.min.js"></script>
<script type="module" src="app.js"></script>
</head>
<body class="o-page">
 <a class="luz-skip-link" href="#main-content">Skip to content</a>
 <header class="luz-site-header">
  <div class="o-container o-container--inline o-row">
   <a class="luz-site-header__brand" href="./">Case converter</a>
  </div>
 </header>
 <main id="main-content" class="o-container o-stack luz-main" tabindex="-1">
  <section class="luz-hero" aria-labelledby="hero-title">
   <div class="luz-hero__copy">
    <p class="luz-hero__eyebrow">Text tool</p>
    <h1 class="luz-hero__title" id="hero-title">Change the case of any text</h1>
    <p class="luz-hero__lead">Paste a text, pick a style, copy the result. Nothing leaves your browser.</p>
   </div>
   <div class="luz-tool">
    <form class="luz-tool__settings o-stack" id="settings" aria-labelledby="settings-title">
     <h2 id="settings-title">Your text</h2>
     <div class="luz-field">
      <label class="luz-field__label" for="source">Text</label>
      <textarea class="luz-input luz-input--textarea" id="source" rows="5" maxlength="10000" aria-describedby="source-hint">The quick brown fox jumps over the lazy dog</textarea>
      <p class="luz-field__helper" id="source-hint">Up to 10,000 characters.</p>
     </div>
     <div class="luz-field">
      <label class="luz-field__label" for="style">Style</label>
      <select class="luz-select" id="style">
       <option value="title" selected>Title Case</option>
       <option value="upper">UPPER CASE</option>
       <option value="lower">lower case</option>
       <option value="slug">slug-case</option>
      </select>
     </div>
    </form>
    <section class="luz-tool__result o-stack" aria-labelledby="result-title">
     <div class="o-row">
      <h2 id="result-title">Result</h2>
      <button class="luz-btn luz-btn--primary" id="copy" type="button">Copy</button>
     </div>
     <output id="result" for="source style">The Quick Brown Fox Jumps Over The Lazy Dog</output>
     <p id="status" role="status">43 characters, Title Case.</p>
     <noscript><p>The result changes with a script. Without it, the example above shows what you get.</p></noscript>
    </section>
   </div>
  </section>
  <section class="o-stack luz-section" aria-labelledby="facts-title">
   <h2 class="luz-section__title" id="facts-title">What it does, and what it does not</h2>
   <ul class="o-grid o-grid--auto">
    <li class="luz-card"><h3 class="luz-card__title">4 styles</h3><p class="luz-card__body">Title, upper, lower and slug case.</p></li>
    <li class="luz-card"><h3 class="luz-card__title">0 bytes uploaded</h3><p class="luz-card__body">The text is changed in your browser and never sent.</p></li>
    <li class="luz-card"><h3 class="luz-card__title">10,000 characters</h3><p class="luz-card__body">The limit of one text, shown under the field.</p></li>
   </ul>
  </section>
 </main>
 <footer class="luz-site-footer"><div class="o-container o-container--inline o-row"><p>Case converter: a sample page of luz-ai. Change every word of it.</p></div></footer>
</body>
</html>
