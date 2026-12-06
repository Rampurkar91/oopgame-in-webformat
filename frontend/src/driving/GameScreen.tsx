import {
  CITY,
  DISTRICTS,
  CITY_HOSPITALS,
  cityRoute,
  chunkAt,
  nearbyChunks,
} from "./city";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Pause,
  Play,
  Radio,
  Volume2,
  VolumeX,
  Siren,
  HeartPulse,
  Shield,
  Flag,
  LogOut,
} from "lucide-react";
import { RescueScene } from "./scene";
import { RescueSession, emptyControls, distance, door } from "./session";
import { HOMES, HOSPITAL, type Livery, type Point } from "./model";
function SteeringWheel({
  size,
  style,
}: {
  size: number;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      style={style}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M3.5 9l6.5 2m4 0l6.5-2M12 14v7" />
    </svg>
  );
}
export const fmt = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
export function Minimap({
  session: s,
  trace,
  large = false,
}: {
  session?: RescueSession;
  trace?: Point[];
  large?: boolean;
}) {
  if (s?.cityEnabled) {
    const centre = chunkAt(s.actor),
      cx = centre.x * 240,
      cz = centre.z * 240;
    const x = (n: number) => (n - cx) * 0.55 + 90,
      z = (n: number) => (n - cz) * 0.55 + 90;
    const hospital = s.hospital;
    return (
      <svg
        className="drive-map"
        viewBox="0 0 180 180"
        aria-label="City minimap"
      >
        <rect width="180" height="180" rx="14" fill="#d9e4d0" />
        {[-120, -60, 0, 60, 120].map((r) => (
          <path
            key={r}
            d={`M${r * 0.55 + 90} 0V180M0 ${r * 0.55 + 90}H180`}
            stroke="#899b98"
            strokeWidth="7"
          />
        ))}
        {nearbyChunks(s.actor)
          .flatMap((c) => c.buildings)
          .map((b) => (
            <g key={b.id}>
              <rect
                x={x(b.x) - 3}
                y={z(b.z) - 3}
                width="6"
                height="6"
                fill={b.kind === "home" ? "#9aab8e" : "#1677ff"}
              />
              {b.kind !== "home" && (
                <text x={x(b.x) + 4} y={z(b.z) + 2} fontSize="5">
                  {
                    {
                      mall: "MALL",
                      station: "RAIL",
                      school: "SCH",
                      market: "BAZ",
                      industrial: "IND",
                      commercial: "BIZ",
                      hospital: "H",
                    }[b.kind]
                  }
                </text>
              )}
            </g>
          ))}
        {s.event && (
          <path
            d={`M${x(s.eventOrigin.x - 6)} ${z(s.eventOrigin.z - 25)}h${12 * 0.55}`}
            stroke="#f04452"
            strokeWidth="4"
          />
        )}
        <polyline
          points={cityRoute(s.actor, s.target)
            .map((p) => `${x(p.x)},${z(p.z)}`)
            .join(" ")}
          fill="none"
          stroke="#1677ff"
          strokeWidth="1.5"
        />
        <rect
          x={x(hospital.x) - 4}
          y={z(hospital.z) - 4}
          width="8"
          height="8"
          fill="#16c784"
        />
        {s.calls
          .filter((c) => c.status === "waiting")
          .map((c) => (
            <circle
              key={c.id}
              cx={x(door(c.house).x)}
              cy={z(door(c.house).z)}
              r="3"
              fill="#ff9f1c"
            />
          ))}
        <circle
          cx={x(s.car.x)}
          cy={z(s.car.z)}
          r="3"
          fill="#1677ff"
          stroke="white"
        />
        {s.stage !== "driving" && (
          <circle cx={x(s.person.x)} cy={z(s.person.z)} r="2" fill="#f04452" />
        )}
      </svg>
    );
  }
  const c = (n: number) => n * 0.82 + 90;
  return (
    <svg
      className={large ? "drive-map large" : "drive-map"}
      viewBox="0 0 180 180"
      aria-label="City minimap"
    >
      <rect width="180" height="180" rx="14" fill="#d9e4d0" />
      {[-60, 0, 60].map((r) => (
        <g key={r}>
          <path
            d={`M${c(r)} 0V180M0 ${c(r)}H180`}
            stroke="#a7b7a4"
            strokeWidth="12"
          />
          <path
            d={`M${c(r)} 0V180M0 ${c(r)}H180`}
            stroke="#d5d9c9"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        </g>
      ))}
      {HOMES.map((h, i) => (
        <rect
          key={i}
          x={c(h.x) - 4}
          y={c(h.z) - 4}
          width="8"
          height="8"
          rx="1"
          fill="#9aab8e"
        />
      ))}
      <rect
        x={c(HOSPITAL.x) - 5}
        y={c(HOSPITAL.z) - 5}
        width="10"
        height="10"
        rx="2"
        fill="#258969"
      />
      <path
        d={`M${c(HOSPITAL.x) - 3} ${c(HOSPITAL.z)}h6m-3-3v6`}
        stroke="white"
        strokeWidth="1.2"
      />
      {trace && (
        <polyline
          points={trace.map((p) => `${c(p.x)},${c(p.z)}`).join(" ")}
          fill="none"
          stroke="#eb724c"
          strokeWidth="1.6"
        />
      )}
      {s && (
        <>
          {s.calls
            .filter((call) => call.status === "waiting")
            .map((call) => {
              const h = door(call.house);
              return (
                <circle
                  key={call.id}
                  cx={c(h.x)}
                  cy={c(h.z)}
                  r="4"
                  fill={s.active === call.id ? "#e2734f" : "#efba5d"}
                  stroke="white"
                  strokeWidth="1.2"
                />
              );
            })}
          {s.event && (
            <path
              d={`M${c(-6)} ${c(-25)}h10`}
              stroke="#cb5545"
              strokeWidth="4"
            />
          )}
          <circle
            cx={c(s.car.x)}
            cy={c(s.car.z)}
            r="4"
            fill="#176f65"
            stroke="white"
            strokeWidth="1.5"
          />
          {s.stage !== "driving" && (
            <circle
              cx={c(s.person.x)}
              cy={c(s.person.z)}
              r="2.5"
              fill="#f16841"
            />
          )}
        </>
      )}
    </svg>
  );
}
export function CityPreview({
  livery,
  vehicle = 0,
  rank = 0,
}: {
  livery: Livery;
  vehicle?: number;
  rank?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [previewLivery, setPreviewLivery] = useState(livery);
  useEffect(() => {
    const timer = setTimeout(() => setPreviewLivery(livery), 220);
    return () => clearTimeout(timer);
  }, [livery.color, livery.name, livery.decal, livery.lights]);
  useEffect(() => {
    if (!host.current) return;
    const session = new RescueSession(
      {
        id: 0,
        name: "Preview",
        subtitle: "",
        description: "",
        houses: [10],
        limit: 0,
        weather: "clear",
        events: false,
        traffic: false,
        mode: "free",
      },
      vehicle,
    );
    let scene: RescueScene | undefined;
    try {
      scene = new RescueScene(
        host.current,
        session,
        previewLivery,
        (dt) => {
          session.elapsed += dt;
        },
        true,
        rank,
      );
    } catch {
      setFailed(true);
    }
    return () => scene?.dispose();
  }, [
    previewLivery.color,
    previewLivery.name,
    previewLivery.decal,
    previewLivery.lights,
    vehicle,
    rank,
  ]);
  return (
    <div
      ref={host}
      className="city-preview"
      aria-label="3D ambulance and neighbourhood preview"
    >
      {failed && (
        <div className="webgl-note">
          3D preview needs WebGL. Enable hardware acceleration in your browser.
        </div>
      )}
    </div>
  );
}
export default function GameScreen({
  session: s,
  livery,
  onExit,
  onFinish,
}: {
  session: RescueSession;
  livery: Livery;
  onExit: () => void;
  onFinish: (s: RescueSession) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    shell = useRef<HTMLDivElement>(null),
    controls = useRef(emptyControls()),
    done = useRef(false);
  const [tick, setTick] = useState(0),
    [audio, setAudio] = useState(false),
    [failed, setFailed] = useState(""),
    [wheel, setWheel] = useState(0);
  const audioRef = useRef(false),
    lastSpoken = useRef(0);
  useEffect(() => {
    audioRef.current = audio;
    if (!audio) window.speechSynthesis?.cancel();
  }, [audio]);
  useEffect(() => {
    if (!host.current) return;
    let scene: RescueScene | undefined;
    let accumulated = 0;
    try {
      scene = new RescueScene(host.current, s, livery, (dt) => {
        for (let remaining = dt; remaining > 0; remaining -= 0.02)
          s.step(Math.min(0.02, remaining), controls.current);
        accumulated += dt;
        if (accumulated > 0.1) {
          accumulated = 0;
          setTick((t) => t + 1);
        }
        if (s.result && !done.current) {
          done.current = true;
          onFinish(s);
        }
      });
    } catch (e) {
      setFailed(
        `3D could not start. Enable WebGL / hardware acceleration and reload. ${e instanceof Error ? e.message : ""}`,
      );
    }
    return () => scene?.dispose();
  }, [s]);
  useEffect(() => {
    const map: Record<string, keyof ReturnType<typeof emptyControls>> = {
      w: "up",
      ArrowUp: "up",
      s: "down",
      ArrowDown: "down",
      a: "left",
      ArrowLeft: "left",
      d: "right",
      ArrowRight: "right",
      " ": "brake",
    };
    const down = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (map[key]) {
        e.preventDefault();
        controls.current[map[key]] = true;
      }
      if (e.repeat) return;
      if (key === "e") s.interact();
      if (key === "q") s.toggleSiren();
      if (key === "f") s.toggleDoor();
      if (key === "g") s.enterExitBuilding();
      if (key === "Escape") {
        s.paused = !s.paused;
        controls.current = emptyControls();
      }
      if (["1", "2", "3"].includes(key)) s.aid(+key - 1);
      setTick((t) => t + 1);
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (map[key]) {
        e.preventDefault();
        controls.current[map[key]] = false;
      }
    };
    const blur = () => {
      s.paused = true;
      controls.current = emptyControls();
      setTick((t) => t + 1);
    };
    let wasFullscreen = !!document.fullscreenElement;
    const fullscreen = () => {
      if (wasFullscreen && !document.fullscreenElement) blur();
      wasFullscreen = !!document.fullscreenElement;
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    document.addEventListener("fullscreenchange", fullscreen);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("fullscreenchange", fullscreen);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      window.speechSynthesis?.cancel();
    };
  }, [s]);
  useEffect(() => {
    const item = s.events[0];
    if (!item || item.id === lastSpoken.current || !audio || s.paused) return;
    lastSpoken.current = item.id;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(item.text);
      speech.rate = 1.05;
      window.speechSynthesis.speak(speech);
    }
  }, [tick, audio]);
  useEffect(() => {
    if (!audio || !s.siren || s.paused) return;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      gain.gain.value = 0.025;
      oscillator.type = "sine";
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      let high = false;
      const id = setInterval(() => {
        high = !high;
        oscillator.frequency.setTargetAtTime(
          high ? 780 : 530,
          context!.currentTime,
          0.12,
        );
      }, 500);
      return () => {
        clearInterval(id);
        oscillator.stop();
        void context?.close();
      };
    } catch {
      return;
    }
  }, [audio, s.siren, s.paused]);
  const press = (key: keyof ReturnType<typeof emptyControls>) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      controls.current[key] = true;
    },
    onPointerUp: () => {
      controls.current[key] = false;
    },
    onPointerCancel: () => {
      controls.current[key] = false;
    },
    onLostPointerCapture: () => {
      controls.current[key] = false;
    },
  });
  const turnWheel = (e: React.PointerEvent<HTMLButtonElement>) => {
    const bounds = e.currentTarget.getBoundingClientRect();
    const turn = Math.max(
      -1,
      Math.min(
        1,
        (e.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2),
      ),
    );
    controls.current.left = turn < -0.15;
    controls.current.right = turn > 0.15;
    setWheel(turn * 70);
  };
  const releaseWheel = () => {
    controls.current.left = false;
    controls.current.right = false;
    setWheel(0);
  };
  const action = () => {
    s.interact();
    setTick((t) => t + 1);
  };
  return (
    <div className="gaming-shell" ref={shell}>
      <div className="game-canvas" ref={host} />
      {failed && (
        <div className="game-error">
          <h2>We need your graphics engine.</h2>
          <p>{failed}</p>
          <button onClick={onExit}>Return to station</button>
        </div>
      )}
      <div className="game-top">
        <button
          className="hud-icon"
          aria-label="Pause game"
          onClick={() => {
            s.paused = !s.paused;
            controls.current = emptyControls();
            setTick((t) => t + 1);
          }}
        >
          <Pause size={19} />
        </button>
        <div className="game-title">
          <span>
            {s.mission.mode.toUpperCase()} / {s.mission.weather.toUpperCase()}
          </span>
          <strong>{s.mission.name}</strong>
        </div>
        <div className="game-score">
          <Flag size={16} />
          {s.delivered} / {s.calls.length}
          <span>RESCUED</span>
        </div>
        <div className="game-timer">
          {s.relaxed ? "∞" : fmt(Math.max(0, s.mission.limit - s.elapsed))}
          <span>{s.relaxed ? "NO TIME PRESSURE" : "TIME REMAINING"}</span>
        </div>
        <button
          className="hud-icon"
          aria-label={audio ? "Mute radio" : "Enable radio audio"}
          onClick={() => setAudio(!audio)}
        >
          {audio ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          className="hud-icon"
          aria-label="Enter fullscreen"
          onClick={() => {
            if (document.fullscreenElement)
              void document.exitFullscreen().catch(() => {});
            else void shell.current?.requestFullscreen?.().catch(() => {});
          }}
        >
          <Maximize size={18} />
        </button>
      </div>
      <div className="direction-guide">
        <ArrowUp
          size={21}
          style={{
            transform: `rotate(${((Math.atan2(s.target.x - s.actor.x, s.target.z - s.actor.z) - (s.stage === "driving" ? s.car.angle : Math.PI)) * -180) / Math.PI}deg)`,
          }}
        />
        <div>
          <b>
            {Math.round(distance(s.actor, s.target))} m ·{" "}
            {s.onboard.length && s.current.status !== "waiting"
              ? "HOSPITAL"
              : "SELECTED CALL"}
          </b>
          <span aria-label="Compass heading">
            {(((((s.car.angle * 180) / Math.PI) % 360) + 360) % 360) | 0}°
            heading
          </span>
        </div>
      </div>
      <div className="dispatch-stack">
        <div className="dispatch-heading">
          <span className="pulse-dot" /> DISPATCH / LIVE CALLS
        </div>
        {s.calls
          .filter((c) => c.status === "waiting")
          .slice(0, 2)
          .map((c) => (
            <button
              key={c.id}
              className={`call-card ${s.active === c.id ? "chosen" : ""}`}
              disabled={s.stage !== "driving"}
              onClick={() => {
                s.choose(c.id);
                setTick((t) => t + 1);
              }}
            >
              <span>
                HOUSE {String(c.house + 1).padStart(2, "0")} ·{" "}
                {Math.round(distance(s.car, door(c.house)))}m
              </span>
              <strong>{c.name}</strong>
              <small>
                {c.kind}
                {c.house >= 16 ? ` · ${c.injury} · priority ${c.priority}` : ""}
              </small>
              <b>
                {s.active === c.id ? "RESPONDING" : "SELECT CALL"}{" "}
                <ArrowRight size={12} />
              </b>
            </button>
          ))}
      </div>
      {s.cityEnabled && (
        <details
          className="city-explorer"
          onKeyDown={(e) => {
            if (e.target instanceof HTMLSelectElement) e.stopPropagation();
          }}
          onKeyUp={(e) => {
            if (e.target instanceof HTMLSelectElement) e.stopPropagation();
          }}
        >
          <summary>City atlas · {s.district.name}</summary>
          <p>
            Mumbai-inspired fictional city ·{" "}
            {CITY.homes.toLocaleString("en-IN")} addressable homes, streamed
            nearby.
          </p>
          <svg
            viewBox="0 0 330 92"
            role="img"
            aria-label="Seven city road network"
            style={{ width: "100%" }}
          >
            <path d="M22 35H307" stroke="#00d9ff" strokeWidth="3" />
            {CITY_HOSPITALS.map((h, i) => (
              <g key={h.id}>
                <circle cx={22 + i * 47.5} cy="35" r="8" fill="#16c784" />
                <text
                  x={22 + i * 47.5}
                  y="39"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#081426"
                >
                  H
                </text>
                <text
                  x={22 + i * 47.5}
                  y="61"
                  textAnchor="middle"
                  fontSize="7"
                  fill="white"
                >
                  City {i + 1}
                </text>
                <text
                  x={22 + i * 47.5}
                  y="76"
                  textAnchor="middle"
                  fontSize="7"
                  fill="white"
                >
                  {h.name.split(" ")[0]}
                </text>
              </g>
            ))}
          </svg>
          <p>
            Seven cities · seven hospitals · connected procedural roads. Blue
            minimap line shows a road-corridor guide, not hazard-aware
            navigation.
          </p>
          <label>
            {s.mission.cityDistrict !== undefined
              ? "Campaign area (travel locked during shift)"
              : "Free-drive district travel"}
            <select
              aria-label="Travel to district"
              value=""
              disabled={
                s.mission.mode !== "free" ||
                s.paused ||
                s.stage !== "driving" ||
                Math.abs(s.car.speed) > 1 ||
                s.onboard.length > 0
              }
              onChange={(e) => {
                if (e.target.value !== "") {
                  controls.current = emptyControls();
                  s.travelDistrict(Number(e.target.value));
                  setTick((t) => t + 1);
                }
              }}
            >
              <option value="">Choose district…</option>
              {DISTRICTS.map((d, i) => (
                <option key={d.name} value={i}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <small>
            Stop and unload before travel. Replaces optional calls with nearby
            calls; no rewards. Roads connect continuously if you prefer driving.
          </small>
          <p>
            {s.district.character}. Map: H hospital · RAIL station · MALL
            shopping · SCH school · BAZ market · IND industry · BIZ offices.
          </p>
        </details>
      )}
      <div className="game-map-wrap">
        <Minimap session={s} />
        <span>
          <i /> YOU <b /> CALL <em /> HOSPITAL
        </span>
      </div>
      <div className="partner-radio">
        <Radio size={17} />
        <div>
          <b>PARTNER MORGAN</b>
          <p>{s.events[0]?.text}</p>
        </div>
      </div>
      {s.cityEnabled && s.nearbyBuilding && (
        <div
          className="city-building-actions"
          aria-label="Building interaction"
        >
          <strong>
            {s.nearbyBuilding.name}
            {s.inside ? " · INSIDE" : ""}
          </strong>
          {!s.inside && (
            <button
              onClick={() => {
                s.toggleDoor();
                setTick((t) => t + 1);
              }}
            >
              {s.openDoors.has(s.nearbyBuilding.id)
                ? "Close door [F]"
                : "Open door [F]"}
            </button>
          )}
          <button
            disabled={!s.inside && !s.openDoors.has(s.nearbyBuilding.id)}
            onClick={() => {
              s.enterExitBuilding();
              setTick((t) => t + 1);
            }}
          >
            {s.inside ? "Exit building [G]" : "Enter building [G]"}
          </button>
        </div>
      )}
      <div className="objective-prompt">
        <span>
          {s.stage === "driving"
            ? "ON THE ROAD"
            : s.stage === "carrying"
              ? "TEAM LIFT"
              : "ON FOOT"}
        </span>
        <strong>{s.prompt}</strong>
        {s.mission.cityDistrict !== undefined && (
          <small className="simple-rescue-guide">
            Follow blue route → stop → E to step out → E at the door → E to help
            → treat → E to take outside → E at ambulance → hospital
          </small>
        )}
        <button onClick={action}>
          {s.stage === "driving" &&
          s.onboard.length &&
          distance(s.car, s.hospital) < 9
            ? "Hand over patients"
            : s.stage === "driving"
              ? "Step out [E]"
              : s.stage === "carrying"
                ? s.inside && s.mission.cityDistrict !== undefined
                  ? "Take patient outside [E]"
                  : "Load patient [E]"
                : "Interact [E]"}
        </button>
      </div>
      <div className="vehicle-status">
        <div className="speed-number">
          {Math.round(Math.abs(s.car.speed) * 3.6)}
          <span>KM/H</span>
        </div>
        <div>
          <p>
            <HeartPulse size={14} /> Patient <b>{Math.round(s.condition)}%</b>
          </p>
          <progress max={100} value={s.condition} />
          <p>
            <Shield size={14} /> Vehicle <b>{Math.round(100 - s.damage)}%</b>
          </p>
          <progress max={100} value={100 - s.damage} />
          <small>
            {s.fuel.toFixed(0)}% fuel · {s.onboard.length}/{s.vehicle.capacity}{" "}
            patients
          </small>
        </div>
      </div>
      <div className="drive-buttons">
        <div>
          <button aria-label="Steer left" {...press("left")}>
            <ChevronLeft />
          </button>
          <button
            className="steering-wheel"
            aria-label="Drag steering wheel"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              turnWheel(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons) turnWheel(e);
            }}
            onPointerUp={releaseWheel}
            onPointerCancel={releaseWheel}
            onLostPointerCapture={releaseWheel}
          >
            <SteeringWheel
              size={42}
              style={{ transform: `rotate(${wheel}deg)` }}
            />
          </button>
          <button aria-label="Steer right" {...press("right")}>
            <ChevronRight />
          </button>
        </div>
        <button
          className={s.siren ? "siren active" : "siren"}
          aria-label="Toggle siren"
          onClick={() => {
            s.toggleSiren();
            setTick((t) => t + 1);
          }}
        >
          <Siren size={21} />
          <small>SIREN [Q]</small>
        </button>
        <div>
          <button
            className="brake-pedal"
            aria-label="Brake"
            {...press("brake")}
          >
            BRAKE
          </button>
          <button aria-label="Reverse" {...press("down")}>
            <ArrowDown />
          </button>
          <button
            className="accelerator"
            aria-label="Accelerate"
            {...press("up")}
          >
            <ArrowUp />
          </button>
        </div>
      </div>
      {s.stage !== "driving" && (
        <div className="foot-controls">
          <button aria-label="Walk north" {...press("up")}>
            <ArrowUp />
          </button>
          <div>
            <button aria-label="Walk west" {...press("left")}>
              <ArrowLeft />
            </button>
            <button aria-label="Walk south" {...press("down")}>
              <ArrowDown />
            </button>
            <button aria-label="Walk east" {...press("right")}>
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
      <div className="keyboard-hint">
        WASD / ARROWS · DRIVE & WALK <i /> SPACE · BRAKE <i /> E · INTERACT{" "}
        <i /> Q · SIREN <i /> ESC · PAUSE
      </div>
      {s.stage === "treating" && (
        <div className="aid-overlay">
          <div className="aid-card">
            <span className="eyebrow">SMALL ACTIONS. REAL PURPOSE.</span>
            <h2>Let’s get them ready.</h2>
            <p>
              Fictional first-aid minigame—not medical guidance. Complete each
              step in order; Morgan will help with the stretcher.
            </p>
            {[
              "Prepare the kit",
              "Secure the bandage",
              "Stabilize for transport",
            ].map((label, i) => (
              <button
                key={label}
                disabled={s.aidStep !== i || s.elapsed < s.aidReady}
                onClick={() => {
                  s.aid(i);
                  setTick((t) => t + 1);
                }}
              >
                <span>{s.aidStep > i ? "✓" : `0${i + 1}`}</span>
                {label}
                <small>[{i + 1}]</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {s.paused && (
        <div className="pause-overlay">
          <div>
            <span className="eyebrow">TAKE A BREATH, COMMANDER.</span>
            <h2>Your city can wait.</h2>
            <p>
              The simulation is paused. This shift is not saved when you leave;
              campaign progress and purchases are.
            </p>
            <button
              className="drive-primary"
              onClick={() => {
                s.paused = false;
                setTick((t) => t + 1);
              }}
            >
              <Play size={16} /> Resume shift
            </button>
            <button className="drive-secondary" onClick={onExit}>
              <LogOut size={16} /> Return to station
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
