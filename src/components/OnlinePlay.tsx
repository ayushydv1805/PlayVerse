import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Link2, LoaderCircle, LockKeyhole, Radio, RefreshCw, Send, ShieldCheck, Swords, Users, Wifi, WifiOff, X } from "lucide-react";
import Peer, { type DataConnection } from "peerjs";

type Mark = "X" | "O" | null;
type Role = "host" | "guest";
type Score = { X: number; O: number; draws: number };
type MatchState = {
  board: Mark[];
  turn: "X" | "O";
  winner: "X" | "O" | null;
  draw: boolean;
  lastMove: number | null;
  score: Score;
};
type RoomMessage =
  | { type: "hello"; name: string }
  | { type: "move"; index: number }
  | { type: "state"; state: MatchState }
  | { type: "rematch" }
  | { type: "leave" };

const WIN_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function initialMatch(score: Score = { X: 0, O: 0, draws: 0 }): MatchState {
  return { board: Array(9).fill(null), turn: "X", winner: null, draw: false, lastMove: null, score };
}

function winnerOf(board: Mark[]): "X" | "O" | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function placeMark(state: MatchState, index: number, mark: "X" | "O"): MatchState {
  if (!Number.isInteger(index) || index < 0 || index > 8 || state.board[index] || state.winner || state.draw || state.turn !== mark) return state;
  const board = [...state.board];
  board[index] = mark;
  const winner = winnerOf(board);
  const draw = !winner && board.every(Boolean);
  const score = winner
    ? { ...state.score, [winner]: state.score[winner] + 1 }
    : draw ? { ...state.score, draws: state.score.draws + 1 } : state.score;
  return { board, turn: winner || draw ? state.turn : mark === "X" ? "O" : "X", winner, draw, lastMove: index, score };
}

function roomToken(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
}

function cleanRoomCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^PV/, "").slice(0, 8);
}

function cleanName(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, 22) || "Player";
}

function messageFrom(value: unknown): RoomMessage | null {
  if (!value || typeof value !== "object" || !("type" in value)) return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.type === "hello" && typeof candidate.name === "string") return { type: "hello", name: cleanName(candidate.name) };
  if (candidate.type === "move" && typeof candidate.index === "number") return { type: "move", index: candidate.index };
  if (candidate.type === "rematch" || candidate.type === "leave") return { type: candidate.type };
  if (candidate.type === "state" && candidate.state && typeof candidate.state === "object") {
    const raw = candidate.state as Partial<MatchState>;
    if (Array.isArray(raw.board) && raw.board.length === 9 && raw.board.every((mark) => mark === null || mark === "X" || mark === "O")
      && (raw.turn === "X" || raw.turn === "O") && raw.score && typeof raw.score === "object") {
      return { type: "state", state: raw as MatchState };
    }
  }
  return null;
}

function peerErrorMessage(type: string): string {
  if (type === "peer-unavailable") return "We couldn't find that room. Check the code and make sure the host is still online.";
  if (type === "unavailable-id") return "That room code is already in use. Create a fresh room and try again.";
  if (type === "browser-incompatible") return "This browser doesn't support the connection features needed for online play. Try an updated Chrome, Edge or Safari.";
  if (type === "network" || type === "server-error") return "The room connection service is unavailable. Check your internet and try again.";
  if (type === "webrtc") return "A direct connection couldn't be created. Some networks block peer-to-peer connections.";
  return "The room connection encountered a problem. Please try again.";
}

export default function OnlinePlay({ playerName, initialRoom = "", onClose }: { playerName: string; initialRoom?: string; onClose: () => void }) {
  const [view, setView] = useState<"home" | "joining" | "room">(initialRoom ? "home" : "home");
  const [joinCode, setJoinCode] = useState(cleanRoomCode(initialRoom));
  const [roomCode, setRoomCode] = useState("");
  const [role, setRole] = useState<Role>("host");
  const [roomStatus, setRoomStatus] = useState<"creating" | "waiting" | "connecting" | "connected" | "disconnected">("creating");
  const [opponentName, setOpponentName] = useState("Waiting for player");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [match, setMatch] = useState<MatchState>(() => initialMatch());
  const [pendingMove, setPendingMove] = useState<number | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const connectionRef = useRef<DataConnection | null>(null);
  const roleRef = useRef<Role>("host");
  const matchRef = useRef<MatchState>(match);
  const playerNameRef = useRef(playerName);

  useEffect(() => { playerNameRef.current = playerName; }, [playerName]);
  useEffect(() => { matchRef.current = match; }, [match]);

  const stopConnection = () => {
    try { connectionRef.current?.close(); } catch { /* Connection may already be closed. */ }
    try { peerRef.current?.destroy(); } catch { /* Peer may already be destroyed. */ }
    connectionRef.current = null;
    peerRef.current = null;
  };

  useEffect(() => () => stopConnection(), []);

  const send = (message: RoomMessage) => {
    const connection = connectionRef.current;
    if (connection?.open) connection.send(message);
  };

  const publishState = (next: MatchState) => {
    matchRef.current = next;
    setMatch(next);
    send({ type: "state", state: next });
  };

  const resetRound = () => {
    const next = initialMatch(matchRef.current.score);
    publishState(next);
    setPendingMove(null);
  };

  const handleMessage = (incoming: unknown, connectionRole: Role) => {
    const message = messageFrom(incoming);
    if (!message) return;

    if (message.type === "hello" && connectionRole === "host") {
      setOpponentName(message.name);
      setRoomStatus("connected");
      send({ type: "state", state: matchRef.current });
      return;
    }

    if (message.type === "state" && connectionRole === "guest") {
      matchRef.current = message.state;
      setMatch(message.state);
      setPendingMove(null);
      return;
    }

    if (message.type === "move" && connectionRole === "host") {
      const next = placeMark(matchRef.current, message.index, "O");
      if (next !== matchRef.current) publishState(next);
      return;
    }

    if (message.type === "rematch" && connectionRole === "host") {
      resetRound();
    }
  };

  const bindConnection = (connection: DataConnection, connectionRole: Role) => {
    connectionRef.current = connection;
    connection.on("open", () => {
      setRoomStatus("connected");
      setError("");
      if (connectionRole === "guest") connection.send({ type: "hello", name: cleanName(playerNameRef.current) } satisfies RoomMessage);
    });
    connection.on("data", (data) => handleMessage(data, connectionRole));
    connection.on("close", () => {
      setRoomStatus("disconnected");
      setPendingMove(null);
      setOpponentName("Player disconnected");
    });
    connection.on("error", () => {
      setRoomStatus("disconnected");
      setError("The direct connection was interrupted. Create a new room or rejoin with a fresh invite.");
    });
  };

  const handlePeerError = (peerError: { type?: string }) => {
    setBusy(false);
    setRoomStatus("disconnected");
    setError(peerErrorMessage(peerError.type || "unknown"));
  };

  const createRoom = () => {
    stopConnection();
    setError("");
    setBusy(true);
    setRoomStatus("creating");
    setRole("host");
    roleRef.current = "host";
    setOpponentName("Waiting for player");
    setMatch(initialMatch());
    const code = roomToken();
    const peer = new Peer(`pv-${code.toLowerCase()}`);
    peerRef.current = peer;
    peer.on("open", (id) => {
      setRoomCode(id.slice(3).toUpperCase());
      setView("room");
      setRoomStatus("waiting");
      setBusy(false);
    });
    peer.on("connection", (connection) => {
      if (connectionRef.current && connectionRef.current.open) {
        connection.close();
        return;
      }
      bindConnection(connection, "host");
    });
    peer.on("error", handlePeerError);
    peer.on("disconnected", () => setError("Signalling connection lost. Your current direct match may continue, but new players cannot join."));
  };

  const joinRoom = () => {
    const code = cleanRoomCode(joinCode);
    if (code.length !== 8) {
      setError("Enter the complete 8-character room code.");
      return;
    }
    stopConnection();
    setError("");
    setBusy(true);
    setRoomStatus("connecting");
    setRole("guest");
    roleRef.current = "guest";
    setOpponentName("Host");
    setMatch(initialMatch());
    setView("joining");
    const peer = new Peer();
    peerRef.current = peer;
    peer.on("open", () => {
      const connection = peer.connect(`pv-${code.toLowerCase()}`, { reliable: true, serialization: "json" });
      bindConnection(connection, "guest");
      connection.on("open", () => setBusy(false));
    });
    peer.on("error", handlePeerError);
    peer.on("disconnected", () => setError("Signalling connection lost. Check your network."));
  };

  const leaveRoom = () => {
    send({ type: "leave" });
    stopConnection();
    setBusy(false);
    setError("");
    setRoomStatus("creating");
    setRoomCode("");
    setOpponentName("Waiting for player");
    setPendingMove(null);
    setView("home");
    setMatch(initialMatch());
  };

  const makeMove = (index: number) => {
    if (roomStatus !== "connected" || match.winner || match.draw || match.board[index] || pendingMove !== null) return;
    if (role === "host") {
      const next = placeMark(matchRef.current, index, "X");
      if (next !== matchRef.current) publishState(next);
    } else if (match.turn === "O") {
      setPendingMove(index);
      send({ type: "move", index });
    }
  };

  const requestRematch = () => {
    if (role === "host") resetRound();
    else send({ type: "rematch" });
  };

  const copyInvite = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("room", roomCode);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopyState("copied");
    } catch {
      try {
        await navigator.clipboard.writeText(roomCode);
        setCopyState("copied");
      } catch {
        setCopyState("failed");
      }
    }
    window.setTimeout(() => setCopyState("idle"), 2200);
  };

  const localName = cleanName(playerName);
  const xName = role === "host" ? localName : opponentName;
  const oName = role === "guest" ? localName : opponentName;
  const yourMark = role === "host" ? "X" : "O";
  const yourTurn = match.turn === yourMark;
  const finished = Boolean(match.winner || match.draw);
  const statusText = roomStatus === "connected"
    ? (finished ? "ROUND COMPLETE" : match.turn === yourMark ? "YOUR TURN" : opponentName.toUpperCase() + "'S TURN")
    : roomStatus === "waiting" ? "WAITING FOR A FRIEND"
      : roomStatus === "connecting" || roomStatus === "creating" ? "CONNECTING"
        : "CONNECTION LOST";

  const inviteUrl = useMemo(() => {
    if (!roomCode) return "";
    const url = new URL(window.location.href);
    url.searchParams.set("room", roomCode);
    return url.toString();
  }, [roomCode]);

  return (
    <div className="pv-online-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="pv-online-panel" role="dialog" aria-modal="true" aria-labelledby="pv-online-title">
        <header className="pv-online-header">
          <div className="pv-online-brand"><span className="pv-online-mark"><Swords size={19} /></span><div><span className="modal-kicker">PLAYVERSE MULTIPLAYER</span><h2 id="pv-online-title">Play with friends</h2></div></div>
          <button className="icon-button" onClick={onClose} aria-label="Close online play"><X size={19} /></button>
        </header>

        {view === "home" && (
          <div className="pv-online-home">
            <div className="pv-online-intro"><span className="pv-online-live"><i /> PRIVATE PEER-TO-PEER ROOMS</span><h3>Same room.<br /><em>Different screens.</em></h3><p>Create a private invite or join a friend. Your first online game is Tic Tac Toe, with moves synchronized live between both players.</p></div>
            <div className="pv-online-options">
              <div className="pv-online-option"><span className="pv-option-icon"><Users size={20} /></span><div><b>Create a private room</b><small>Host a match and invite one friend with a room code.</small></div><button onClick={createRoom} disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : "Create room"}</button></div>
              <div className="pv-online-option pv-online-join"><span className="pv-option-icon"><Link2 size={20} /></span><div><b>Join a room</b><small>Enter the 8-character code shared by your friend.</small></div><div className="pv-join-action"><input aria-label="Room code" value={joinCode} onChange={(event) => { setJoinCode(cleanRoomCode(event.target.value)); setError(""); }} placeholder="ABCD2345" maxLength={8} /><button onClick={joinRoom} disabled={busy}>Join</button></div></div>
            </div>
            {error && <div className="pv-online-error" role="alert">{error}</div>}
            <div className="pv-online-footnote"><ShieldCheck size={16} /><span>No account required. Room codes are randomly generated. Game state travels directly between players over WebRTC; the signalling service only helps establish the connection.</span></div>
          </div>
        )}

        {(view === "joining" || view === "room") && (
          <div className="pv-online-room">
            <div className="pv-room-topline"><button className="pv-room-back" onClick={leaveRoom}><ArrowLeft size={15} /> Leave room</button><span className={roomStatus === "connected" ? "pv-connection-pill is-online" : "pv-connection-pill"}>{roomStatus === "connected" ? <><Wifi size={13} /> CONNECTED</> : roomStatus === "disconnected" ? <><WifiOff size={13} /> OFFLINE</> : <><LoaderCircle className="spin" size={13} /> {roomStatus === "waiting" ? "WAITING" : "CONNECTING"}</>}</span></div>
            {view === "joining" && <div className="pv-connecting-state"><LoaderCircle className="spin" size={28} /><b>Joining room {cleanRoomCode(joinCode)}…</b><span>Finding your friend and opening a direct connection.</span><button onClick={leaveRoom}>Cancel</button>{error && <div className="pv-online-error">{error}</div>}</div>}
            {view === "room" && (
              <>
                <div className="pv-room-grid">
                  <div className="pv-room-main">
                    <div className="pv-match-heading"><div><span className="pv-online-live"><i /> TIC TAC TOE · 1 VS 1</span><h3>{roomStatus === "connected" ? "Match ready" : "Your room is ready"}</h3><p>{roomStatus === "connected" ? "A move on one screen appears on the other instantly." : "Share your invite. Your friend can join from another device."}</p></div><div className="pv-mini-badge"><LockKeyhole size={15} /> PRIVATE</div></div>
                    <div className="pv-online-board-wrap">
                      <div className="pv-online-status">{statusText}</div>
                      <div className="pv-online-board" aria-label="Online Tic Tac Toe board">
                        {match.board.map((mark, index) => {
                          const canPlay = roomStatus === "connected" && yourTurn && !finished && !mark && pendingMove === null;
                          return <button key={index} className={`pv-online-cell ${mark ? `mark-${mark.toLowerCase()}` : ""} ${match.lastMove === index ? "last-move" : ""}`} disabled={!canPlay} onClick={() => makeMove(index)} aria-label={`Cell ${index + 1} ${mark ? `is ${mark}` : "empty"}`}>{mark || <span>{index + 1}</span>}</button>;
                        })}
                      </div>
                      {roomStatus === "connected" && finished && <div className="pv-online-result">{match.winner ? `${match.winner === "X" ? xName : oName} wins this round` : "It's a draw!"}</div>}
                      {roomStatus === "connected" && <button className="pv-online-rematch" onClick={requestRematch} disabled={!finished}>{role === "host" ? <RefreshCw size={14} /> : <Send size={14} />} {role === "host" ? "Start next round" : "Request rematch"}</button>}
                    </div>
                    <div className="pv-online-scores"><div><span className="score-mark x">X</span><div><b>{xName}</b><small>{role === "host" ? "YOU · HOST" : "HOST"}</small></div><strong>{match.score.X}</strong></div><div><span className="score-mark o">O</span><div><b>{oName}</b><small>{role === "guest" ? "YOU · GUEST" : "GUEST"}</small></div><strong>{match.score.O}</strong></div><div className="pv-draw-score"><span>DRAWS</span><b>{match.score.draws}</b></div></div>
                  </div>
                  <aside className="pv-room-aside">
                    <div className="pv-invite-card"><span className="pv-field-label">YOUR ROOM CODE</span><strong>{roomCode || cleanRoomCode(joinCode)}</strong><small>Share this with one friend to join your match.</small><button onClick={copyInvite} disabled={!roomCode}><Copy size={15} /> {copyState === "copied" ? "Copied invite link" : copyState === "failed" ? "Copy unavailable" : "Copy invite link"}</button></div>
                    <div className="pv-player-list"><span className="pv-field-label">PLAYERS IN ROOM</span><div><i className="is-online-dot" /><span><b>{xName}</b><small>Host · X</small></span><strong>YOU</strong></div><div className={roomStatus === "connected" ? "" : "waiting-player"}><i className={roomStatus === "connected" ? "is-online-dot" : ""} /><span><b>{oName}</b><small>Guest · O</small></span><strong>{roomStatus === "connected" ? "ONLINE" : "WAITING"}</strong></div></div>
                    <div className="pv-room-security"><ShieldCheck size={16} /><span>Only someone with your invite code can attempt to join. Never post a private room link publicly.</span></div>
                  </aside>
                </div>
                {error && <div className="pv-online-error" role="alert">{error}</div>}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
