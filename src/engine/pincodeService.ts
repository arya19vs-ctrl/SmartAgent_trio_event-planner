import { normalizeIndianState } from '../data/locations';

export interface PinCodeLookupResult {
  pincode: string;
  state: string;
  district: string;
  taluka: string;
  villages: string[];
  primaryVillage: string;
  latitude?: number;
  longitude?: number;
}

export interface VerifiedIndiaPlace {
  village: string;
  taluka: string;
  district: string;
  state: string;
  label: string;
  latitude: number;
  longitude: number;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number]; // [lon, lat]
  };
  properties?: {
    name?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state_district?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    osm_value?: string;
  };
}

export async function searchPhotonIndiaPlaces(
  query: string
): Promise<VerifiedIndiaPlace[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  const collected: VerifiedIndiaPlace[] = [];
  const seen = new Set<string>();

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      clean
    )}&limit=8&lang=en&lat=20.5937&lon=78.9629`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const features = (data?.features || []) as PhotonFeature[];

      for (const feat of features) {
        const props = feat.properties || {};
        const isIndia =
          props.countrycode?.toUpperCase() === 'IN' ||
          props.country?.toLowerCase() === 'india';
        if (!isIndia) continue;

        const coords = feat.geometry?.coordinates;
        if (!coords || coords.length < 2) continue;

        const name = (
          props.name ||
          props.village ||
          props.town ||
          props.city ||
          ''
        ).trim();
        const state = normalizeIndianState(props.state || '');
        const district = (
          props.state_district ||
          props.county ||
          props.city ||
          name
        ).trim();
        const taluka = (props.county || props.city || name || district).trim();

        if (!name || !state) continue;

        const key = `${name.toLowerCase()}|${district.toLowerCase()}|${state.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const labelParts = [name];
        if (district && district.toLowerCase() !== name.toLowerCase()) {
          labelParts.push(district);
        }
        if (state && state.toLowerCase() !== district.toLowerCase()) {
          labelParts.push(state);
        }

        collected.push({
          village: name,
          taluka,
          district,
          state,
          label: labelParts.join(', '),
          longitude: coords[0],
          latitude: coords[1],
        });
      }
    }
  } catch {
    // Fall through to Open-Meteo IN geocoding supplement below
  } finally {
    clearTimeout(timer);
  }

  // Supplement with Open-Meteo IN geocoding if Photon returned fewer than 3 hits
  if (collected.length < 3) {
    try {
      const omRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          clean
        )}&countryCode=IN&count=8&language=en&format=json`
      );
      if (omRes.ok) {
        const omData = await omRes.json();
        const results = (omData?.results || []) as Array<{
          name?: string;
          admin1?: string;
          admin2?: string;
          admin3?: string;
          latitude?: number;
          longitude?: number;
        }>;

        for (const r of results) {
          if (!r.name || r.latitude == null || r.longitude == null) continue;
          const state = normalizeIndianState(r.admin1 || '');
          const district = (r.admin2 || r.name).trim();
          const taluka = (r.admin3 || r.admin2 || r.name).trim();
          if (!state) continue;

          const key = `${r.name.toLowerCase()}|${district.toLowerCase()}|${state.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const labelParts = [r.name];
          if (district.toLowerCase() !== r.name.toLowerCase()) {
            labelParts.push(district);
          }
          if (state.toLowerCase() !== district.toLowerCase()) {
            labelParts.push(state);
          }

          collected.push({
            village: r.name,
            taluka,
            district,
            state,
            label: labelParts.join(', '),
            latitude: r.latitude,
            longitude: r.longitude,
          });
        }
      }
    } catch {
      // Ignore fallback error
    }
  }

  return collected.slice(0, 8);
}

export async function lookupIndianPinCode(
  pincode: string
): Promise<PinCodeLookupResult | null> {
  const clean = pincode.replace(/\D/g, '');
  if (clean.length !== 6) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const first = data?.[0];
    if (!first || first.Status !== 'Success' || !Array.isArray(first.PostOffice)) {
      return null;
    }

    const postOffices = first.PostOffice as Array<{
      Name?: string;
      Block?: string;
      Taluk?: string;
      District?: string;
      State?: string;
      Division?: string;
    }>;

    if (postOffices.length === 0) return null;

    const head = postOffices[0];
    const state = normalizeIndianState(head.State || '');
    const district = (head.District || '').trim();
    const rawTaluka = (head.Block || head.Taluk || head.Division || district).trim();
    const taluka = rawTaluka && rawTaluka !== 'NA' ? rawTaluka : district;

    const villageNames = Array.from(
      new Set(
        postOffices
          .map((p) => (p.Name || '').trim())
          .filter((n) => Boolean(n))
      )
    );

    if (!state || !district || villageNames.length === 0) {
      return null;
    }

    // Resolve coordinates for accurate Open-Meteo weather
    const geoHits = await searchPhotonIndiaPlaces(`${taluka}, ${district}, ${state}`);
    const fallbackHit =
      geoHits[0] || (await searchPhotonIndiaPlaces(`${district}, ${state}`))[0];

    return {
      pincode: clean,
      state,
      district,
      taluka,
      villages: villageNames,
      primaryVillage: villageNames[0],
      latitude: fallbackHit?.latitude,
      longitude: fallbackHit?.longitude,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
