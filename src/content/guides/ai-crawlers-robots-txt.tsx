import Link from "next/link";

const BOTS: [string, string, string][] = [
  ["OAI-SearchBot", "OpenAI", "Lets ChatGPT search find and cite your pages"],
  ["ChatGPT-User", "OpenAI", "Fetches a page when someone in ChatGPT asks about it"],
  ["GPTBot", "OpenAI", "Collects pages for training future models"],
  ["PerplexityBot", "Perplexity", "Lets Perplexity find and cite your pages"],
  ["Claude-SearchBot", "Anthropic", "Lets Claude's web search find and cite your pages"],
  ["ClaudeBot", "Anthropic", "Collects pages for training future models"],
  ["Google-Extended", "Google", "Controls use in Gemini. It does not affect Google Search or AI Overviews"],
  ["Bingbot", "Microsoft", "Bing results, which also feed Copilot"],
];

export default function Body() {
  return (
    <>
      <p>
        Picture a bakery in Denver. A customer asks ChatGPT for &quot;the best gluten free bakery near Cherry Creek.&quot; ChatGPT
        names three shops and links to them. The Denver bakery isn&apos;t one of them, even though it ranks on page one of Google.
        The reason is often a single line in a file most owners have never opened.
      </p>
      <p>That file is <code>robots.txt</code>. Here&apos;s how to check it and fix it.</p>

      <h2>Step 1: Open your robots.txt</h2>
      <p>
        Type your domain followed by <code>/robots.txt</code> into your browser, like <code>yourbakery.com/robots.txt</code>.
        You&apos;ll see a short text file. Each block starts with <code>User-agent</code>, which names a crawler (a program that
        reads websites), followed by rules saying what it may or may not read.
      </p>
      <p>If you get a &quot;not found&quot; page, that&apos;s fine. No file means every crawler is allowed.</p>

      <h2>Step 2: Look for these blocking patterns</h2>
      <p>This one blocks every crawler from your whole site, including Google:</p>
      <pre><code>{`User-agent: *
Disallow: /`}</code></pre>
      <p>This one blocks only ChatGPT search, which is easy to miss when it sits between other rules:</p>
      <pre><code>{`User-agent: OAI-SearchBot
Disallow: /`}</code></pre>
      <p>
        A <code>Disallow</code> with nothing after it, like <code>Disallow:</code>, allows everything. It&apos;s the slash that
        blocks.
      </p>

      <h2>Step 3: Know which crawlers matter</h2>
      <p>
        AI companies run separate crawlers for search and for training. Blocking a training crawler keeps your pages out of
        future models. Blocking a search crawler keeps you out of answers people see today.
      </p>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[34rem]">
          <thead>
            <tr>
              <th>Crawler name</th>
              <th>Company</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            {BOTS.map(([name, co, what]) => (
              <tr key={name}>
                <td className="font-mono text-[0.85em] text-ink">{name}</td>
                <td>{co}</td>
                <td>{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        A common middle ground: allow the search crawlers so you get cited, and block the training crawlers if you&apos;d rather
        not have your content used to train models.
      </p>

      <h2>Step 4: Watch out for the hidden override</h2>
      <p>
        This trips up a lot of sites. A crawler only follows the block that names it most specifically. If your file has a block
        just for <code>GPTBot</code>, GPTBot ignores everything under <code>User-agent: *</code>. So if you add a named block,
        copy any rules you still want that crawler to follow into it.
      </p>

      <h2>Step 5: Check Cloudflare too</h2>
      <p>
        If your site runs through Cloudflare, your robots.txt can look perfect while AI crawlers still get turned away. Cloudflare
        has a setting that blocks AI bots before they ever reach your site, and it has been switched on by default for many new
        sites since mid 2025.
      </p>
      <ol>
        <li>Log in to Cloudflare and pick your domain.</li>
        <li>Open the AI crawler settings (look for <strong>AI Crawl Control</strong>, or <strong>Bots</strong> under Security on older dashboards).</li>
        <li>Decide crawler by crawler. Allowing search crawlers while blocking training crawlers is usually the best fit.</li>
      </ol>
      <p>Other firewalls and security plugins, like some WordPress security plugins, can do the same thing. Check them if you use one.</p>

      <h2>Step 6: Fix it and confirm</h2>
      <p>A simple, open robots.txt that also points to your sitemap looks like this:</p>
      <pre><code>{`User-agent: *
Allow: /

Sitemap: https://yourbakery.com/sitemap.xml`}</code></pre>
      <p>To allow search crawlers but block training crawlers, add named blocks:</p>
      <pre><code>{`User-agent: *
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

Sitemap: https://yourbakery.com/sitemap.xml`}</code></pre>
      <p>
        After you save, reload <code>yourdomain.com/robots.txt</code> to confirm the change is live. In Google Search Console,
        open <strong>Settings</strong>, then <strong>robots.txt</strong> to see the version Google last read and ask it to check
        again.
      </p>

      <h2>Try it now</h2>
      <ol>
        <li>Open your robots.txt in a new tab and look for any <code>Disallow: /</code> line.</li>
        <li>Write down which crawlers each one applies to.</li>
        <li>If you use Cloudflare, check its AI crawler setting.</li>
      </ol>
      <p>
        Prefer not to read it by hand? The <Link href="/features">site audit</Link> in Search First Digital checks your robots.txt
        against ten search and AI crawlers and tells you which ones are blocked.
      </p>

      <h2>Official documentation</h2>
      <ul>
        <li><a href="https://platform.openai.com/docs/bots">OpenAI: Overview of OpenAI crawlers</a></li>
        <li><a href="https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers">Google: Common crawlers, including Google-Extended</a></li>
        <li><a href="https://developers.google.com/search/docs/crawling-indexing/robots/intro">Google: Introduction to robots.txt</a></li>
        <li><a href="https://www.rfc-editor.org/rfc/rfc9309">RFC 9309: The Robots Exclusion Protocol</a></li>
      </ul>
    </>
  );
}
