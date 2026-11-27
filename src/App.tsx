import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, Bell, Check, ChevronDown, ChevronRight, Clock3, Crown, Dice5,
  Gamepad2, Grid2X2, Home, Menu, Search, Settings2, ShieldCheck, Sparkles,
  Star, Swords, Trophy, Users, X, Zap
} from "lucide-react";
import SnakeGame from "./games/SnakeGame";
import TicTacToeGame from "./games/TicTacToeGame";
import LudoGame from "./games/LudoGame";
import SnakesLaddersGame from "./games/SnakesLaddersGame";
import UnoGame from "./games/UnoGame";
import PlusMinusGame from "./games/PlusMinusGame";
import ThreeTwoFiveGame from "./games/ThreeTwoFiveGame";
import CallBreakGame from "./games/CallBreakGame";
import OnlinePlay from "./components/OnlinePlay";

type Category = "All games" | "Board games" | "Card games" | "Quick games";
type GameId = "ludo" | "snakes-ladders" | "uno" | "plus-minus" | "three-two-five" | "call-break" | "tic-tac-toe" | "snake";
type Game = {
  id: GameId;
  title: string;
  subtitle: string;
  category: Exclude<Category, "All games">;
  players: string;
  time: string;
  status: "ready" | "coming";
  accent: string;
  tag?: string;
};

const GAMES: Game[] = [
  { id: "ludo", title: "Ludo Royale", subtitle: "Roll. Race. Rule the board.", category: "Board games", players: "2–4 players", time: "10–20 min", status: "ready", accent: "violet", tag: "PLAY NOW" },
  { id: "snakes-ladders", title: "Snakes & Ladders", subtitle: "Climb high. Watch your step.", category: "Board games", players: "2–4 players", time: "8–15 min", status: "ready", accent: "green", tag: "PLAY NOW" },
  { id: "uno", title: "UNO", subtitle: "Match colours. Change the game.", category: "Card games", players: "2–6 players", time: "10–20 min", status: "ready", accent: "red", tag: "PLAY NOW" },
  { id: "plus-minus", title: "Plus Minus 50", subtitle: "Add. Subtract. Hit exactly 50.", category: "Card games", players: "2–6 players", time: "10–20 min", status: "ready", accent: "blue", tag: "PLAY NOW" },
  { id: "three-two-five", title: "3–2–5", subtitle: "Teen Do Paanch · Win your quota.", category: "Card games", players: "3 players", time: "15–25 min", status: "ready", accent: "violet", tag: "TRICK TAKING" },
  { id: "call-break", title: "Call Break", subtitle: "Call your tricks. Control the spades.", category: "Card games", players: "4 players", time: "15–25 min", status: "ready", accent: "green", tag: "STRATEGY CLASSIC" },
  { id: "tic-tac-toe", title: "Tic Tac Toe", subtitle: "Small grid. Big brain energy.", category: "Quick games", players: "2 players", time: "2–5 min", status: "ready", accent: "orange", tag: "PLAY NOW" },
  { id: "snake", title: "Classic Snake", subtitle: "The Nokia legend is back.", category: "Quick games", players: "1 player", time: "Endless", status: "ready", accent: "lime", tag: "ARCADE MODE" }
];

const CATEGORIES: Category[] = ["All games", "Board games", "Card games", "Quick games"];

type HubView = "discover" | "recent" | "favorites";
type PlayerProfile = {
  displayName: string;
  sessions: number;
  played: GameId[];
  recent: GameId[];
  favorites: GameId[];
  reduceMotion: boolean;
};
const PROFILE_KEY = "playverse.player-profile.v1";
const VALID_GAME_IDS = new Set<GameId>(GAMES.map((game) => game.id));
const DEFAULT_PROFILE: PlayerProfile = {
  displayName: "Player One", sessions: 0, played: [], recent: [], favorites: [], reduceMotion: false,
};
function loadPlayerProfile(): PlayerProfile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const saved = JSON.parse(window.localStorage.getItem(PROFILE_KEY) || "null");
    if (!saved || typeof saved !== "object") return DEFAULT_PROFILE;
    const cleanIds = (value: unknown, limit = 8): GameId[] =>
      Array.isArray(value) ? [...new Set(value.filter((id): id is GameId => typeof id === "string" && VALID_GAME_IDS.has(id as GameId)))].slice(0, limit) : [];
    return {
      displayName: typeof saved.displayName === "string" && saved.displayName.trim() ? saved.displayName.trim().slice(0, 22) : DEFAULT_PROFILE.displayName,
      sessions: Number.isFinite(Number(saved.sessions)) ? Math.max(0, Math.floor(Number(saved.sessions))) : 0,
      played: cleanIds(saved.played, GAMES.length),
      recent: cleanIds(saved.recent, 8),
      favorites: cleanIds(saved.favorites, GAMES.length),
      reduceMotion: saved.reduceMotion === true,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function GameArtwork({ id }: { id: GameId }) {
  if (id === "ludo") return <div className="art-ludo"><div className="ludo-board"><div className="ludo-home home-red"><i /><i /><i /><i /></div><div className="ludo-home home-blue"><i /><i /><i /><i /></div><div className="ludo-home home-green"><i /><i /><i /><i /></div><div className="ludo-home home-yellow"><i /><i /><i /><i /></div><div className="ludo-centre" /></div><span className="art-dice">⚄</span></div>;
  if (id === "snakes-ladders") return <div className="art-snakes"><div className="ladder ladder-one" /><div className="ladder ladder-two" /><div className="snake-ribbon ribbon-a">〰</div><div className="snake-ribbon ribbon-b">〰</div><div className="ladder-sun">✦</div><div className="mini-steps">{Array.from({ length: 16 }, (_, i) => <i key={i} />)}</div></div>;
  if (id === "plus-minus") return <div className="art-plusminus"><div className="pm-art-card plus">+</div><div className="pm-art-card minus">−</div><div className="pm-art-target">50</div></div>;
  if (id === "uno") return <div className="art-uno"><div className="uno-card uno-back">+4</div><div className="uno-card uno-mid">↻</div><div className="uno-card uno-front"><b>+2</b><small>PLAY</small></div></div>;
  if (id === "call-break") return <div className="art-cards art-callbreak"><div className="playing-card card-back">♠</div><div className="playing-card card-mid">♣</div><div className="playing-card card-front">A<small>♠</small></div><div className="card-spark">♠</div></div>;
  if (id === "three-two-five") return <div className="art-cards"><div className="playing-card card-back">♠</div><div className="playing-card card-mid">♥</div><div className="playing-card card-front">A<small>♦</small></div><div className="card-spark">✦</div></div>;
  if (id === "tic-tac-toe") return <div className="art-ttt"><div className="art-ttt-grid"><i className="x">×</i><i /><i className="o">○</i><i /><i className="x">×</i><i /><i className="o">○</i><i /><i className="x">×</i></div><span className="ttt-glow" /></div>;
  return <div className="art-snake"><div className="snake-art-grid">{Array.from({ length: 36 }, (_, i) => <i key={i} className={[7, 8, 9, 15, 21, 27].includes(i) ? "on" : ""} />)}</div><span className="snake-food-art">✦</span><span className="snake-head-art">●</span></div>;
}

function App() {
  const [category, setCategory] = useState<Category>("All games");
  const [query, setQuery] = useState("");
  const [activeGame, setActiveGame] = useState<GameId | null>(null)
  const [incomingRoom] = useState(() => typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("room") || "" : "");
  const [showOnlineLobby, setShowOnlineLobby] = useState(Boolean(incomingRoom));
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile>(loadPlayerProfile);
  const [hubView, setHubView] = useState<HubView>("discover");
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);

  useEffect(() => {
    try { window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* Storage may be unavailable. */ }
  }, [profile]);

  const playerInitials = profile.displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("") || "P";

  const filteredGames = useMemo(() => {
    let source = GAMES;
    if (hubView === "recent") source = profile.recent.map((id) => GAMES.find((game) => game.id === id)).filter((game): game is Game => Boolean(game));
    if (hubView === "favorites") source = GAMES.filter((game) => profile.favorites.includes(game.id));
    return source.filter((game) => {
      const matchesCategory = category === "All games" || game.category === category;
      const matchesQuery = (game.title + " " + game.subtitle).toLowerCase().includes(query.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [category, query, hubView, profile.recent, profile.favorites]);

  const launchGameById = (id: GameId) => {
    const game = GAMES.find((item) => item.id === id);
    if (!game || game.status !== "ready") {
      setToast((game?.title || "This game") + " is coming in a future PlayVerse release.");
      window.setTimeout(() => setToast(""), 3200);
      return;
    }
    setProfile((current) => ({
      ...current,
      sessions: current.sessions + 1,
      played: [id, ...current.played.filter((item) => item !== id)],
      recent: [id, ...current.recent.filter((item) => item !== id)].slice(0, 8),
    }));
    setActiveGame(id);
    setMobileMenu(false);
  };
  const launchGame = (game: Game) => launchGameById(game.id);
  const toggleFavorite = (id: GameId) => setProfile((current) => ({
    ...current,
    favorites: current.favorites.includes(id) ? current.favorites.filter((item) => item !== id) : [id, ...current.favorites],
  }));
  const savePlayerName = () => {
    const name = draftName.trim().slice(0, 22);
    if (name) setProfile((current) => ({ ...current, displayName: name }));
    setShowProfile(false);
  };
  const closeGame = () => setActiveGame(null);

  return (
    <div className={`app-shell ${profile.reduceMotion ? "pv-reduced-motion" : ""}`}>
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Gamepad2 size={21} strokeWidth={2.6} /></div>
          <div className="brand-name">play<span>verse</span><small>GAMES UNIVERSE</small></div>
          <button className="mobile-close icon-button" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="sidebar-label">MENU</div>
        <nav className="side-nav">
          <button className={`side-link ${hubView === "discover" ? "active" : ""}`} onClick={() => { setHubView("discover"); setCategory("All games"); setMobileMenu(false); }}><Home size={18} /><span>Discover</span><i /></button>
          <button className="side-link" onClick={() => { setShowOnlineLobby(true); setMobileMenu(false); }}><Users size={18} /><span>Play with friends</span><span className="nav-soon">ONLINE</span></button>
          <button className="side-link" onClick={() => setToast("Tournaments are coming soon.")}><Trophy size={18} /><span>Tournaments</span></button>
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-label">YOUR LIBRARY</div>
        <nav className="side-nav">
          <button className={`side-link ${hubView === "recent" ? "active" : ""}`} onClick={() => { setHubView("recent"); setCategory("All games"); setMobileMenu(false); }}><Clock3 size={18} /><span>Recently played</span>{profile.recent.length > 0 && <span className="library-count">{profile.recent.length}</span>}</button>
          <button className={`side-link ${hubView === "favorites" ? "active" : ""}`} onClick={() => { setHubView("favorites"); setCategory("All games"); setMobileMenu(false); }}><Star size={18} /><span>Favourites</span>{profile.favorites.length > 0 && <span className="library-count">{profile.favorites.length}</span>}</button>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-promo">
          <div className="promo-orbit"><Crown size={19} /></div>
          <b>Your next game night starts here.</b>
          <p>Bring your people. Pick a game. Make a memory.</p>
          <button onClick={() => setShowOnlineLobby(true)}>Invite friends <ArrowRight size={14} /></button>
          <span className="promo-spark">✦</span>
        </div>
        <button className="side-link settings-link" onClick={() => { setShowSettings(true); setMobileMenu(false); }}><Settings2 size={18} /><span>Settings</span></button>
        <button className="sidebar-profile" onClick={() => { setDraftName(profile.displayName); setShowProfile(true); setMobileMenu(false); }}>
          <div className="profile-avatar">{playerInitials}</div>
          <div><b>{profile.displayName}</b><small>{profile.sessions} game sessions · local profile</small></div>
          <ChevronDown size={15} />
        </button>
      </aside>

      {mobileMenu && <button className="mobile-backdrop" onClick={() => setMobileMenu(false)} aria-label="Close navigation" />}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu-button icon-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb"><span>PlayVerse</span><ChevronRight size={14} /><b>Discover</b></div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games..." /><kbd>⌘ K</kbd></label>
            <div className="notification-wrap">
              <button className="icon-button notification-button" onClick={() => setShowNotifications(!showNotifications)} aria-label="Notifications"><Bell size={18} /><i /></button>
              {showNotifications && <div className="notification-popover"><b>You're all caught up</b><p>New games and updates will show up here.</p></div>}
            </div>
            <button className="top-avatar" onClick={() => { setDraftName(profile.displayName); setShowProfile(true); }} aria-label="Open player profile">{playerInitials}</button>
          </div>
        </header>

        <div className="page-wrap">
          <section className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-line" /> THE PLAYGROUND IS OPEN</div><h1>Good games.<br /><span>Great company.</span></h1><p className="welcome-copy">Your favourite games, all in one place. What are we playing today?</p></div>
            <div className="welcome-badge"><div className="badge-ring"><Sparkles size={22} /></div><span><b>ONE UNIVERSE</b><small>ENDLESS WAYS TO PLAY</small></span></div>
          </section>

          <section className="hero-grid">
            <div className="hero-feature">
              <div className="hero-noise" />
              <div className="hero-content">
                <span className="hero-pill"><Zap size={13} fill="currentColor" /> TODAY'S PICK</span>
                <h2>Old school fun.<br /><em>New school feel.</em></h2>
                <p>Take a quick trip back to the golden age of mobile gaming. The classics never get old.</p>
                <button className="hero-button" onClick={() => launchGameById("snake")}>Play Classic Snake <ArrowRight size={16} /></button>
                <div className="hero-meta"><span><span className="online-dot" /> READY WHEN YOU ARE</span><span className="hero-divider" /><span>NO DOWNLOAD NEEDED</span></div>
              </div>
              <div className="hero-art">
                <div className="hero-halo halo-one" /><div className="hero-halo halo-two" />
                <div className="hero-phone">
                  <div className="phone-notch" /><div className="phone-screen"><div className="phone-score">SCORE <b>240</b></div><div className="phone-snake">{Array.from({ length: 9 }, (_, i) => <i key={i} className={`seg seg-${i}`} />)}</div><div className="phone-food">✦</div><div className="phone-bottom"><i /><i /><i /></div></div>
                </div>
                <div className="floating-chip chip-top"><span>✦</span> CLASSIC MODE</div>
                <div className="floating-chip chip-bottom"><b>+10</b><small>HIGH SCORE</small></div>
                <div className="hero-spark spark-one">✦</div><div className="hero-spark spark-two">✧</div>
              </div>
            </div>
            <div className="daily-card">
              <div className="daily-top"><span className="daily-icon"><Trophy size={17} /></span><span className="daily-label">DAILY QUEST</span><span className="quest-date">01 / 03</span></div>
              <div className="quest-art"><div className="quest-die">⚄</div><div className="quest-orbit orbit-a" /><div className="quest-orbit orbit-b" /><span>✦</span></div>
              <div className="quest-body"><span className="quest-tag">YOUR FIRST CHALLENGE</span><h3>Make your<br />first move.</h3><p>Jump into a game and start your PlayVerse journey.</p></div>
              <div className="quest-progress"><div><span>QUEST PROGRESS</span><b>{profile.sessions > 0 ? "1 / 1" : "0 / 1"}</b></div><div className="progress-track"><i style={{ width: profile.sessions > 0 ? "100%" : "0%" }} /></div></div>
              <button className="quest-button" onClick={() => launchGameById("tic-tac-toe")}>{profile.sessions > 0 ? "Play another round" : "Accept challenge"} <ArrowRight size={15} /></button>
            </div>
          </section>

          <section className="stats-strip">
            <div className="strip-item"><span className="strip-icon purple"><Grid2X2 size={16} /></span><div><b>08</b><small>GAMES IN THE HUB</small></div></div>
            <div className="strip-separator" />
            <div className="strip-item"><span className="strip-icon orange"><Users size={16} /></span><div><b>2–6</b><small>PLAYERS SUPPORTED</small></div></div>
            <div className="strip-separator" />
            <div className="strip-item"><span className="strip-icon green"><ShieldCheck size={16} /></span><div><b>100%</b><small>FREE TO EXPLORE</small></div></div>
            <div className="strip-note"><span className="live-dot" /> MORE GAMES LANDING SOON</div>
          </section>

          <section className="games-section">
            <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {hubView === "recent" ? "YOUR PLAY HISTORY" : hubView === "favorites" ? "YOUR PERSONAL COLLECTION" : "FIND YOUR NEXT FAVOURITE"}</div><h2>{hubView === "recent" ? <>Recently <span>played.</span></> : hubView === "favorites" ? <>Your <span>favourites.</span></> : <>Pick your <span>playstyle.</span></>}</h2></div><button className="view-all" onClick={() => { setHubView("discover"); setCategory("All games"); setQuery(""); }}>View all games <ArrowRight size={15} /></button></div>
            <div className="filter-row">
              <div className="category-filters">{CATEGORIES.map((item) => <button key={item} onClick={() => setCategory(item)} className={category === item ? "filter active" : "filter"}>{item}</button>)}</div>
              <button className="sort-button" onClick={() => setToast("Games are currently sorted by hand-picked order.")}>Featured <ChevronDown size={14} /></button>
            </div>
            <div className="games-grid">
              {filteredGames.map((game) => <GameCard key={game.id} game={game} onClick={() => launchGame(game)} favorite={profile.favorites.includes(game.id)} onToggleFavorite={() => toggleFavorite(game.id)} />)}
              {filteredGames.length === 0 && <div className="empty-state"><Search size={24} /><b>{hubView === "recent" ? "No recent games yet" : hubView === "favorites" ? "Your favourites list is empty" : "No games found"}</b><span>{hubView === "recent" ? "Start any game and it will appear here." : hubView === "favorites" ? "Tap the star on a game card to save it here." : "Try a different search or category."}</span>{hubView !== "discover" && <button className="view-all" onClick={() => setHubView("discover")}>Explore games <ArrowRight size={14} /></button>}</div>}
            </div>
          </section>

          <section className="friends-banner">
            <div className="friends-icon"><Users size={22} /></div>
            <div><span>THE MORE, THE MERRIER</span><h3>Game nights are better together.</h3><p>Create a private room, share an invite code and play Tic Tac Toe live with a friend.</p></div>
            <button onClick={() => setShowOnlineLobby(true)}>Create a room <ArrowRight size={15} /></button>
            <div className="friends-decoration">✦</div>
          </section>
          <footer className="footer"><div className="footer-brand"><Gamepad2 size={16} /> play<span>verse</span></div><span>Made for the love of play.</span><span>© 2026 PlayVerse</span></footer>
        </div>
      </main>

      {showProfile && <div className="pv-panel-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowProfile(false); }}>
        <section className="pv-player-panel" role="dialog" aria-modal="true" aria-labelledby="pv-profile-title">
          <div className="pv-panel-heading"><div><span className="modal-kicker">YOUR PLAYVERSE ID</span><h2 id="pv-profile-title">Player profile</h2></div><button className="icon-button" onClick={() => setShowProfile(false)} aria-label="Close profile"><X size={18} /></button></div>
          <div className="pv-profile-hero"><div className="pv-profile-avatar">{playerInitials}</div><div><b>{profile.displayName}</b><span>Local player · This device</span></div><span className="pv-level">LEVEL {Math.max(1, Math.floor(profile.sessions / 5) + 1).toString().padStart(2, "0")}</span></div>
          <label className="pv-field-label" htmlFor="pv-player-name">DISPLAY NAME</label>
          <div className="pv-name-row"><input id="pv-player-name" maxLength={22} value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="Enter player name" /><button onClick={savePlayerName} disabled={!draftName.trim()}>Save</button></div>
          <div className="pv-profile-stats"><div><b>{profile.sessions}</b><span>SESSIONS</span></div><div><b>{profile.played.length}/8</b><span>GAMES TRIED</span></div><div><b>{profile.favorites.length}</b><span>FAVOURITES</span></div></div>
          <div className="pv-achievements-title">YOUR MILESTONES</div>
          <div className="pv-achievement-list">
            <div className={profile.sessions >= 1 ? "earned" : ""}><span>✦</span><div><b>First move</b><small>Launch your first game</small></div><strong>{profile.sessions >= 1 ? "UNLOCKED" : "LOCKED"}</strong></div>
            <div className={profile.played.length >= 4 ? "earned" : ""}><span>◈</span><div><b>Game explorer</b><small>Try four different games</small></div><strong>{profile.played.length >= 4 ? "UNLOCKED" : profile.played.length + "/4"}</strong></div>
            <div className={profile.played.length >= 8 ? "earned" : ""}><span>♛</span><div><b>Full collection</b><small>Try every game in the hub</small></div><strong>{profile.played.length >= 8 ? "UNLOCKED" : profile.played.length + "/8"}</strong></div>
          </div>
          <p className="pv-local-note">Your profile, favourites and recent games are saved in this browser. They are not synced to other devices yet.</p>
        </section>
      </div>}

      {showSettings && <div className="pv-panel-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSettings(false); }}>
        <section className="pv-player-panel pv-settings-panel" role="dialog" aria-modal="true" aria-labelledby="pv-settings-title">
          <div className="pv-panel-heading"><div><span className="modal-kicker">MAKE IT YOURS</span><h2 id="pv-settings-title">Game settings</h2></div><button className="icon-button" onClick={() => setShowSettings(false)} aria-label="Close settings"><X size={18} /></button></div>
          <div className="pv-setting-row"><div><b>Reduce motion</b><span>Minimise decorative animations and transitions</span></div><button className={profile.reduceMotion ? "pv-switch on" : "pv-switch"} role="switch" aria-checked={profile.reduceMotion} onClick={() => setProfile((current) => ({ ...current, reduceMotion: !current.reduceMotion }))}><i /></button></div>
          <div className="pv-setting-foot"><ShieldCheck size={17} /><span>Preferences are stored locally on this device. Game rules and match logic are unchanged.</span></div>
          <button className="pv-done-button" onClick={() => setShowSettings(false)}>Done</button>
        </section>
      </div>}

      {activeGame && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeGame(); }}>
        <section className={`game-modal ${activeGame}-modal`} role="dialog" aria-modal="true" aria-label={`${activeGame} game`}>
          <div className="modal-header"><div className="modal-game-icon">{activeGame === "snake" ? "🐍" : activeGame === "ludo" ? "🎲" : activeGame === "snakes-ladders" ? "🪜" : activeGame === "uno" ? "🃏" : activeGame === "plus-minus" ? "±" : activeGame === "three-two-five" || activeGame === "call-break" ? "♠" : "✕"}</div><div><span className="modal-kicker">PLAYVERSE ARCADE</span><h2>{activeGame === "snake" ? "Classic Snake" : activeGame === "tic-tac-toe" ? "Tic Tac Toe" : activeGame === "ludo" ? "Ludo Royale" : activeGame === "snakes-ladders" ? "Snakes & Ladders" : activeGame === "uno" ? "UNO" : activeGame === "plus-minus" ? "Plus Minus 50" : activeGame === "three-two-five" ? "3–2–5" : activeGame === "call-break" ? "Call Break" : activeGame}</h2></div><button className="icon-button modal-close" onClick={closeGame} aria-label="Close game"><X size={20} /></button></div>
          {activeGame === "snake" ? <SnakeGame /> : activeGame === "tic-tac-toe" ? <TicTacToeGame /> : activeGame === "ludo" ? <LudoGame /> : activeGame === "snakes-ladders" ? <SnakesLaddersGame /> : activeGame === "uno" ? <UnoGame /> : activeGame === "plus-minus" ? <PlusMinusGame /> : activeGame === "three-two-five" ? <ThreeTwoFiveGame /> : activeGame === "call-break" ? <CallBreakGame /> : null}
        </section>
      </div>}

      {showOnlineLobby && <OnlinePlay playerName={profile.displayName} initialRoom={incomingRoom} onClose={() => setShowOnlineLobby(false)} />}

      {toast && <div className="toast"><span>✦</span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}

function GameCard({ game, onClick, favorite, onToggleFavorite }: { game: Game; onClick: () => void; favorite: boolean; onToggleFavorite: () => void }) {
  const Icon = game.category === "Board games" ? Dice5 : game.category === "Card games" ? Sparkles : Zap;
  return (
    <div className="game-card-wrap">
      <button className={`game-card card-${game.accent}`} onClick={onClick}>
        <div className="game-card-art"><GameArtwork id={game.id} /><span className={`game-tag ${game.status === "ready" ? "tag-ready" : ""}`}>{game.tag || (game.status === "ready" ? "PLAY NOW" : "COMING SOON")}</span>{game.status === "coming" && <span className="lock-chip"><span>✦</span> IN DEVELOPMENT</span>}</div>
        <div className="game-card-info"><div className="game-card-icon"><Icon size={17} /></div><div className="game-card-text"><h3>{game.title}</h3><p>{game.subtitle}</p></div><span className="game-arrow"><ArrowRight size={17} /></span></div>
        <div className="game-card-foot"><span><Users size={13} />{game.players}</span><i /><span><Clock3 size={13} />{game.time}</span></div>
      </button>
      <button type="button" className={`game-favorite ${favorite ? "is-favorite" : ""}`} onClick={(event) => { event.stopPropagation(); onToggleFavorite(); }} aria-label={favorite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`} title={favorite ? "Remove favourite" : "Add to favourites"}><Star size={15} fill={favorite ? "currentColor" : "none"} /></button>
    </div>
  );
}
export default App;