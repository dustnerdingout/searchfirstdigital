import Link from "next/link";

export default function Body() {
  return (
    <>
      <p>
        Say you run a plumbing company in Austin. Google shows your water heater page 4,000 times a month for &quot;tankless water
        heater install austin,&quot; but at position 11. That&apos;s the top of page two, where almost nobody clicks. Moving it a
        few spots up could bring real calls without writing a single new page.
      </p>
      <p>
        Those searches are your quick wins. Google already thinks your page is relevant. It just needs a nudge. Here&apos;s how to
        find them in Google Search Console, the free tool where Google shows how your site performs in search.
      </p>

      <h2>Step 1: Open the Performance report</h2>
      <ol>
        <li>Go to <a href="https://search.google.com/search-console">search.google.com/search-console</a> and pick your site.</li>
        <li>Click <strong>Performance</strong> (on some accounts it&apos;s called <strong>Search results</strong>).</li>
        <li>Set the date range to the last 3 months so you have enough data.</li>
        <li>Turn on all four boxes at the top: clicks, impressions, average CTR and average position.</li>
      </ol>
      <p>
        Quick definitions: an <strong>impression</strong> is one time your site appeared in results. <strong>CTR</strong> (click
        through rate) is the share of those that turned into clicks. <strong>Position</strong> is your average spot, where 1 is
        the top.
      </p>

      <h2>Step 2: Filter to the &quot;almost there&quot; searches</h2>
      <ol>
        <li>Stay on the <strong>Queries</strong> tab below the chart.</li>
        <li>Click the filter icon on the table and choose <strong>Position</strong>, then <strong>Greater than</strong> 7.</li>
        <li>Add a second filter: <strong>Position</strong>, <strong>Smaller than</strong> 21.</li>
        <li>Sort by <strong>Impressions</strong>, highest first.</li>
      </ol>
      <p>
        You now have searches where you sit somewhere between the bottom of page one and the bottom of page two, ranked by how
        many people see them. The top 10 rows are your shortlist.
      </p>

      <h2>Step 3: Find the page behind each search</h2>
      <p>
        Click a query, then switch to the <strong>Pages</strong> tab. That shows which page Google is ranking for it. Watch for
        two problems:
      </p>
      <ul>
        <li><strong>The wrong page:</strong> Google ranks your home page for a service you have a dedicated page for. Link to the right page from the home page using the search words.</li>
        <li><strong>Two pages splitting it:</strong> two similar pages take turns ranking. Merge them into one stronger page and redirect the other.</li>
      </ul>

      <h2>Step 4: Make the page match the search</h2>
      <p>For each shortlisted search, open the page and check these in order:</p>
      <ol>
        <li><strong>Title tag:</strong> does it contain the main words of the search? &quot;Tankless Water Heater Install in Austin&quot; beats &quot;Our Services.&quot;</li>
        <li><strong>Main heading:</strong> same idea. The biggest heading on the page should say what the page is about.</li>
        <li><strong>The answer:</strong> does the page answer what the person wants? Someone searching for an install wants price ranges, timing and a way to book.</li>
        <li><strong>Internal links:</strong> link to the page from two or three related pages, using words close to the search.</li>
      </ol>

      <h2>Step 5: Fix low click rates on page one</h2>
      <p>
        Now flip the filter: position <strong>Smaller than</strong> 6, sorted by impressions. Look for searches with a CTR well
        under the others. You&apos;re ranking, but people skip you. Rewrite that page&apos;s title and meta description (the gray
        text under the title in results) so they promise exactly what the searcher wants, like a price, a guarantee or same day
        service.
      </p>

      <h2>Step 6: Measure it</h2>
      <p>
        Write down today&apos;s position, clicks and CTR for each page you changed. Check again in four weeks using the{" "}
        <strong>Compare</strong> option in the date picker. Google needs time to recrawl your changes, so don&apos;t judge it
        after a few days.
      </p>

      <h2>Try it now</h2>
      <ol>
        <li>Pull your position 8 to 20 list and copy the top five searches into a note.</li>
        <li>Fix the title and main heading on the page behind the biggest one today.</li>
        <li>Set a reminder for four weeks from now to compare.</li>
      </ol>
      <p>
        If you connect Search Console to Search First Digital, <Link href="/features">query intel</Link> builds this shortlist for
        you and flags the pages behind each search.
      </p>

      <h2>Official documentation</h2>
      <ul>
        <li><a href="https://support.google.com/webmasters/answer/7576553">Google: Performance report</a></li>
        <li><a href="https://developers.google.com/search/docs/appearance/title-link">Google: Influencing your title links</a></li>
        <li><a href="https://developers.google.com/search/docs/appearance/snippet">Google: Controlling snippets and meta descriptions</a></li>
      </ul>
    </>
  );
}
