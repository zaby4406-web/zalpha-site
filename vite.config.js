import { defineConfig } from "vite";

const SITE_URL = "https://zaby4406-web.github.io/zalpha-site/";
const TITLE = "Zalpha — the local-first AI coding agent for Windows";
const DESCRIPTION =
  "A local-first AI coding agent for Windows. Open a folder, ask in chat, and the agent reads the code, edits files behind reviewable diffs, runs commands after approval and checks the result in a real browser. Free download, your own API key, no account, no telemetry.";
const IMAGE = "https://zaby4406-web.github.io/zalpha-site/img/app/chat-light.png";

const seoTags = `
    <meta name="keywords" content="AI coding agent, local-first AI, AI assistant for Windows, coding agent for Windows, free AI coding tool, bring your own API key, no telemetry, AI code editor, desktop AI coding agent" />
    <meta name="author" content="Zalpha" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${SITE_URL}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Zalpha" />
    <meta property="og:url" content="${SITE_URL}" />
    <meta property="og:title" content="${TITLE}" />
    <meta property="og:description" content="${DESCRIPTION}" />
    <meta property="og:image" content="${IMAGE}" />
    <meta property="og:image:alt" content="Zalpha Coder app on Windows in light theme" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${TITLE}" />
    <meta name="twitter:description" content="${DESCRIPTION}" />
    <meta name="twitter:image" content="${IMAGE}" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": "${SITE_URL}#org",
            "name": "Zalpha",
            "url": "${SITE_URL}",
            "logo": "https://zaby4406-web.github.io/zalpha-site/img/brand/logo.png"
          },
          {
            "@type": "WebSite",
            "@id": "${SITE_URL}#site",
            "name": "Zalpha",
            "url": "${SITE_URL}",
            "publisher": { "@id": "${SITE_URL}#org" },
            "inLanguage": "en"
          },
          {
            "@type": "SoftwareApplication",
            "name": "Zalpha",
            "applicationCategory": "DeveloperApplication",
            "operatingSystem": "Windows 10, Windows 11",
            "softwareVersion": "0.1.0",
            "description": "${DESCRIPTION}",
            "url": "${SITE_URL}",
            "image": "${IMAGE}",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "USD",
              "description": "Free download. Bring your own AI provider API key; the provider bills per token."
            },
            "downloadUrl": "https://www.mediafire.com/file/8li7devpawun4h2/Zalpha-0.1.0-x64.exe/file"
          },
          {
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What is Zalpha, exactly?",
                "acceptedAnswer": { "@type": "Answer", "text": "A local-first AI coding agent for Windows. It is a desktop workbench, not a cloud service: you open a folder, ask in chat, and the agent reads the code, edits files with reviewable diffs, runs commands after approval and checks the result in a built-in browser." }
              },
              {
                "@type": "Question",
                "name": "Is it actually free?",
                "acceptedAnswer": { "@type": "Answer", "text": "The download is free, with no account, subscription or ads. You bring your own AI provider key, and that provider bills you per token. Zalpha adds nothing on top." }
              },
              {
                "@type": "Question",
                "name": "Which models can I use?",
                "acceptedAnswer": { "@type": "Answer", "text": "The one your key can reach. Set up a provider in Settings, then pick a model and a thinking level in the composer for each turn." }
              },
              {
                "@type": "Question",
                "name": "Does my code leave my machine?",
                "acceptedAnswer": { "@type": "Answer", "text": "Conversations and memory are stored locally and scoped to the folder you open. Zalpha sends only what the task needs to the provider you configured. There is no Zalpha account and no telemetry." }
              },
              {
                "@type": "Question",
                "name": "Can I use it on a Mac, Linux or my phone?",
                "acceptedAnswer": { "@type": "Answer", "text": "Not yet. Zalpha runs on Windows 10 and 11, 64-bit only. There is no macOS, Linux, mobile or web build, and no sync between machines." }
              }
            ]
          }
        ]
      }
    </script>
`;

function seoPlugin() {
  return {
    name: "zalpha-seo",
    transformIndexHtml(html) {
      return html.replace("</head>", `${seoTags}  </head>`);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [seoPlugin()],
});
