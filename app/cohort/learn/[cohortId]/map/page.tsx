"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { api } from "@/lib/cohort/api";
import { useCohortApi } from "@/lib/cohort/learn";
import { placeOf, STATES } from "@/lib/cohort/places";
import { Loading, Notice, Stat } from "@/components/cohort/ui";

type Place = { city: string; state: string; country: string; share: boolean };
type MapData = {
  me: Place;
  totals: { people: number; cities: number; states: number; countries: number };
  cities: { city: string; state: string; country: string; count: number }[];
  states: { state: string; country: string; count: number }[];
};

// Where ROTAGI learners are, by city, and who is learning near you. Only people who chose to share
// their city are counted, never anyone under 18, and a city with one person is folded into its state.
export default function LearnerMap() {
  const { cohortId, data, error, reload } = useCohortApi<MapData>("/map");
  if (!data) return <Loading error={error} />;
  const { totals, me } = data;
  const myState = data.states.find((s) => s.state === me.state);
  const myCity = data.cities.find((c) => c.city.toLowerCase() === me.city.toLowerCase() && c.state === me.state);
  const topCity = Math.max(1, ...data.cities.map((c) => c.count));
  const topState = Math.max(1, ...data.states.map((c) => c.count));
  return (
    <div className="page grid gap-6">
      <header>
        <p className="kicker">Map</p>
        <h1 className="title mt-2">ROTAGI learners near you</h1>
        <p className="mt-1.5 text-sm">See where learners across every ROTAGI cohort are, and who is learning near you.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Learners on the map" value={totals.people.toLocaleString()} />
        <Stat label="Cities" value={totals.cities.toLocaleString()} />
        <Stat label="States" value={totals.states.toLocaleString()} />
        <Stat label="Countries" value={totals.countries.toLocaleString()} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="grid content-start gap-6">
          <section className="panel grid gap-2">
            <h2 className="text-base font-semibold">Near you</h2>
            {!me.share || !me.state ? <p className="text-sm">Share your city below to see who is learning near you.</p> : (
              <>
                <p className="font-semibold text-plum">{myState ? `${myState.count} ${myState.count === 1 ? "learner" : "learners"} in ${me.state}` : `No other learners in ${me.state} yet`}</p>
                {myCity && <p className="text-sm">{myCity.count} in {myCity.city}, including you.</p>}
                <ul className="mt-2 grid gap-1">
                  {data.states.filter((s) => s.state !== me.state).slice(0, 3).map((s) => (
                    <li key={s.state} className="flex justify-between text-sm"><span><b className="font-semibold text-plum">{s.state}</b> {s.country}</span><span>{s.count}</span></li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <YourPlace me={me} onSave={async (body) => { await api(`/learn/${cohortId}/map/me`, "PUT", body); reload(); }} />
        </div>
        <section className="grid gap-2">
          <MapView cities={data.cities} states={data.states} me={me} />
          <p className="text-xs text-ink/80">Dots are cities, never people. You only appear if you choose to share your city, and nobody under 18 is shown.</p>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="text-base font-semibold">Top cities</h2>
          <ul className="mt-3 grid gap-1.5">
            {data.cities.slice(0, 10).map((c) => (
              <li key={`${c.city}-${c.state}`} className="bar-row"><i style={{ width: `${(c.count / topCity) * 100}%` }} /><span><b className="font-semibold text-plum">{c.city}</b> {c.state}</span><span>{c.count}</span></li>
            ))}
            {data.cities.length === 0 && <li className="text-sm">No city has two or more learners yet.</li>}
          </ul>
        </section>
        <section className="panel">
          <h2 className="text-base font-semibold">Top states</h2>
          <ul className="mt-3 grid gap-1.5">
            {data.states.slice(0, 10).map((s) => (
              <li key={s.state} className="bar-row"><i style={{ width: `${(s.count / topState) * 100}%` }} /><span><b className="font-semibold text-plum">{s.state}</b> {s.country}</span><span>{s.count} · {totals.people ? Math.round((s.count / totals.people) * 100) : 0}%</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function YourPlace({ me, onSave }: { me: Place; onSave: (p: Place) => Promise<void> }) {
  const [say, setSay] = useState<{ text: string; bad?: boolean } | null>(null);
  return (
    <form className="panel grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      try {
        await onSave({ city: String(f.get("city")), state: String(f.get("state")), country: "Nigeria", share: f.get("share") === "on" });
        setSay({ text: "Saved." });
      } catch (err) { setSay({ text: (err as Error).message, bad: true }); }
    }}>
      <h2 className="text-base font-semibold">Your place on the map</h2>
      {say && <Notice tone={say.bad ? "error" : "info"}>{say.text}</Notice>}
      <label className="text-sm font-semibold text-plum">City or town<input name="city" className="field" defaultValue={me.city} maxLength={60} /></label>
      <label className="text-sm font-semibold text-plum">State
        <select name="state" className="field" defaultValue={me.state}>
          <option value="">Choose a state</option>
          {Object.keys(STATES).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="share" defaultChecked={me.share} className="mt-1" /> Count me on the map. Only my city is used, never my name.</label>
      <button className="btn-quiet justify-self-start">Save</button>
    </form>
  );
}

function MapView({ cities, states, me }: { cities: MapData["cities"]; states: MapData["states"]; me: Place }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !box.current) return;
      map = L.map(box.current, { scrollWheelZoom: false, attributionControl: true }).setView([9.08, 8.2], 6);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: "© OpenStreetMap contributors" }).addTo(map);
      // Cities with two or more learners, then states for everyone else.
      const listed = new Map<string, number>();
      for (const c of cities) listed.set(c.state, (listed.get(c.state) ?? 0) + c.count);
      const dot = (at: [number, number], count: number, text: string) =>
        L.circleMarker(at, { radius: 5 + Math.min(14, Math.sqrt(count) * 2.5), color: "#fff", weight: 2, fillColor: "#d62d88", fillOpacity: 0.85 }).bindTooltip(text).addTo(map!);
      for (const c of cities) { const at = placeOf(c.city, c.state); if (at) dot(at, c.count, `${c.city}, ${c.state}: ${c.count}`); }
      for (const s of states) {
        const rest = s.count - (listed.get(s.state) ?? 0);
        const at = STATES[s.state];
        if (rest > 0 && at) dot([at[0] + 0.12, at[1] + 0.12], rest, `Elsewhere in ${s.state}: ${rest}`);
      }
      const mine = me.share && placeOf(me.city, me.state);
      if (mine) L.circleMarker(mine, { radius: 9, color: "#171320", weight: 2.5, fillOpacity: 0 }).bindTooltip("You").addTo(map);
    });
    return () => { cancelled = true; map?.remove(); };
  }, [cities, states, me]);
  return (
    <div className="relative overflow-hidden rounded-[14px] border border-[#efe7eb]">
      <div ref={box} className="h-[420px] w-full" role="img" aria-label="Map of Nigeria with a pink dot for each city where ROTAGI learners are" />
      <div className="absolute right-3 top-3 z-[400] flex gap-2">
        <span className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-plum shadow">Nigeria</span>
      </div>
    </div>
  );
}
