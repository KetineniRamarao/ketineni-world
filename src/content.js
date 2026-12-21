export const PROFILE = {
  name: 'Ketineni Ramarao',
  headline:
    "I've laid carpet, driven cold chain, presented to Principal Secretaries and delivered biryani for research. Now building a vertically integrated cloud kitchen.",
  location: 'Greater Hyderabad Area, India',
  experience: '10+ years across corporate, public and entrepreneurial ecosystems',
  links: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ketineni/' },
    { label: 'GitHub', url: 'https://github.com/KetineniRamarao' },
    { label: 'Industries of India', url: 'https://www.industriesofindia.com' },
  ],
};

const linkRow = () =>
  `<div class="links">${PROFILE.links
    .map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label} ↗</a>`)
    .join('')}</div>`;

const BOOKS = [
  'Sugar', 'Crude Oil', 'Copper', 'The Shipping Container', 'The Motor Car', 'Penicillin', 'The Transistor',
  'The Banknote', 'The Submarine Cable', 'The Hydroelectric Dam', 'The Skyscraper', 'Synthetic Nitrogen Fertilizer',
  'Portland Cement', 'Paper', 'The Jet Engine', 'The Ball Bearing', 'The Railway Locomotive', 'The Television',
  'The Lithium-ion Battery', 'The Printing Press', 'The Pneumatic Tire', 'The Air Conditioner', 'Denim Jeans',
  'The Operating System', 'Beer', 'Soap', 'The X-ray Machine', 'Sodium Benzoate', 'The Credit Card', 'The Cigarette',
  'The Steam Turbine', 'Coal', 'Glass', 'The Elevator', 'The Sneaker', 'Whisky', 'The Hospital', 'The Stock Exchange',
  'The Barcode', 'The Movie', 'The Natural Gas Pipeline', 'The Shopping Mall',
];
export const BOOK_COUNT = BOOKS.length;

// pos: [x, z] world position of the landmark. Buildings face the central plaza.
export const ZONES = [
  {
    id: 'plaza',
    name: 'The Plaza',
    kicker: 'Start here',
    color: '#ff7a3d',
    pos: [0, 0],
    labelY: 17,
    html: `
      <div class="kicker">Welcome to my world</div>
      <h2>Ketineni Ramarao</h2>
      <p class="lead">${PROFILE.headline}</p>
      <p>A cross-disciplinary strategist working where <b>systems thinking meets execution</b>: marketing, data and behavioural insight, across corporate, public-sector and founder ecosystems. ${PROFILE.location}.</p>
      <div class="quote">"Most challenges in business aren't technical — they're structural."</div>
      <h4>How I work</h4>
      <ul class="principles">
        <li><b>Clarity over noise.</b> Intent over volume.</li>
        <li><b>Learn the system from the inside.</b> Every role I take is a way to understand one.</li>
        <li><b>Data wired into decisions,</b> not parked beside them.</li>
        <li><b>Value for life, not just value for money</b> for the people who get the work done.</li>
      </ul>
      <h4>Explore</h4>
      <p>Each building on this island is a chapter. Ride the scooter, pull up to a glowing ring and press <kbd>E</kbd>. Pick up an order at the Cloud Kitchen if you want to try the job.</p>
      ${linkRow()}
    `,
  },
  {
    id: 'kitchen',
    name: 'Cloud Kitchen',
    kicker: 'Now · Founder',
    color: '#ff5a36',
    pos: [0, -84],
    labelY: 19,
    html: `
      <div class="kicker">Now · Founder</div>
      <h2>A vertically integrated cloud kitchen</h2>
      <p class="lead">Kitchen, packaging and last mile under one roof, built from the unit economics up.</p>
      <p>Vertical integration only makes sense if you know exactly which link in the chain leaks money. That isn't in a market summary. You find it standing outside a kitchen at peak hour, watching one delayed order quietly destroy the margin on the next three.</p>
      <div class="quote">"Speed is a feature. Density is the strategy."</div>
      <h4>Theses I'm building on</h4>
      <ul>
        <li>Food delivery's next moat is not the shortest ETA. It is <b>useful density</b>.</li>
        <li>Meals, grocery, membership, ads and last-mile logistics should reinforce one another.</li>
        <li>Packaging discipline and ticket times decide whether food survives the journey.</li>
      </ul>
      <div id="order-slot"></div>
    `,
  },
  {
    id: 'riders',
    name: 'Rider Hub',
    kicker: '2026 · Zomato · Swiggy · Uber',
    color: '#e23744',
    pos: [60, -60],
    labelY: 14,
    html: `
      <div class="kicker">May – Jul 2026 · Hyderabad</div>
      <h2>Delivery Partner: Zomato, Swiggy & Uber</h2>
      <p class="lead">Founder research for the cloud kitchen. I could have bought a market research report. I chose to ride the routes instead.</p>
      <p>I wanted the unit economics from the bottom of the stack, not from a deck somebody else assembled.</p>
      <h4>What the bike teaches you that no report will</h4>
      <ul>
        <li><b>The real numbers.</b> Orders per day, what a rider truly earns after fuel and waiting, and where the platform's cut sits.</li>
        <li><b>Average order value</b>, and how thin the margin gets once delivery cost stops flattering itself.</li>
        <li><b>Cloud kitchen operations.</b> Packaging, ticket times, and which kitchens quietly lose money on every order.</li>
        <li><b>Who really orders.</b> The family dinner versus the 1am order for one.</li>
        <li><b>The rider's profession.</b> Incentives, ratings pressure, and how an industry treats the people carrying it.</li>
      </ul>
      <div class="quote">"Every role I've taken has been about understanding a system from the inside. This is the first time I've done it knowing precisely which company I was researching for: my own."</div>
    `,
  },
  {
    id: 'data',
    name: 'Data Tower',
    kicker: '2022 – 2023 · TechIntelli',
    color: '#3d8bff',
    pos: [86, 0],
    labelY: 38,
    html: `
      <div class="kicker">Jan 2022 – Aug 2023 · Hyderabad</div>
      <h2>Marketing Analyst · TechIntelli Solutions</h2>
      <p class="lead">Analytics, operations and management.</p>
      <p>My title said Marketing Analyst. In a company this size, a title is a suggestion. I worked across operations, organising and management as much as analysis.</p>
      <div class="tags"><span>Tableau</span><span>SQL</span><span>Salesforce</span><span>Marketing analytics</span><span>Operations</span></div>
      <h4>What stays with me</h4>
      <ul>
        <li>Data is only useful when it's wired into the decision, not sitting next to it.</li>
        <li>Small teams reward people who pick up whatever is stuck.</li>
      </ul>
    `,
  },
  {
    id: 'gov',
    name: 'The Secretariat',
    kicker: '2016 – 2026 · Govt. contracts',
    color: '#f2c14e',
    pos: [60, 60],
    labelY: 21,
    html: `
      <div class="kicker">Jan 2016 – Jun 2026 · Hyderabad</div>
      <h2>Project Manager · Univissta Softech Solutions & Ketineni Digitals</h2>
      <p class="lead">A family software firm working on government contracts, data and policy. I was the sidekick, not the operator, and that was the point.</p>
      <h4>The work</h4>
      <ul>
        <li>Supported the <b>deduplication of Indian electoral voter rolls</b>. A duplicate record there isn't a bug ticket. It's a vote.</li>
        <li>A <b>state education initiative in Himachal Pradesh</b>.</li>
        <li>Software delivery for government departments, where paperwork moves slower than the technology.</li>
      </ul>
      <h4>The access</h4>
      <ul>
        <li>Presented to <b>Principal Secretaries</b> and heads of state IT departments. Clarity beats polish.</li>
        <li>Real conversations on policy, systems and governance with the people who run states.</li>
        <li>The tender and public-contracting ecosystem from the inside.</li>
      </ul>
      <div class="quote">"Patience as a strategy: the slow track is where the largest, most durable contracts live."</div>
    `,
  },
  {
    id: 'library',
    name: 'Industries of India',
    kicker: 'Research library',
    color: '#9b6bff',
    pos: [0, 86],
    labelY: 24,
    html: `
      <div class="kicker">Research project · Author</div>
      <h2>Industries of India</h2>
      <p class="lead">A research effort to map industries, approached through study and theory.</p>
      <p>Philosophy begins with material thinking. To understand how the world works, study the things it runs on: where each came from, how it works, and how the industry around it grew. One subject at a time, organised by the GICS sector → industry → sub-industry hierarchy.</p>
      <div class="stat-row">
        <div><b>${BOOKS.length}</b><small>book-length studies</small></div>
        <div><b>11</b><small>GICS sectors</small></div>
        <div><b>4,700+</b><small>pages</small></div>
      </div>
      <h4>The library</h4>
      <div class="tags books">${BOOKS.map((b) => `<span>${b}</span>`).join('')}</div>
      <div class="links"><a href="https://www.industriesofindia.com" target="_blank" rel="noopener">Visit industriesofindia.com ↗</a></div>
    `,
  },
  {
    id: 'garage',
    name: 'The Garage',
    kicker: 'Side projects · GitHub',
    color: '#2ec4a6',
    pos: [-60, 60],
    labelY: 15,
    html: `
      <div class="kicker">Builds · GitHub</div>
      <h2>The Garage</h2>
      <p class="lead">"Code should've been built on spoken language, not mathematics. Until the hardware catches up, I'm burning my AI credits to make the repo good."</p>
      <div class="cards">
        <div class="card"><b>Clippo</b><span>Autonomous broadcast video ingestion and a viral 9:16 Shorts engine with GPU NVENC acceleration and dynamic speech levelling.</span></div>
        <div class="card"><b>omni-file-studio</b><span>A file toolkit.</span></div>
        <div class="card"><b>Font-Forge</b><span>Font tooling.</span></div>
        <div class="card"><b>On-The-Clock</b><span>Time tracking.</span></div>
        <div class="card"><b>CalC</b><span>Calculator.</span></div>
      </div>
      <div class="links"><a href="https://github.com/KetineniRamarao" target="_blank" rel="noopener">github.com/KetineniRamarao ↗</a></div>
    `,
  },
  {
    id: 'solar',
    name: 'Solar Field',
    kicker: '2023 – 2024 · Fourth Partner Energy',
    color: '#ffd23d',
    pos: [-88, 0],
    labelY: 26,
    html: `
      <div class="kicker">Sep 2023 – Feb 2024 · Hyderabad</div>
      <h2>Marketing & Communications Lead · Fourth Partner Energy</h2>
      <p class="lead">Renewable energy. Built like a founder, seated like staff.</p>
      <p>Officially the Marketing & Communications Specialist at a VC-funded renewable energy firm building solar, wind, hybrid and storage at scale. In practice I ran the function like a founder who had wandered into the wrong seat.</p>
      <ul>
        <li>Most weeks did the work of <b>five to eight people</b>, by choice.</li>
        <li>When my work was done, I went desk to desk asking other teams what they were stuck on.</li>
        <li>Paid for AI tools out of my own pocket to ship faster, before the company adopted them.</li>
      </ul>
      <h4>What I learned</h4>
      <ul>
        <li>Team building, org structure and internal comms: the plumbing that decides whether good work survives.</li>
        <li>Venture fundraising, business development, marketing budgets and corporate operations.</li>
        <li>Sustainable energy, and the policy that quietly shapes all of it.</li>
      </ul>
      <div class="quote">"People who get the work done should be given value for life, not just value for money. I'd rather build an organisation that does."</div>
    `,
  },
  {
    id: 'origins',
    name: 'Where It Started',
    kicker: 'Carpet · cold chain',
    color: '#5ad1ff',
    pos: [-60, -60],
    labelY: 14,
    html: `
      <div class="kicker">The road so far</div>
      <h2>Carpet, cold chain, and everything in between</h2>
      <p class="lead">Before the decks and the dashboards, there was physical work.</p>
      <p>I've laid carpet and driven cold chain. One job has never held my full attention, so I've always run part-time, freelance and self-employed work alongside everything else. Each one was a way to learn how a business really runs.</p>
      <ul>
        <li>Corporations and ecosystems</li>
        <li>Consumers and brands</li>
        <li>Marketing and sales</li>
        <li>Hierarchy and leadership</li>
        <li>Supply chains, manufacturing, and the people physically carrying the economy</li>
      </ul>
      <div class="quote">"I take roles to understand things."</div>
    `,
  },
];

export const PLACE_NAMES = [
  'Banjara Hills', 'Jubilee Hills', 'Madhapur', 'Gachibowli', 'Kondapur', 'Ameerpet', 'Begumpet', 'Kukatpally',
  'Charminar', 'Secunderabad', 'Somajiguda', 'Hitech City', 'Manikonda', 'Tolichowki', 'Mehdipatnam', 'Abids',
];
